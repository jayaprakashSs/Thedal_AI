"""
auth.py (router) — Thin HTTP layer for authentication.
All business logic lives in auth_service.
"""

import sqlite3
from fastapi import APIRouter, Depends, Response
from ..database import get_db
from ..schemas.auth import LoginRequest, RegisterRequest
from ..services import auth_service
from ..utils.auth import get_current_user
from ..utils.logger import get_logger

logger = get_logger(__name__)
router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register", status_code=201)
def register(req: RegisterRequest, db: sqlite3.Connection = Depends(get_db)):
    user = auth_service.register_user(db, req.email, req.password, req.name)
    return {"message": "User registered successfully", "user": user}


@router.post("/login")
def login(
    req: LoginRequest,
    response: Response,
    db: sqlite3.Connection = Depends(get_db),
):
    user, token = auth_service.login_user(db, req.email, req.password)

    response.set_cookie(
        key="auth_token",
        value=token,
        httponly=True,
        max_age=60 * 60 * 24 * 7,
        samesite="lax",
        secure=False,  # Set True in production (HTTPS only)
        path="/",
    )
    return {"message": "Login successful", "user": user}


@router.post("/logout")
def logout(response: Response):
    response.delete_cookie(key="auth_token", path="/")
    return {"message": "Logged out successfully"}


@router.get("/me")
def me(current_user: dict = Depends(get_current_user)):
    return {"user": current_user}
