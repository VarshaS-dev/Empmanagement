"""
Employee CRUD routes (Step 1: basic CRUD).

All routes are protected at the router level. Pagination, sorting, and an
explicit JOIN for listing arrive in Step 2.
"""

from datetime import date
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import asc, desc, func, select
from sqlalchemy.orm import Session, joinedload

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.department import Department
from app.models.employee import Employee
from app.schemas.employee import (
    EmployeeCreate,
    EmployeeOut,
    EmployeePage,
    EmployeeUpdate,
)

# Whitelist of columns we allow sorting by. NEVER interpolate a raw user string
# into ORDER BY — map trusted names to real columns instead.
SORT_COLUMNS = {
    "id": Employee.id,
    "name": Employee.name,
    "salary": Employee.salary,
    "joining_date": Employee.joining_date,
}

router = APIRouter(
    prefix="/employees",
    tags=["employees"],
    dependencies=[Depends(get_current_user)],
)


def _get_employee_or_404(employee_id: int, db: Session) -> Employee:
    employee = db.get(Employee, employee_id)
    if employee is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Employee with id {employee_id} not found.",
        )
    return employee


def _ensure_department_exists(department_id: int, db: Session) -> None:
    """Validate the FK target in code, so the client gets a clean 400 instead
    of a database IntegrityError (500)."""
    if db.get(Department, department_id) is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Department with id {department_id} does not exist.",
        )


def _ensure_email_available(email: str, db: Session, exclude_id: int | None = None) -> None:
    """Reject a duplicate email (excluding the employee being edited)."""
    existing = db.scalar(select(Employee).where(Employee.email == email))
    if existing is not None and existing.id != exclude_id:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"An employee with email '{email}' already exists.",
        )


@router.post("", response_model=EmployeeOut, status_code=status.HTTP_201_CREATED)
def create_employee(
    payload: EmployeeCreate, db: Session = Depends(get_db)
) -> Employee:
    """Create an employee (validates department + unique email)."""
    _ensure_department_exists(payload.department_id, db)
    _ensure_email_available(payload.email, db)

    employee = Employee(
        name=payload.name,
        email=payload.email,
        salary=payload.salary,
        joining_date=payload.joining_date,
        department_id=payload.department_id,
    )
    db.add(employee)
    db.commit()
    db.refresh(employee)
    return employee


@router.get("", response_model=EmployeePage)
def list_employees(
    db: Session = Depends(get_db),
    # --- pagination + sorting ---
    page: int = Query(1, ge=1, description="1-based page number."),
    page_size: int = Query(10, ge=1, le=100, description="Rows per page."),
    sort_by: Literal["id", "name", "salary", "joining_date"] = Query("id"),
    order: Literal["asc", "desc"] = Query("asc"),
    # --- filters (all optional, combined with AND) ---
    search: str | None = Query(
        default=None, description="Case-insensitive match on employee name."
    ),
    department_id: int | None = Query(default=None, description="Exact department."),
    min_salary: float | None = Query(default=None, ge=0),
    max_salary: float | None = Query(default=None, ge=0),
    join_date_from: date | None = Query(default=None, description="joining_date >= this."),
    join_date_to: date | None = Query(default=None, description="joining_date <= this."),
) -> EmployeePage:
    """Return a page of employees: filtered, sorted, with department via JOIN.

    Filtering happens in SQL (WHERE), so the database does the work. The same
    conditions feed both the COUNT (pagination total) and the page query, so
    the pager stays correct when filters are applied.
    """
    sort_column = SORT_COLUMNS[sort_by]
    direction = asc if order == "asc" else desc

    # Build the WHERE conditions once; reuse for count + page.
    conditions = []
    if search:
        conditions.append(Employee.name.ilike(f"%{search}%"))
    if department_id is not None:
        conditions.append(Employee.department_id == department_id)
    if min_salary is not None:
        conditions.append(Employee.salary >= min_salary)
    if max_salary is not None:
        conditions.append(Employee.salary <= max_salary)
    if join_date_from is not None:
        conditions.append(Employee.joining_date >= join_date_from)
    if join_date_to is not None:
        conditions.append(Employee.joining_date <= join_date_to)

    # Total count (respecting filters) for pagination metadata.
    count_stmt = select(func.count()).select_from(Employee)
    if conditions:
        count_stmt = count_stmt.where(*conditions)
    total = db.scalar(count_stmt) or 0

    stmt = select(Employee).options(joinedload(Employee.department))
    if conditions:
        stmt = stmt.where(*conditions)
    stmt = (
        stmt.order_by(direction(sort_column))
        .offset((page - 1) * page_size)  # OFFSET
        .limit(page_size)                # LIMIT
    )
    items = list(db.scalars(stmt).all())

    total_pages = (total + page_size - 1) // page_size  # ceiling division

    return EmployeePage(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get("/{employee_id}", response_model=EmployeeOut)
def get_employee(employee_id: int, db: Session = Depends(get_db)) -> Employee:
    return _get_employee_or_404(employee_id, db)


@router.put("/{employee_id}", response_model=EmployeeOut)
def update_employee(
    employee_id: int, payload: EmployeeUpdate, db: Session = Depends(get_db)
) -> Employee:
    """Partial update of an employee."""
    employee = _get_employee_or_404(employee_id, db)
    update_data = payload.model_dump(exclude_unset=True)

    # Validate changes that have referential/uniqueness rules.
    if "department_id" in update_data:
        _ensure_department_exists(update_data["department_id"], db)
    if "email" in update_data:
        _ensure_email_available(update_data["email"], db, exclude_id=employee.id)

    for field, value in update_data.items():
        setattr(employee, field, value)

    db.commit()
    db.refresh(employee)
    return employee


@router.delete("/{employee_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_employee(employee_id: int, db: Session = Depends(get_db)) -> None:
    employee = _get_employee_or_404(employee_id, db)
    db.delete(employee)
    db.commit()
