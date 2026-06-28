"""
Database engine and session management.

- `engine`       : the low-level connection pool to MySQL (created once).
- `SessionLocal` : a factory that produces short-lived Session objects.
- `get_db`       : a FastAPI dependency that hands a session to a request
                   and guarantees it is closed afterwards.
"""

from collections.abc import Generator

from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import settings

# The engine manages a pool of connections to MySQL. Create it ONCE per app.
#   pool_pre_ping=True  -> checks a connection is alive before using it,
#                          preventing "MySQL server has gone away" errors
#                          after the DB idles out a connection.
engine = create_engine(
    settings.database_url,
    pool_pre_ping=True,
    echo=False,  # set True temporarily to log every SQL statement (handy for learning)
)

# Session factory. Each request gets its own Session from this factory.
#   autoflush=False    -> we control when pending changes are sent to the DB
#   autocommit=False   -> we explicitly commit transactions ourselves
SessionLocal = sessionmaker(
    bind=engine,
    autoflush=False,
    autocommit=False,
)


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency that provides a database session per request.

    Usage in an endpoint:
        def handler(db: Session = Depends(get_db)):
            ...

    The `yield` hands the session to the request; the `finally` block runs
    after the response is sent, ensuring the connection returns to the pool.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
