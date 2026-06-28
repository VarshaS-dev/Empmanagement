"""
Reusable API dependencies for authentication/authorization.

`get_current_user` is the gatekeeper: any endpoint that depends on it becomes
a protected route. It extracts the Bearer token, validates it, and loads the
matching user from the database.
"""

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import decode_access_token
from app.db.session import get_db
from app.models.user import User

# Tells FastAPI how clients authenticate: by sending a Bearer token obtained
# from the "/auth/login" endpoint. This also powers the "Authorize" button in
# the Swagger /docs UI. tokenUrl must match our login route path.
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")


def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> User:
    """Resolve the currently authenticated user from a Bearer token.

    Flow:
      1. FastAPI extracts the token from the Authorization header (oauth2_scheme).
      2. We decode/validate it (signature + expiry).
      3. We read the user id from the `sub` claim and load the user.
    Any failure results in 401 Unauthorized.
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},  # standard for 401 on bearer auth
    )

    # 2. Decode & validate the token.
    try:
        payload = decode_access_token(token)
        subject = payload.get("sub")
        if subject is None:
            raise credentials_exception
        user_id = int(subject)
    except (jwt.PyJWTError, ValueError):
        # Invalid/expired/tampered token, or a non-numeric subject.
        raise credentials_exception

    # 3. Load the user referenced by the token.
    user = db.scalar(select(User).where(User.id == user_id))
    if user is None:
        raise credentials_exception
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Inactive user"
        )

    return user
