"""
Pydantic schemas for the Employee resource.

- EmployeeCreate : payload to create.
- EmployeeUpdate : partial update (all optional).
- EmployeeOut    : response, including the related department's name for display.
"""

from datetime import date

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class EmployeeBase(BaseModel):
    """Shared, editable fields."""

    name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    salary: float = Field(ge=0)  # non-negative
    joining_date: date           # accepts "YYYY-MM-DD"
    department_id: int


class EmployeeCreate(EmployeeBase):
    """Incoming payload for POST /employees."""

    pass


class EmployeeUpdate(BaseModel):
    """Incoming payload for PUT /employees/{id} (partial update)."""

    name: str | None = Field(default=None, min_length=1, max_length=100)
    email: EmailStr | None = None
    salary: float | None = Field(default=None, ge=0)
    joining_date: date | None = None
    department_id: int | None = None


class EmployeeOut(EmployeeBase):
    """Outgoing representation, with the department name resolved for the UI."""

    id: int
    department_name: str | None = None

    model_config = ConfigDict(from_attributes=True)


class EmployeePage(BaseModel):
    """Paginated list response for GET /employees.

    `items` is the current page; the rest is metadata the UI needs to render
    page controls (e.g. "Page 2 of 5").
    """

    items: list[EmployeeOut]
    total: int        # total employees matching the query (ignoring paging)
    page: int         # current page number (1-based)
    page_size: int    # rows per page
    total_pages: int  # ceil(total / page_size)
