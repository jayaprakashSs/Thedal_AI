"""
prompt_repository.py — Pure data-access functions for PromptTemplate.
"""

import sqlite3
from typing import Optional


def list_templates(db: sqlite3.Connection, mode: Optional[str] = None) -> list[dict]:
    cursor = db.cursor()
    if mode:
        cursor.execute(
            "SELECT id, name, description, content, mode, createdAt FROM PromptTemplate WHERE mode = ? ORDER BY name ASC",
            (mode,),
        )
    else:
        cursor.execute(
            "SELECT id, name, description, content, mode, createdAt FROM PromptTemplate ORDER BY name ASC"
        )
    return [dict(row) for row in cursor.fetchall()]


def get_template(db: sqlite3.Connection, template_id: str) -> Optional[dict]:
    cursor = db.cursor()
    cursor.execute(
        "SELECT id, name, description, content, mode, createdAt FROM PromptTemplate WHERE id = ?",
        (template_id,),
    )
    row = cursor.fetchone()
    return dict(row) if row else None


def create_template(
    db: sqlite3.Connection,
    template_id: str,
    name: str,
    description: str,
    content: str,
    mode: str,
) -> dict:
    cursor = db.cursor()
    cursor.execute(
        "INSERT INTO PromptTemplate (id, name, description, content, mode) VALUES (?, ?, ?, ?, ?)",
        (template_id, name, description, content, mode),
    )
    db.commit()
    return {
        "id": template_id,
        "name": name,
        "description": description,
        "content": content,
        "mode": mode,
    }


def delete_template(db: sqlite3.Connection, template_id: str) -> bool:
    cursor = db.cursor()
    cursor.execute("DELETE FROM PromptTemplate WHERE id = ?", (template_id,))
    db.commit()
    return cursor.rowcount > 0
