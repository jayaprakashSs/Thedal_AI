"""
auth.py (utils) — FastAPI dependency for extracting the current user from the cookie.
Delegates token verification and user lookup to auth_service.
"""

import sqlite3
from typing import Optional
from fastapi import Depends, Cookie
from ..database import get_db
from ..services import auth_service


def get_current_user(
    auth_token: Optional[str] = Cookie(None),
    db: sqlite3.Connection = Depends(get_db),
) -> dict:
    """FastAPI dependency: decode the JWT cookie and return the authenticated user dict."""
    return auth_service.get_current_user_from_token(db, auth_token)
