"""
Schemas related to authentication tokens.
"""

from pydantic import BaseModel


class Token(BaseModel):
    """The JSON returned by POST /auth/login.

    `token_type` is always "bearer" — it tells the client to send the token
    in the header as:  Authorization: Bearer <access_token>
    """

    access_token: str
    token_type: str = "bearer"
