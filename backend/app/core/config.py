"""
Application configuration.

All settings are loaded from environment variables (or the local .env file)
using pydantic-settings. This keeps secrets like the DB password OUT of the
source code and makes the app configurable per environment (dev/prod).
"""

from functools import lru_cache
from urllib.parse import quote_plus

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Strongly-typed application settings.

    Each attribute is read from the matching environment variable
    (case-insensitive). Missing required values raise an error at startup,
    so we fail fast instead of failing mysteriously later.
    """

    # --- Database connection parts ---
    DB_HOST: str = "localhost"
    DB_PORT: int = 3306
    DB_USER: str = "root"
    DB_PASSWORD: str  # required: must come from .env (never hardcode secrets)
    DB_NAME: str = "employee_db"

    # --- JWT / authentication ---
    SECRET_KEY: str  # required: used to sign tokens; keep secret, never commit
    ALGORITHM: str = "HS256"  # HMAC-SHA256: symmetric signing with SECRET_KEY
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30  # how long an access token stays valid

    # Tell pydantic-settings to read from the .env file in the backend root.
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",  # ignore unrelated env vars instead of erroring
    )

    @property
    def database_url(self) -> str:
        """Assemble the SQLAlchemy connection URL for MySQL via PyMySQL.

        Format: mysql+pymysql://user:password@host:port/dbname

        The user and password are URL-encoded with quote_plus so that special
        characters (e.g. '@', ':', '/', '#') don't corrupt the URL. For example
        a password "Varsha@123" becomes "Varsha%40123".
        """
        user = quote_plus(self.DB_USER)
        password = quote_plus(self.DB_PASSWORD)
        return (
            f"mysql+pymysql://{user}:{password}"
            f"@{self.DB_HOST}:{self.DB_PORT}/{self.DB_NAME}"
        )


@lru_cache
def get_settings() -> Settings:
    """Return a cached Settings instance.

    lru_cache ensures the .env file is parsed only once per process,
    and lets us import the same settings object anywhere cheaply.
    """
    return Settings()


# Convenience singleton for easy importing: `from app.core.config import settings`
settings = get_settings()
