"""
Department CRUD routes.

Every route is protected: it depends on get_current_user, so a valid Bearer
token is required. The dependency is declared at the router level so we don't
repeat it on each endpoint.
"""

from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import asc, desc, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.department import Department
from app.models.employee import Employee
from app.schemas.department import (
    DepartmentCreate,
    DepartmentOut,
    DepartmentPage,
    DepartmentUpdate,
)

# dependencies=[Depends(get_current_user)] protects EVERY route in this router.
router = APIRouter(
    prefix="/departments",
    tags=["departments"],
    dependencies=[Depends(get_current_user)],
)

# Whitelist of sortable columns (same pattern as employees — never interpolate
# a raw user string into ORDER BY).
SORT_COLUMNS = {
    "id": Department.id,
    "name": Department.name,
}


def _get_department_or_404(department_id: int, db: Session) -> Department:
    """Fetch a department by id or raise 404. Small helper to avoid repetition."""
    department = db.get(Department, department_id)
    if department is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Department with id {department_id} not found.",
        )
    return department


@router.post("", response_model=DepartmentOut, status_code=status.HTTP_201_CREATED)
def create_department(
    payload: DepartmentCreate, db: Session = Depends(get_db)
) -> Department:
    """Create a new department. Rejects duplicate names with 409."""
    exists = db.scalar(select(Department).where(Department.name == payload.name))
    if exists is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"A department named '{payload.name}' already exists.",
        )

    department = Department(
        name=payload.name,
        description=payload.description,
        lead_name=payload.lead_name,
        location=payload.location,
        is_active=payload.is_active,
    )
    db.add(department)
    db.commit()
    db.refresh(department)
    return department


@router.get("", response_model=DepartmentPage)
def list_departments(
    db: Session = Depends(get_db),
    search: str | None = Query(
        default=None, description="Case-insensitive match on department name."
    ),
    status_filter: Literal["all", "active", "inactive"] = Query(
        default="all", alias="status", description="Filter by active status."
    ),
    page: int = Query(1, ge=1, description="1-based page number."),
    page_size: int = Query(10, ge=1, le=100, description="Rows per page."),
    sort_by: Literal["id", "name"] = Query("id"),
    order: Literal["asc", "desc"] = Query("asc"),
) -> DepartmentPage:
    """Return a page of departments, filtered, sorted, with employee counts.

    - WHERE: search + status filter (unchanged behavior).
    - employee_count: a single LEFT JOIN + GROUP BY counts employees per
      department in one query (no N+1).
    - ORDER BY / LIMIT / OFFSET: sorting + pagination (same as employees).
    """
    # Build the filter conditions once; reused by both the count and the page.
    conditions = []
    if search:
        conditions.append(Department.name.ilike(f"%{search}%"))
    if status_filter == "active":
        conditions.append(Department.is_active.is_(True))
    elif status_filter == "inactive":
        conditions.append(Department.is_active.is_(False))

    # Total matching departments (for pagination metadata).
    count_stmt = select(func.count()).select_from(Department)
    if conditions:
        count_stmt = count_stmt.where(*conditions)
    total = db.scalar(count_stmt) or 0

    # Page query: join employees and count them per department.
    sort_column = SORT_COLUMNS[sort_by]
    direction = asc if order == "asc" else desc

    stmt = (
        select(Department, func.count(Employee.id).label("employee_count"))
        .outerjoin(Employee, Employee.department_id == Department.id)
        .group_by(Department.id)
        .order_by(direction(sort_column))
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    if conditions:
        stmt = stmt.where(*conditions)

    # Each row is (Department, count). Attach the count to the ORM object so
    # DepartmentOut (from_attributes) can read it.
    items = []
    for department, employee_count in db.execute(stmt).all():
        department.employee_count = employee_count
        items.append(department)

    total_pages = (total + page_size - 1) // page_size  # ceiling division

    return DepartmentPage(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get("/{department_id}", response_model=DepartmentOut)
def get_department(
    department_id: int, db: Session = Depends(get_db)
) -> Department:
    """Return a single department by id (404 if not found)."""
    return _get_department_or_404(department_id, db)


@router.put("/{department_id}", response_model=DepartmentOut)
def update_department(
    department_id: int,
    payload: DepartmentUpdate,
    db: Session = Depends(get_db),
) -> Department:
    """Update a department (partial update: only provided fields change)."""
    department = _get_department_or_404(department_id, db)

    # Only the fields the client actually sent (exclude_unset) get applied.
    update_data = payload.model_dump(exclude_unset=True)

    # If the name is changing, ensure the new name isn't taken by ANOTHER dept.
    new_name = update_data.get("name")
    if new_name is not None and new_name != department.name:
        clash = db.scalar(select(Department).where(Department.name == new_name))
        if clash is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"A department named '{new_name}' already exists.",
            )

    for field, value in update_data.items():
        setattr(department, field, value)

    db.commit()
    db.refresh(department)
    return department


@router.delete("/{department_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_department(
    department_id: int, db: Session = Depends(get_db)
) -> None:
    """Delete a department. Returns 204 No Content on success.

    If employees still reference this department, the FK constraint
    (ON DELETE RESTRICT) blocks the delete; we translate that database error
    into a friendly 409 telling the user to reassign/deactivate instead.
    """
    department = _get_department_or_404(department_id, db)
    try:
        db.delete(department)
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "Cannot delete a department that has employees. "
                "Reassign its employees or deactivate the department instead."
            ),
        )
    # 204 responses carry no body, so we return nothing.
