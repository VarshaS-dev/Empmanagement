"""
User ORM model.

This class maps the `users` table (created in MySQL) to Python objects.
Auth lives in its own table, kept separate from the future `employees` table.

Uses SQLAlchemy 2.0 typed mappings (Mapped / mapped_column).
"""

from datetime import datetime

from sqlalchemy import Boolean, DateTime, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)

    # Unique login identifier. Indexed because we look users up by email
    # on every login / registration check.
    email: Mapped[str] = mapped_column(
        String(255), unique=True, index=True, nullable=False
    )

    # Stores the bcrypt hash, never the plaintext. bcrypt hashes are 60 chars;
    # VARCHAR(255) leaves comfortable headroom.
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)

    # Simple role for later authorization (e.g. 'admin' vs 'employee').
    role: Mapped[str] = mapped_column(String(50), nullable=False, default="employee")

    # Lets us deactivate an account without deleting it.
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)

    # Set by the database default (CURRENT_TIMESTAMP) at insert time.
    created_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.now()
    )

    def __repr__(self) -> str:  # helpful when debugging in a REPL
        return f"<User id={self.id} email={self.email!r} role={self.role!r}>"
