"""
snippet_repository.py — Pure data-access functions for SavedSnippet.
"""

import sqlite3
from typing import Optional


def list_snippets(db: sqlite3.Connection, thread_id: Optional[str] = None) -> list[dict]:
    cursor = db.cursor()
    if thread_id:
        cursor.execute(
            "SELECT id, title, code, language, threadId, createdAt FROM SavedSnippet WHERE threadId = ? ORDER BY createdAt DESC",
            (thread_id,),
        )
    else:
        cursor.execute(
            "SELECT id, title, code, language, threadId, createdAt FROM SavedSnippet ORDER BY createdAt DESC"
        )
    return [dict(row) for row in cursor.fetchall()]


def get_snippet(db: sqlite3.Connection, snippet_id: str) -> Optional[dict]:
    cursor = db.cursor()
    cursor.execute(
        "SELECT id, title, code, language, threadId, createdAt FROM SavedSnippet WHERE id = ?",
        (snippet_id,),
    )
    row = cursor.fetchone()
    return dict(row) if row else None


def create_snippet(
    db: sqlite3.Connection,
    snippet_id: str,
    title: str,
    code: str,
    language: str,
    thread_id: Optional[str] = None,
) -> dict:
    cursor = db.cursor()
    cursor.execute(
        "INSERT INTO SavedSnippet (id, title, code, language, threadId) VALUES (?, ?, ?, ?, ?)",
        (snippet_id, title, code, language, thread_id),
    )
    db.commit()
    return {
        "id": snippet_id,
        "title": title,
        "code": code,
        "language": language,
        "threadId": thread_id,
    }


def delete_snippet(db: sqlite3.Connection, snippet_id: str) -> bool:
    cursor = db.cursor()
    cursor.execute("DELETE FROM SavedSnippet WHERE id = ?", (snippet_id,))
    db.commit()
    return cursor.rowcount > 0
