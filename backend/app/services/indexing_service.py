"""Persistent, safe codebase index used by @codebase and file-scoped chat context."""

import hashlib
import os
import sqlite3
from datetime import datetime, timezone
from typing import Iterable

from . import project_service


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def scan_project() -> list[dict]:
    """Read supported source files beneath the active workspace only."""
    indexed_files: list[dict] = []
    for root, dirs, files in os.walk(project_service.ROOT_DIR):
        dirs[:] = [directory for directory in dirs if directory not in project_service.EXCLUDED_DIRS]
        for filename in files:
            if filename in project_service.EXCLUDED_FILES:
                continue
            extension = os.path.splitext(filename)[1]
            if extension not in project_service.SUPPORTED_EXTENSIONS and filename not in project_service.SUPPORTED_EXTENSIONS:
                continue
            absolute_path = os.path.join(root, filename)
            try:
                with open(absolute_path, "r", encoding="utf-8", errors="ignore") as source_file:
                    content = source_file.read()
            except OSError:
                continue
            indexed_files.append({
                "path": os.path.relpath(absolute_path, project_service.ROOT_DIR).replace("\\", "/"),
                "content": content,
                "hash": hashlib.sha256(content.encode("utf-8")).hexdigest(),
                "line_count": content.count("\n") + 1,
            })
    return indexed_files


def reindex_project(db: sqlite3.Connection) -> dict:
    """Refresh the index. File content is never accepted from the browser."""
    files = scan_project()
    db.execute("DELETE FROM IndexedFile")
    db.executemany(
        """
        INSERT INTO IndexedFile (path, content, hash, lineCount, updatedAt)
        VALUES (?, ?, ?, ?, ?)
        """,
        [(item["path"], item["content"], item["hash"], item["line_count"], _now()) for item in files],
    )
    db.commit()
    return {"indexed_files": len(files), "workspace": project_service.ROOT_DIR}


def index_status(db: sqlite3.Connection) -> dict:
    row = db.execute("SELECT COUNT(*) AS total, MAX(updatedAt) AS updated_at FROM IndexedFile").fetchone()
    return {"indexed_files": row["total"], "updated_at": row["updated_at"], "workspace": project_service.ROOT_DIR}


def ensure_index(db: sqlite3.Connection) -> None:
    if index_status(db)["indexed_files"] == 0:
        reindex_project(db)


def search_index(db: sqlite3.Connection, query: str, limit: int = 50) -> list[dict]:
    """Fast lexical path/content search; embeddings can be added without changing callers."""
    term = f"%{query.strip()}%"
    rows = db.execute(
        """
        SELECT path, lineCount FROM IndexedFile
        WHERE path LIKE ? COLLATE NOCASE OR content LIKE ? COLLATE NOCASE
        ORDER BY CASE WHEN path LIKE ? COLLATE NOCASE THEN 0 ELSE 1 END, path
        LIMIT ?
        """,
        (term, term, term, limit),
    ).fetchall()
    return [{"path": row["path"], "line_count": row["lineCount"]} for row in rows]


def build_file_context(db: sqlite3.Connection, paths: Iterable[str], max_files: int = 12, max_chars: int = 60_000) -> str:
    """Resolve only explicit file mentions, bounded to keep chat requests reliable."""
    valid_paths = [path for path in dict.fromkeys(paths) if path and not path.startswith("@")][:max_files]
    if not valid_paths:
        return ""
    placeholders = ",".join("?" for _ in valid_paths)
    rows = db.execute(
        f"SELECT path, content FROM IndexedFile WHERE path IN ({placeholders})", valid_paths
    ).fetchall()
    chunks: list[str] = []
    used = 0
    for row in rows:
        chunk = f"--- FILE: {row['path']} ---\n{row['content']}"
        if used + len(chunk) > max_chars:
            break
        chunks.append(chunk)
        used += len(chunk)
    return "\n\n".join(chunks)
