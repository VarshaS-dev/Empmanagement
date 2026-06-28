"""
Association (junction) table for the many-to-many between employees and
projects. It's a plain Core Table (not a full ORM model) because it only holds
the linking columns; SQLAlchemy uses it as the `secondary` of the relationship.
"""

from sqlalchemy import Column, DateTime, ForeignKey, String, Table, func

from app.db.base import Base

employee_projects = Table(
    "employee_projects",
    Base.metadata,
    Column(
        "employee_id",
        ForeignKey("employees.id", ondelete="CASCADE"),
        primary_key=True,
    ),
    Column(
        "project_id",
        ForeignKey("projects.id", ondelete="CASCADE"),
        primary_key=True,
    ),
    # The member's role on the project (e.g. "Member", "Lead", "QA").
    Column("role", String(50), nullable=False, server_default="Member"),
    Column("assigned_at", DateTime, nullable=False, server_default=func.now()),
)
