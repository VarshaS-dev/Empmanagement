"""
Project ORM model.

Step 1: the project itself. In Step 2 we add a many-to-many link to employees
via a junction table (employee_projects).
"""

from datetime import date, datetime
from typing import TYPE_CHECKING

from sqlalchemy import Date, DateTime, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.models.associations import employee_projects

if TYPE_CHECKING:
    from app.models.employee import Employee


class Project(Base):
    __tablename__ = "projects"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)

    name: Mapped[str] = mapped_column(String(150), nullable=False, index=True)
    description: Mapped[str | None] = mapped_column(String(255), nullable=True)

    # Lifecycle: planning | active | completed | on_hold (enforced in schemas).
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, default="planning", server_default="planning"
    )

    start_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    end_date: Mapped[date | None] = mapped_column(Date, nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.now()
    )

    # Many-to-many: the employees assigned to this project, linked through the
    # employee_projects junction table.
    employees: Mapped[list["Employee"]] = relationship(
        secondary=employee_projects,
        order_by="Employee.name",
    )

    def __repr__(self) -> str:
        return f"<Project id={self.id} name={self.name!r} status={self.status!r}>"
