"""
requirement_repo.py — SQLite CRUD layer for FeatureRequest and UpdateTask.
"""

import uuid
import json
import sqlite3
import datetime
from typing import Optional


def _now() -> str:
    return datetime.datetime.utcnow().isoformat() + "Z"


# ---------------------------------------------------------------------------
# FeatureRequest
# ---------------------------------------------------------------------------

def create_feature_request(
    db: sqlite3.Connection,
    raw_text: str,
    parsed_tasks: list[dict],
) -> dict:
    """Insert a FeatureRequest row and its child UpdateTask rows."""
    request_id = str(uuid.uuid4())
    now = _now()

    db.execute(
        "INSERT INTO FeatureRequest (id, rawInput, status, createdAt) VALUES (?, ?, ?, ?)",
        (request_id, raw_text, "pending", now),
    )

    tasks = []
    for i, t in enumerate(parsed_tasks):
        task_id = str(uuid.uuid4())
        target_files = json.dumps(t.get("target_files", []))
        db.execute(
            """
            INSERT INTO UpdateTask
                (id, featureRequestId, title, targetFiles, description, taskOrder,
                 status, retryCount, createdAt, updatedAt)
            VALUES (?, ?, ?, ?, ?, ?, 'pending', 0, ?, ?)
            """,
            (
                task_id,
                request_id,
                t.get("title", f"Task {i + 1}"),
                target_files,
                t.get("description", ""),
                t.get("order", i + 1),
                now,
                now,
            ),
        )
        tasks.append({
            "id": task_id,
            "featureRequestId": request_id,
            "title": t.get("title", f"Task {i + 1}"),
            "targetFiles": target_files,
            "description": t.get("description", ""),
            "taskOrder": t.get("order", i + 1),
            "status": "pending",
            "diffApplied": None,
            "errorMessage": None,
            "retryCount": 0,
            "createdAt": now,
            "updatedAt": now,
        })

    db.commit()

    return {
        "id": request_id,
        "rawInput": raw_text,
        "status": "pending",
        "createdAt": now,
        "tasks": tasks,
    }


def get_feature_request(db: sqlite3.Connection, request_id: str) -> Optional[dict]:
    """Fetch a FeatureRequest with all its tasks."""
    row = db.execute(
        "SELECT id, rawInput, status, createdAt FROM FeatureRequest WHERE id = ?",
        (request_id,),
    ).fetchone()

    if not row:
        return None

    tasks = db.execute(
        """
        SELECT id, featureRequestId, title, targetFiles, description, taskOrder,
               status, diffApplied, errorMessage, retryCount, createdAt, updatedAt
        FROM UpdateTask
        WHERE featureRequestId = ?
        ORDER BY taskOrder ASC
        """,
        (request_id,),
    ).fetchall()

    return {
        "id": row[0],
        "rawInput": row[1],
        "status": row[2],
        "createdAt": row[3],
        "tasks": [_task_row_to_dict(t) for t in tasks],
    }


# ---------------------------------------------------------------------------
# UpdateTask
# ---------------------------------------------------------------------------

def get_task(db: sqlite3.Connection, task_id: str) -> Optional[dict]:
    row = db.execute(
        """
        SELECT id, featureRequestId, title, targetFiles, description, taskOrder,
               status, diffApplied, errorMessage, retryCount, createdAt, updatedAt
        FROM UpdateTask WHERE id = ?
        """,
        (task_id,),
    ).fetchone()
    return _task_row_to_dict(row) if row else None


def update_task_status(
    db: sqlite3.Connection,
    task_id: str,
    status: str,
    error_message: Optional[str] = None,
    retry_count: Optional[int] = None,
) -> None:
    now = _now()
    if retry_count is not None:
        db.execute(
            "UPDATE UpdateTask SET status=?, errorMessage=?, retryCount=?, updatedAt=? WHERE id=?",
            (status, error_message, retry_count, now, task_id),
        )
    else:
        db.execute(
            "UPDATE UpdateTask SET status=?, errorMessage=?, updatedAt=? WHERE id=?",
            (status, error_message, now, task_id),
        )
    db.commit()


def save_diff(db: sqlite3.Connection, task_id: str, diff: str) -> None:
    now = _now()
    db.execute(
        "UPDATE UpdateTask SET diffApplied=?, status='done', updatedAt=? WHERE id=?",
        (diff, now, task_id),
    )
    db.commit()


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _task_row_to_dict(row) -> dict:
    return {
        "id": row[0],
        "featureRequestId": row[1],
        "title": row[2],
        "targetFiles": row[3],
        "description": row[4],
        "taskOrder": row[5],
        "status": row[6],
        "diffApplied": row[7],
        "errorMessage": row[8],
        "retryCount": row[9],
        "createdAt": row[10],
        "updatedAt": row[11],
    }
