"""
auth_service.py — Business logic for user registration and login.
Delegates all DB access to user_repository.
"""

import datetime
import uuid
import sqlite3
from typing import Optional

import bcrypt
import jwt

from ..config import JWT_SECRET
from ..repositories import user_repository
from ..utils.errors import UnauthorizedError, ConflictError
from ..utils.logger import get_logger

logger = get_logger(__name__)


# ---------------------------------------------------------------------------
# Password helpers
# ---------------------------------------------------------------------------

def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode("utf-8"), salt).decode("utf-8")


def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode("utf-8"), hashed.encode("utf-8"))


# ---------------------------------------------------------------------------
# JWT helpers
# ---------------------------------------------------------------------------

def create_jwt_token(payload: dict) -> str:
    return jwt.encode(payload, JWT_SECRET, algorithm="HS256")


def decode_jwt_token(token: str) -> dict:
    return jwt.decode(token, JWT_SECRET, algorithms=["HS256"])


# ---------------------------------------------------------------------------
# Service functions
# ---------------------------------------------------------------------------

def register_user(
    db: sqlite3.Connection,
    email: str,
    password: str,
    name: Optional[str] = None,
) -> dict:
    """Register a new user. Raises ConflictError if email already taken."""
    existing = user_repository.get_by_email(db, email)
    if existing:
        raise ConflictError("A user with this email already exists.")

    user_id = str(uuid.uuid4())
    now = datetime.datetime.utcnow().isoformat() + "Z"
    hashed = hash_password(password)

    user = user_repository.create(db, user_id, email, name, hashed, now)
    logger.info("User registered", extra={"user_id": user_id, "email": email})
    return user


def login_user(db: sqlite3.Connection, email: str, password: str) -> tuple[dict, str]:
    """
    Validate credentials and return (user_dict, jwt_token).
    Raises UnauthorizedError on invalid credentials.
    """
    row = user_repository.get_by_email(db, email)
    if not row:
        raise UnauthorizedError("Invalid email or password.")

    if not verify_password(password, row["passwordHash"]):
        raise UnauthorizedError("Invalid email or password.")

    payload = {
        "userId": row["id"],
        "email": row["email"],
        "name": row["name"],
        "exp": datetime.datetime.utcnow() + datetime.timedelta(days=7),
    }
    token = create_jwt_token(payload)

    user = {"id": row["id"], "email": row["email"], "name": row["name"]}
    logger.info("User logged in", extra={"user_id": row["id"]})
    return user, token


def get_current_user_from_token(
    db: sqlite3.Connection, token: Optional[str]
) -> dict:
    """Decode JWT and fetch the user from DB. Raises UnauthorizedError on failure."""
    if not token:
        raise UnauthorizedError("Not authenticated.")
    try:
        payload = decode_jwt_token(token)
    except jwt.PyJWTError:
        raise UnauthorizedError("Invalid or expired session token.")

    user_id = payload.get("userId")
    if not user_id:
        raise UnauthorizedError("Invalid token structure.")

    user = user_repository.get_by_id(db, user_id)
    if not user:
        raise UnauthorizedError("User not found.")

    return user
