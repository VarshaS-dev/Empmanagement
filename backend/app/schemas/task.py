"""
Schemas for project tasks.
"""

from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

TaskPriority = Literal["low", "medium", "high"]
TaskStatus = Literal["not_started", "in_progress", "on_hold", "completed"]


class TaskBase(BaseModel):
    """Shared, editable fields."""

    title: str = Field(min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=1000)
    assigned_employee_id: int | None = None
    priority: TaskPriority = "medium"
    status: TaskStatus = "not_started"
    start_date: date | None = None
    deadline: date | None = None
    estimated_end_date: date | None = None


class TaskCreate(TaskBase):
    """Incoming payload for creating a task."""

    pass


class TaskUpdate(BaseModel):
    """Partial update of a task (all fields optional)."""

    title: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=1000)
    assigned_employee_id: int | None = None
    priority: TaskPriority | None = None
    status: TaskStatus | None = None
    start_date: date | None = None
    deadline: date | None = None
    estimated_end_date: date | None = None


class TaskStatusUpdate(BaseModel):
    """Change only a task's status (the quick status toggle)."""

    status: TaskStatus


class TaskOut(TaskBase):
    """Outgoing representation, with the assigned employee's name resolved."""

    id: int
    project_id: int
    assigned_employee_name: str | None = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
