"""
Pydantic schemas for the Project resource.
"""

from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

# The allowed project statuses, in one place.
ProjectStatus = Literal["planning", "active", "completed", "on_hold"]


class ProjectBase(BaseModel):
    """Shared, editable fields."""

    name: str = Field(min_length=1, max_length=150)
    description: str | None = Field(default=None, max_length=255)
    status: ProjectStatus = "planning"
    start_date: date | None = None
    end_date: date | None = None

    @model_validator(mode="after")
    def _check_dates(self):
        """If both dates are set, end must not be before start."""
        if self.start_date and self.end_date and self.end_date < self.start_date:
            raise ValueError("end_date cannot be before start_date.")
        return self


class ProjectCreate(ProjectBase):
    """Incoming payload for POST /projects."""

    pass


class ProjectUpdate(BaseModel):
    """Incoming payload for PUT /projects/{id} (partial update)."""

    name: str | None = Field(default=None, min_length=1, max_length=150)
    description: str | None = Field(default=None, max_length=255)
    status: ProjectStatus | None = None
    start_date: date | None = None
    end_date: date | None = None


class ProjectOut(ProjectBase):
    """Outgoing representation of a project."""

    id: int
    created_at: datetime
    employee_count: int = 0  # number of employees assigned to this project

    model_config = ConfigDict(from_attributes=True)


class ProjectAssign(BaseModel):
    """Payload to assign an employee to a project."""

    employee_id: int


class ProjectSummary(BaseModel):
    """Counts shown on the Project Details overview."""

    total_members: int
    total_tasks: int
    completed_tasks: int
    ongoing_tasks: int


class ProjectPage(BaseModel):
    """Paginated list response (mirrors EmployeePage / DepartmentPage)."""

    items: list[ProjectOut]
    total: int
    page: int
    page_size: int
    total_pages: int
