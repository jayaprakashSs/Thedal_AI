import sqlite3
import datetime
import uuid
from fastapi import APIRouter, Depends, Response, HTTPException
from ..database import get_db
from ..models import LoginRequest, RegisterRequest
from ..utils.auth import hash_password, verify_password, create_jwt_token, get_current_user

router = APIRouter(prefix="/api/auth", tags=["auth"])

@router.post("/register", status_code=201)
def register(req: RegisterRequest, db: sqlite3.Connection = Depends(get_db)):
    cursor = db.cursor()
    cursor.execute("SELECT id FROM User WHERE email = ?", (req.email,))
    if cursor.fetchone():
        raise HTTPException(status_code=400, detail="User with this email already exists")
    
    hashed = hash_password(req.password)
    user_id = str(uuid.uuid4())
    now = datetime.datetime.utcnow().isoformat() + "Z"
    
    cursor.execute(
        "INSERT INTO User (id, email, name, passwordHash, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?)",
        (user_id, req.email, req.name, hashed, now, now)
    )
    db.commit()
    
    return {
        "message": "User registered successfully",
        "user": {"id": user_id, "email": req.email, "name": req.name}
    }

@router.post("/login")
def login(req: LoginRequest, response: Response, db: sqlite3.Connection = Depends(get_db)):
    cursor = db.cursor()
    cursor.execute("SELECT id, email, name, passwordHash FROM User WHERE email = ?", (req.email,))
    user = cursor.fetchone()
    
    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    if not verify_password(req.password, user["passwordHash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    payload = {
        "userId": user["id"],
        "email": user["email"],
        "name": user["name"],
        "exp": datetime.datetime.utcnow() + datetime.timedelta(days=7)
    }
    token = create_jwt_token(payload)
    
    response.set_cookie(
        key="auth_token",
        value=token,
        httponly=True,
        max_age=60 * 60 * 24 * 7,
        samesite="lax",
        secure=False,
        path="/"
    )
    
    return {
        "message": "Login successful",
        "user": {"id": user["id"], "email": user["email"], "name": user["name"]}
    }

@router.post("/logout")
def logout(response: Response):
    response.delete_cookie(key="auth_token", path="/")
    return {"message": "Logged out successfully"}

@router.get("/me")
def me(current_user: dict = Depends(get_current_user)):
    return {"user": current_user}
