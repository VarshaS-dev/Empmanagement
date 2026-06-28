"""
Security helpers: password hashing and verification.

We use the `bcrypt` library directly (rather than passlib, which imports the
`crypt` stdlib module removed in Python 3.13+). bcrypt is a slow, salted,
one-way hashing algorithm purpose-built for passwords.

Important bcrypt detail: it only uses the first 72 BYTES of a password.
We enforce a max length at the schema layer (UserCreate) so users get a clear
validation error instead of silent truncation.
"""

from datetime import datetime, timedelta, timezone

import bcrypt
import jwt  # PyJWT

from app.core.config import settings


def hash_password(plain_password: str) -> str:
    """Hash a plaintext password for safe storage.

    bcrypt.gensalt() creates a random salt and embeds it in the output, so the
    returned string contains everything needed to verify later. The result is
    decoded to a str for storing in a VARCHAR column.
    """
    password_bytes = plain_password.encode("utf-8")
    hashed_bytes = bcrypt.hashpw(password_bytes, bcrypt.gensalt())
    return hashed_bytes.decode("utf-8")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Check a plaintext password against a stored bcrypt hash.

    bcrypt.checkpw re-hashes the plaintext using the salt embedded in the
    stored hash and compares them in constant time. (Used in Step 3 for login.)
    """
    return bcrypt.checkpw(
        plain_password.encode("utf-8"),
        hashed_password.encode("utf-8"),
    )


# --------------------------------------------------------------------------
# JWT access tokens
# --------------------------------------------------------------------------

def create_access_token(subject: str) -> str:
    """Create a signed JWT access token.

    `subject` identifies who the token is for (we pass the user's id as a
    string). We add an `exp` (expiry) claim; PyJWT enforces it automatically
    on decode. The token is signed with our SECRET_KEY using HS256.
    """
    expire = datetime.now(timezone.utc) + timedelta(
        minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
    )
    # "sub" (subject) and "exp" (expiry) are standard registered JWT claims.
    payload = {"sub": subject, "exp": expire}
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def decode_access_token(token: str) -> dict:
    """Decode and validate a JWT.

    Raises jwt.PyJWTError (e.g. ExpiredSignatureError, InvalidTokenError) if the
    token is expired, tampered with, or otherwise invalid. The caller turns
    that into a 401 response.
    """
    return jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
