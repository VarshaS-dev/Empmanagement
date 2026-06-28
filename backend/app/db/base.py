"""
SQLAlchemy declarative base.

Every ORM model in app/models/ will inherit from `Base`. SQLAlchemy uses this
shared base to keep a registry of all tables (its "metadata"), which is how
features like table creation and relationships discover your models.
"""

from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    """Common base class for all ORM models."""

    pass
