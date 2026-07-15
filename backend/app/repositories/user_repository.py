"""
user_repository.py — Pure data-access functions for the User table.
No business logic here; all validation happens in services.
"""

import sqlite3
from typing import Optional


def get_by_id(db: sqlite3.Connection, user_id: str) -> Optional[dict]:
    cursor = db.cursor()
    cursor.execute(
        "SELECT id, email, name, createdAt FROM User WHERE id = ?",
        (user_id,),
    )
    row = cursor.fetchone()
    return dict(row) if row else None


def get_by_email(db: sqlite3.Connection, email: str) -> Optional[dict]:
    cursor = db.cursor()
    cursor.execute(
        "SELECT id, email, name, passwordHash, createdAt FROM User WHERE email = ?",
        (email,),
    )
    row = cursor.fetchone()
    return dict(row) if row else None


def create(
    db: sqlite3.Connection,
    user_id: str,
    email: str,
    name: Optional[str],
    password_hash: str,
    now: str,
) -> dict:
    cursor = db.cursor()
    cursor.execute(
        "INSERT INTO User (id, email, name, passwordHash, createdAt, updatedAt) "
        "VALUES (?, ?, ?, ?, ?, ?)",
        (user_id, email, name, password_hash, now, now),
    )
    db.commit()
    return {"id": user_id, "email": email, "name": name, "createdAt": now}


def update_profile(
    db: sqlite3.Connection,
    user_id: str,
    name: Optional[str],
    email: str,
    now: str,
) -> dict:
    cursor = db.cursor()
    cursor.execute(
        "UPDATE User SET name = ?, email = ?, updatedAt = ? WHERE id = ?",
        (name, email, now, user_id),
    )
    db.commit()
    return get_by_id(db, user_id)


def update_password(
    db: sqlite3.Connection,
    user_id: str,
    password_hash: str,
    now: str,
) -> None:
    cursor = db.cursor()
    cursor.execute(
        "UPDATE User SET passwordHash = ?, updatedAt = ? WHERE id = ?",
        (password_hash, now, user_id),
    )
    db.commit()
