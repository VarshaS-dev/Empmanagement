"""
Schemas for project membership (employee_projects rows).
"""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class MemberOut(BaseModel):
    """A project member: the employee plus their role and when they joined."""

    employee_id: int
    name: str
    email: str
    role: str
    assigned_at: datetime

    model_config = ConfigDict(from_attributes=True)


class MemberCreate(BaseModel):
    """Assign an employee to the project."""

    employee_id: int
    role: str = Field(default="Member", min_length=1, max_length=50)


class MemberRoleUpdate(BaseModel):
    """Change a member's role."""

    role: str = Field(min_length=1, max_length=50)
