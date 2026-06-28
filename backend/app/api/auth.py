"""
Authentication routes.

Step 2 implements registration only. Login + JWT come in Step 3.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.security import create_access_token, hash_password, verify_password
from app.db.session import get_db
from app.models.user import User
from app.schemas.token import Token
from app.schemas.user import UserCreate, UserOut

# All routes here are prefixed with /auth and grouped under the "auth" tag
# in the Swagger docs.
router = APIRouter(prefix="/auth", tags=["auth"])


@router.post(
    "/register",
    response_model=UserOut,            # response is filtered to UserOut (no password)
    status_code=status.HTTP_201_CREATED,
)
def register(payload: UserCreate, db: Session = Depends(get_db)) -> User:
    """Register a new user.

    Steps:
      1. Reject if the email is already taken (409 Conflict).
      2. Hash the plaintext password (never store it raw).
      3. Insert the new user and return it (FastAPI serializes via UserOut).
    """
    # 1. Uniqueness check. select(...).where(...) is the SQLAlchemy 2.0 style;
    #    db.scalar returns the first matching User or None.
    existing_user = db.scalar(select(User).where(User.email == payload.email))
    if existing_user is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    # 2. Build the ORM object with a hashed password.
    new_user = User(
        email=payload.email,
        hashed_password=hash_password(payload.password),
    )

    # 3. Persist: add -> commit -> refresh (to load DB-generated id/created_at).
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return new_user


@router.post("/login", response_model=Token)
def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
) -> Token:
    """Authenticate a user and return a JWT access token.

    Uses OAuth2PasswordRequestForm, so the request is FORM data with fields
    `username` and `password` (the OAuth2 standard). We treat `username` as the
    user's email.

    Security note: we return the SAME error for "no such email" and "wrong
    password" so attackers can't tell which emails are registered.
    """
    user = db.scalar(select(User).where(User.email == form_data.username))

    if user is None or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # The token's subject is the user id (as a string, per JWT convention).
    access_token = create_access_token(subject=str(user.id))
    return Token(access_token=access_token)


@router.get("/me", response_model=UserOut)
def read_current_user(current_user: User = Depends(get_current_user)) -> User:
    """Return the currently authenticated user.

    This is our first PROTECTED route: it depends on get_current_user, so a
    valid Bearer token is required. Without one, FastAPI returns 401.
    """
    return current_user
