"""
thread_repository.py — Pure data-access functions for ai_threads table.
"""

import sqlite3
from typing import Optional


def list_by_user(
    db: sqlite3.Connection,
    user_id: str,
    page: int = 1,
    page_size: int = 20,
) -> list[dict]:
    offset = (page - 1) * page_size
    cursor = db.cursor()
    cursor.execute(
        "SELECT id, title, created_at, updated_at FROM ai_threads "
        "WHERE user_id = ? ORDER BY updated_at DESC LIMIT ? OFFSET ?",
        (user_id, page_size, offset),
    )
    return [dict(row) for row in cursor.fetchall()]


def count_by_user(db: sqlite3.Connection, user_id: str) -> int:
    cursor = db.cursor()
    cursor.execute(
        "SELECT COUNT(*) FROM ai_threads WHERE user_id = ?", (user_id,)
    )
    return cursor.fetchone()[0]


def get_by_id(
    db: sqlite3.Connection, thread_id: str, user_id: str
) -> Optional[dict]:
    cursor = db.cursor()
    cursor.execute(
        "SELECT id, title, created_at, updated_at FROM ai_threads "
        "WHERE id = ? AND user_id = ?",
        (thread_id, user_id),
    )
    row = cursor.fetchone()
    return dict(row) if row else None


def create(
    db: sqlite3.Connection,
    thread_id: str,
    user_id: str,
    title: str,
    now: str,
) -> dict:
    cursor = db.cursor()
    cursor.execute(
        "INSERT INTO ai_threads (id, user_id, title, created_at, updated_at) "
        "VALUES (?, ?, ?, ?, ?)",
        (thread_id, user_id, title, now, now),
    )
    db.commit()
    return {"id": thread_id, "title": title, "created_at": now, "updated_at": now}


def update_title(
    db: sqlite3.Connection,
    thread_id: str,
    user_id: str,
    new_title: str,
    now: str,
) -> bool:
    cursor = db.cursor()
    cursor.execute(
        "UPDATE ai_threads SET title = ?, updated_at = ? "
        "WHERE id = ? AND user_id = ?",
        (new_title, now, thread_id, user_id),
    )
    db.commit()
    return cursor.rowcount > 0


def touch(db: sqlite3.Connection, thread_id: str, now: str) -> None:
    """Update the updated_at timestamp (called after a new message)."""
    cursor = db.cursor()
    cursor.execute(
        "UPDATE ai_threads SET updated_at = ? WHERE id = ?",
        (now, thread_id),
    )
    db.commit()


def delete(
    db: sqlite3.Connection, thread_id: str, user_id: str
) -> bool:
    cursor = db.cursor()
    cursor.execute(
        "DELETE FROM ai_threads WHERE id = ? AND user_id = ?",
        (thread_id, user_id),
    )
    db.commit()
    return cursor.rowcount > 0
