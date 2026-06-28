"""
Schemas for the analytics dashboard.
"""

from datetime import date

from pydantic import BaseModel


class AnalyticsSummary(BaseModel):
    """Top-level dashboard metrics (the summary cards)."""

    total_employees: int
    total_departments: int
    total_projects: int
    average_salary: float
    highest_salary: float
    lowest_salary: float


class DepartmentCount(BaseModel):
    """Employees per department (for the bar chart)."""

    department: str
    employee_count: int


class SalaryBucket(BaseModel):
    """One salary range and how many employees fall in it."""

    range: str
    count: int


class DepartmentStatus(BaseModel):
    """Active vs inactive department counts (for the pie chart)."""

    active: int
    inactive: int


class YearCount(BaseModel):
    """Employees who joined in a given year."""

    year: int
    count: int


class RecentEmployee(BaseModel):
    """A row in the 'recently joined' table."""

    name: str
    email: str
    department: str | None
    salary: float
    joining_date: date
