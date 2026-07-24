"""Checkpoint storage for reviewed workspace edits and one-click rollback."""

import sqlite3
import uuid
from datetime import datetime, timezone

from . import project_service


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def create_checkpoint(db: sqlite3.Connection, user_id: str, path: str, before: str, after: str) -> str:
    checkpoint_id = str(uuid.uuid4())
    db.execute(
        """
        INSERT INTO WorkspaceCheckpoint (id, userId, filePath, beforeContent, afterContent, createdAt)
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        (checkpoint_id, user_id, path, before, after, _now()),
    )
    db.commit()
    return checkpoint_id


def rollback_checkpoint(db: sqlite3.Connection, user_id: str, checkpoint_id: str) -> dict | None:
    checkpoint = db.execute(
        """SELECT id, filePath, beforeContent FROM WorkspaceCheckpoint
           WHERE id = ? AND userId = ?""",
        (checkpoint_id, user_id),
    ).fetchone()
    if not checkpoint:
        return None
    project_service.write_project_file(checkpoint["filePath"], checkpoint["beforeContent"])
    return {"path": checkpoint["filePath"], "checkpoint_id": checkpoint["id"]}
