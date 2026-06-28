"""
Employee ORM model.

An employee BELONGS TO a department (many employees -> one department). This is
expressed with a foreign key column (department_id) plus a `relationship` so we
can navigate from an employee to its Department object in Python.
"""

from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import Date, DateTime, ForeignKey, Numeric, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.models.department import Department


class Employee(Base):
    __tablename__ = "employees"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)

    name: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)

    # DECIMAL keeps money exact (FLOAT would introduce rounding errors).
    salary: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)

    joining_date: Mapped[date] = mapped_column(Date, nullable=False)

    # Foreign key: every employee must reference an existing department.
    # ondelete="RESTRICT" mirrors the DB rule (can't delete a dept in use).
    department_id: Mapped[int] = mapped_column(
        ForeignKey("departments.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )

    # ORM relationship: lets us do `employee.department` to get the Department.
    department: Mapped[Department] = relationship()

    created_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.now()
    )

    @property
    def department_name(self) -> str | None:
        """Convenience for the API response: the related department's name.

        (In Step 2 we'll load this efficiently with a JOIN; for now it lazy-loads
        through the relationship.)
        """
        return self.department.name if self.department else None

    def __repr__(self) -> str:
        return f"<Employee id={self.id} name={self.name!r}>"
