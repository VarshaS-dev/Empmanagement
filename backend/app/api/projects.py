"""
Project CRUD routes (Step 1).

Same patterns as the other modules: protected router, pagination, sorting,
plus search and status filtering. Employee assignment arrives in Step 2.
"""

from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import asc, desc, func, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.associations import employee_projects
from app.models.employee import Employee
from app.models.project import Project
from app.models.task import Task
from app.schemas.employee import EmployeeOut
from app.schemas.member import MemberCreate, MemberOut, MemberRoleUpdate
from app.schemas.project import (
    ProjectAssign,
    ProjectCreate,
    ProjectOut,
    ProjectPage,
    ProjectSummary,
    ProjectUpdate,
)

# Whitelisted sortable columns (anti SQL-injection; same pattern as elsewhere).
SORT_COLUMNS = {
    "id": Project.id,
    "name": Project.name,
    "status": Project.status,
    "start_date": Project.start_date,
}

router = APIRouter(
    prefix="/projects",
    tags=["projects"],
    dependencies=[Depends(get_current_user)],
)


def _get_project_or_404(project_id: int, db: Session) -> Project:
    project = db.get(Project, project_id)
    if project is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project with id {project_id} not found.",
        )
    return project


@router.post("", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
def create_project(payload: ProjectCreate, db: Session = Depends(get_db)) -> Project:
    project = Project(
        name=payload.name,
        description=payload.description,
        status=payload.status,
        start_date=payload.start_date,
        end_date=payload.end_date,
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    return project


@router.get("", response_model=ProjectPage)
def list_projects(
    db: Session = Depends(get_db),
    search: str | None = Query(default=None, description="Match on project name."),
    status_filter: Literal[
        "all", "planning", "active", "completed", "on_hold"
    ] = Query(default="all", alias="status"),
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    sort_by: Literal["id", "name", "status", "start_date"] = Query("id"),
    order: Literal["asc", "desc"] = Query("asc"),
) -> ProjectPage:
    """Return a page of projects, filtered + sorted."""
    conditions = []
    if search:
        conditions.append(Project.name.ilike(f"%{search}%"))
    if status_filter != "all":
        conditions.append(Project.status == status_filter)

    count_stmt = select(func.count()).select_from(Project)
    if conditions:
        count_stmt = count_stmt.where(*conditions)
    total = db.scalar(count_stmt) or 0

    sort_column = SORT_COLUMNS[sort_by]
    direction = asc if order == "asc" else desc

    # Count assigned employees per project via the junction table (one query).
    stmt = (
        select(
            Project,
            func.count(employee_projects.c.employee_id).label("employee_count"),
        )
        .outerjoin(
            employee_projects, employee_projects.c.project_id == Project.id
        )
        .group_by(Project.id)
    )
    if conditions:
        stmt = stmt.where(*conditions)
    stmt = (
        stmt.order_by(direction(sort_column))
        .offset((page - 1) * page_size)
        .limit(page_size)
    )

    items = []
    for project, employee_count in db.execute(stmt).all():
        project.employee_count = employee_count
        items.append(project)

    total_pages = (total + page_size - 1) // page_size
    return ProjectPage(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get("/{project_id}", response_model=ProjectOut)
def get_project(project_id: int, db: Session = Depends(get_db)) -> Project:
    return _get_project_or_404(project_id, db)


@router.put("/{project_id}", response_model=ProjectOut)
def update_project(
    project_id: int, payload: ProjectUpdate, db: Session = Depends(get_db)
) -> Project:
    project = _get_project_or_404(project_id, db)
    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(project, field, value)
    db.commit()
    db.refresh(project)
    return project


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(project_id: int, db: Session = Depends(get_db)) -> None:
    project = _get_project_or_404(project_id, db)
    db.delete(project)
    db.commit()


# ----------------------------------------------------------------------------
# Employee assignment (many-to-many)
# ----------------------------------------------------------------------------


@router.get("/{project_id}/employees", response_model=list[EmployeeOut])
def list_project_employees(
    project_id: int, db: Session = Depends(get_db)
) -> list[Employee]:
    """List the employees assigned to a project (its team)."""
    project = _get_project_or_404(project_id, db)
    return project.employees  # loaded via the relationship


@router.post(
    "/{project_id}/employees",
    response_model=list[EmployeeOut],
    status_code=status.HTTP_201_CREATED,
)
def assign_employee(
    project_id: int, payload: ProjectAssign, db: Session = Depends(get_db)
) -> list[Employee]:
    """Assign an employee to a project. Returns the updated team."""
    project = _get_project_or_404(project_id, db)

    employee = db.get(Employee, payload.employee_id)
    if employee is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Employee with id {payload.employee_id} does not exist.",
        )
    if employee in project.employees:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Employee is already assigned to this project.",
        )

    project.employees.append(employee)  # inserts a junction row
    db.commit()
    return project.employees


@router.delete(
    "/{project_id}/employees/{employee_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def unassign_employee(
    project_id: int, employee_id: int, db: Session = Depends(get_db)
) -> None:
    """Remove an employee from a project."""
    project = _get_project_or_404(project_id, db)

    employee = db.get(Employee, employee_id)
    if employee is None or employee not in project.employees:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Employee is not assigned to this project.",
        )

    project.employees.remove(employee)  # deletes the junction row
    db.commit()


# ----------------------------------------------------------------------------
# Project membership with roles (used by the Project Details > Members tab)
# ----------------------------------------------------------------------------


def _is_member(project_id: int, employee_id: int, db: Session) -> bool:
    """True if the employee is a member of the project."""
    row = db.execute(
        select(employee_projects.c.employee_id).where(
            employee_projects.c.project_id == project_id,
            employee_projects.c.employee_id == employee_id,
        )
    ).first()
    return row is not None


@router.get("/{project_id}/members", response_model=list[MemberOut])
def list_members(project_id: int, db: Session = Depends(get_db)) -> list[MemberOut]:
    """List members of a project with their role and join date (one JOIN)."""
    _get_project_or_404(project_id, db)
    rows = db.execute(
        select(
            Employee.id.label("employee_id"),
            Employee.name.label("name"),
            Employee.email.label("email"),
            employee_projects.c.role.label("role"),
            employee_projects.c.assigned_at.label("assigned_at"),
        )
        .join(employee_projects, employee_projects.c.employee_id == Employee.id)
        .where(employee_projects.c.project_id == project_id)
        .order_by(Employee.name)
    ).mappings().all()
    return [MemberOut(**r) for r in rows]


@router.post(
    "/{project_id}/members",
    response_model=MemberOut,
    status_code=status.HTTP_201_CREATED,
)
def add_member(
    project_id: int, payload: MemberCreate, db: Session = Depends(get_db)
) -> MemberOut:
    """Assign an employee to the project with a role."""
    _get_project_or_404(project_id, db)

    employee = db.get(Employee, payload.employee_id)
    if employee is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Employee with id {payload.employee_id} does not exist.",
        )
    if _is_member(project_id, payload.employee_id, db):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Employee is already a member of this project.",
        )

    db.execute(
        employee_projects.insert().values(
            project_id=project_id,
            employee_id=payload.employee_id,
            role=payload.role,
        )
    )
    db.commit()

    row = db.execute(
        select(
            Employee.id.label("employee_id"),
            Employee.name.label("name"),
            Employee.email.label("email"),
            employee_projects.c.role.label("role"),
            employee_projects.c.assigned_at.label("assigned_at"),
        )
        .join(employee_projects, employee_projects.c.employee_id == Employee.id)
        .where(
            employee_projects.c.project_id == project_id,
            employee_projects.c.employee_id == payload.employee_id,
        )
    ).mappings().one()
    return MemberOut(**row)


@router.patch("/{project_id}/members/{employee_id}", response_model=MemberOut)
def update_member_role(
    project_id: int,
    employee_id: int,
    payload: MemberRoleUpdate,
    db: Session = Depends(get_db),
) -> MemberOut:
    """Update a member's role."""
    _get_project_or_404(project_id, db)
    if not _is_member(project_id, employee_id, db):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Employee is not a member of this project.",
        )

    db.execute(
        employee_projects.update()
        .where(
            employee_projects.c.project_id == project_id,
            employee_projects.c.employee_id == employee_id,
        )
        .values(role=payload.role)
    )
    db.commit()

    row = db.execute(
        select(
            Employee.id.label("employee_id"),
            Employee.name.label("name"),
            Employee.email.label("email"),
            employee_projects.c.role.label("role"),
            employee_projects.c.assigned_at.label("assigned_at"),
        )
        .join(employee_projects, employee_projects.c.employee_id == Employee.id)
        .where(
            employee_projects.c.project_id == project_id,
            employee_projects.c.employee_id == employee_id,
        )
    ).mappings().one()
    return MemberOut(**row)


@router.delete(
    "/{project_id}/members/{employee_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def remove_member(
    project_id: int, employee_id: int, db: Session = Depends(get_db)
) -> None:
    """Remove a member. Also unassigns that employee from this project's tasks
    (so the 'assignee must be a member' invariant holds)."""
    _get_project_or_404(project_id, db)
    if not _is_member(project_id, employee_id, db):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Employee is not a member of this project.",
        )

    # Unassign this employee's tasks in this project.
    db.query(Task).filter(
        Task.project_id == project_id,
        Task.assigned_employee_id == employee_id,
    ).update({Task.assigned_employee_id: None})

    db.execute(
        employee_projects.delete().where(
            employee_projects.c.project_id == project_id,
            employee_projects.c.employee_id == employee_id,
        )
    )
    db.commit()


@router.get("/{project_id}/summary", response_model=ProjectSummary)
def project_summary(project_id: int, db: Session = Depends(get_db)) -> ProjectSummary:
    """Member/task counts for the overview section (efficient aggregates)."""
    _get_project_or_404(project_id, db)

    total_members = db.scalar(
        select(func.count()).select_from(employee_projects).where(
            employee_projects.c.project_id == project_id
        )
    ) or 0
    total_tasks = db.scalar(
        select(func.count()).select_from(Task).where(Task.project_id == project_id)
    ) or 0
    completed_tasks = db.scalar(
        select(func.count())
        .select_from(Task)
        .where(Task.project_id == project_id, Task.status == "completed")
    ) or 0

    return ProjectSummary(
        total_members=total_members,
        total_tasks=total_tasks,
        completed_tasks=completed_tasks,
        ongoing_tasks=total_tasks - completed_tasks,
    )
