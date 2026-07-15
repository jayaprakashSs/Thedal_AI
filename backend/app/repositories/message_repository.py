"""
message_repository.py — Pure data-access functions for ai_messages table.
"""

import sqlite3


def list_by_thread(
    db: sqlite3.Connection,
    thread_id: str,
    page: int = 1,
    page_size: int = 50,
) -> list[dict]:
    offset = (page - 1) * page_size
    cursor = db.cursor()
    cursor.execute(
        "SELECT id, role, content, created_at FROM ai_messages "
        "WHERE thread_id = ? ORDER BY created_at ASC LIMIT ? OFFSET ?",
        (thread_id, page_size, offset),
    )
    return [dict(row) for row in cursor.fetchall()]


def count_by_thread(db: sqlite3.Connection, thread_id: str) -> int:
    cursor = db.cursor()
    cursor.execute(
        "SELECT COUNT(*) FROM ai_messages WHERE thread_id = ?", (thread_id,)
    )
    return cursor.fetchone()[0]


def create(
    db: sqlite3.Connection,
    message_id: str,
    thread_id: str,
    role: str,
    content: str,
    now: str,
) -> dict:
    cursor = db.cursor()
    cursor.execute(
        "INSERT INTO ai_messages (id, thread_id, role, content, created_at) "
        "VALUES (?, ?, ?, ?, ?)",
        (message_id, thread_id, role, content, now),
    )
    db.commit()
    return {
        "id": message_id,
        "thread_id": thread_id,
        "role": role,
        "content": content,
        "created_at": now,
    }


def bulk_create(
    db: sqlite3.Connection,
    messages: list[dict],
) -> None:
    """Insert multiple messages atomically. Each dict must have id, thread_id, role, content, created_at."""
    cursor = db.cursor()
    cursor.executemany(
        "INSERT INTO ai_messages (id, thread_id, role, content, created_at) "
        "VALUES (:id, :thread_id, :role, :content, :created_at)",
        messages,
    )
    db.commit()
