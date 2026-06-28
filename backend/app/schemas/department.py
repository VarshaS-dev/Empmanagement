"""
Pydantic schemas for the Department resource.

- DepartmentCreate : payload to create (name required; is_active defaults True).
- DepartmentUpdate : payload to update (all fields optional => partial update).
- DepartmentOut    : what the API returns.
"""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class DepartmentBase(BaseModel):
    """Shared, editable fields."""

    name: str = Field(min_length=1, max_length=100)
    description: str | None = Field(default=None, max_length=255)
    lead_name: str | None = Field(default=None, max_length=100)
    location: str | None = Field(default=None, max_length=100)


class DepartmentCreate(DepartmentBase):
    """Incoming payload for POST /departments."""

    # New departments are active by default; client may override.
    is_active: bool = True


class DepartmentUpdate(BaseModel):
    """Incoming payload for PUT /departments/{id}.

    Every field optional: the client sends only what it wants to change.
    `is_active` lives here too, which powers the activate/deactivate toggle.
    """

    name: str | None = Field(default=None, min_length=1, max_length=100)
    description: str | None = Field(default=None, max_length=255)
    lead_name: str | None = Field(default=None, max_length=100)
    location: str | None = Field(default=None, max_length=100)
    is_active: bool | None = None


class DepartmentOut(DepartmentBase):
    """Outgoing representation of a department."""

    id: int
    is_active: bool
    created_at: datetime
    employee_count: int = 0  # number of employees in this department

    model_config = ConfigDict(from_attributes=True)


class DepartmentPage(BaseModel):
    """Paginated list response for GET /departments (mirrors EmployeePage)."""

    items: list[DepartmentOut]
    total: int
    page: int
    page_size: int
    total_pages: int
