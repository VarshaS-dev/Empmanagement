"""
Department ORM model.

Maps the `departments` table. Kept deliberately small for now; in Module 3 the
Employee model will reference departments via a foreign key.
"""

from datetime import datetime

from sqlalchemy import Boolean, DateTime, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class Department(Base):
    __tablename__ = "departments"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)

    # Unique, indexed: we forbid duplicate names and look departments up by name.
    name: Mapped[str] = mapped_column(
        String(100), unique=True, index=True, nullable=False
    )

    # Optional free-text description. `str | None` + nullable=True => can be NULL.
    description: Mapped[str | None] = mapped_column(String(255), nullable=True)

    # Optional: who leads the department and where it's located.
    lead_name: Mapped[str | None] = mapped_column(String(100), nullable=True)
    location: Mapped[str | None] = mapped_column(String(100), nullable=True)

    # Soft status flag: deactivate a department without deleting it.
    is_active: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=True, server_default="1"
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.now()
    )

    def __repr__(self) -> str:
        return f"<Department id={self.id} name={self.name!r}>"
