"""
Pydantic schemas for the User resource.

These define the SHAPE of data crossing the API boundary, and are deliberately
different from the ORM model:

- UserCreate : what a client may SEND when registering (plaintext password in).
- UserOut    : what the API RETURNS (note: no password field at all).
"""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class UserBase(BaseModel):
    """Fields shared by input and output schemas."""

    email: EmailStr  # validated as a real email address (uses email-validator)


class UserCreate(UserBase):
    """Incoming payload for POST /auth/register."""

    # min 8 chars for basic strength; max 72 because bcrypt ignores bytes
    # beyond 72 — enforcing it here gives a clean 422 error instead of silent
    # truncation.
    password: str = Field(min_length=8, max_length=72)


class UserOut(UserBase):
    """Outgoing representation of a user. Never includes the password/hash."""

    id: int
    role: str
    is_active: bool
    created_at: datetime

    # Allow building this schema directly from a SQLAlchemy model instance
    # (reads attributes off the ORM object instead of requiring a dict).
    model_config = ConfigDict(from_attributes=True)
