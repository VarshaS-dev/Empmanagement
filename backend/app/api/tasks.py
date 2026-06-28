"""
Task routes — kept separate from the Project CRUD router.

Tasks are nested under a project for list/create, and addressed by their own id
for update/status/delete. A task can only be assigned to an employee who is a
member of the task's project (validated here).
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.associations import employee_projects
from app.models.project import Project
from app.models.task import Task
from app.schemas.task import TaskCreate, TaskOut, TaskStatusUpdate, TaskUpdate

router = APIRouter(tags=["tasks"], dependencies=[Depends(get_current_user)])


def _get_project_or_404(project_id: int, db: Session) -> Project:
    project = db.get(Project, project_id)
    if project is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project with id {project_id} not found.",
        )
    return project


def _get_task_or_404(task_id: int, db: Session) -> Task:
    task = db.get(Task, task_id)
    if task is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Task with id {task_id} not found.",
        )
    return task


def _ensure_member(project_id: int, employee_id: int, db: Session) -> None:
    """A task's assignee must be a member of the task's project."""
    is_member = db.execute(
        select(employee_projects.c.employee_id).where(
            employee_projects.c.project_id == project_id,
            employee_projects.c.employee_id == employee_id,
        )
    ).first()
    if is_member is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Employee must be a member of the project to be assigned a task.",
        )


@router.get("/projects/{project_id}/tasks", response_model=list[TaskOut])
def list_tasks(project_id: int, db: Session = Depends(get_db)) -> list[Task]:
    """List a project's tasks (joinedload assignee -> no N+1)."""
    _get_project_or_404(project_id, db)
    stmt = (
        select(Task)
        .options(joinedload(Task.assigned_employee))
        .where(Task.project_id == project_id)
        .order_by(Task.created_at.desc())
    )
    return list(db.scalars(stmt).all())


@router.post(
    "/projects/{project_id}/tasks",
    response_model=TaskOut,
    status_code=status.HTTP_201_CREATED,
)
def create_task(
    project_id: int, payload: TaskCreate, db: Session = Depends(get_db)
) -> Task:
    """Create a task in a project."""
    _get_project_or_404(project_id, db)

    if payload.assigned_employee_id is not None:
        _ensure_member(project_id, payload.assigned_employee_id, db)

    task = Task(project_id=project_id, **payload.model_dump())
    db.add(task)
    db.commit()
    db.refresh(task)
    return task


@router.put("/tasks/{task_id}", response_model=TaskOut)
def update_task(
    task_id: int, payload: TaskUpdate, db: Session = Depends(get_db)
) -> Task:
    """Partial update of a task."""
    task = _get_task_or_404(task_id, db)
    update_data = payload.model_dump(exclude_unset=True)

    # If reassigning to an employee, they must be a member of the project.
    new_assignee = update_data.get("assigned_employee_id")
    if "assigned_employee_id" in update_data and new_assignee is not None:
        _ensure_member(task.project_id, new_assignee, db)

    for field, value in update_data.items():
        setattr(task, field, value)

    db.commit()
    db.refresh(task)
    return task


@router.patch("/tasks/{task_id}/status", response_model=TaskOut)
def update_task_status(
    task_id: int, payload: TaskStatusUpdate, db: Session = Depends(get_db)
) -> Task:
    """Change only a task's status."""
    task = _get_task_or_404(task_id, db)
    task.status = payload.status
    db.commit()
    db.refresh(task)
    return task


@router.delete("/tasks/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(task_id: int, db: Session = Depends(get_db)) -> None:
    task = _get_task_or_404(task_id, db)
    db.delete(task)
    db.commit()
