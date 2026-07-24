"""Plan multi-file edits. This service never writes files; the diff UI remains the approval gate."""

import json
import re
import sqlite3

import httpx

from ..config import OPENROUTER_MODEL, OPENROUTER_TIMEOUT
from . import indexing_service, settings_service


def _json_payload(text: str) -> list[dict]:
    cleaned = re.sub(r"^```(?:json)?\s*|\s*```$", "", text.strip(), flags=re.IGNORECASE)
    payload = json.loads(cleaned)
    if not isinstance(payload, list):
        raise ValueError("The model did not return an edit list.")
    return payload


async def plan_edits(
    db: sqlite3.Connection, user_id: str, task: str, paths: list[str], model: str | None = None
) -> list[dict]:
    indexing_service.ensure_index(db)
    context = indexing_service.build_file_context(db, paths, max_files=12, max_chars=80_000)
    if not context:
        raise ValueError("Choose at least one indexed project file before composing edits.")

    api_key = settings_service.get_user_openrouter_key(db, user_id)
    if not api_key:
        raise RuntimeError("OpenRouter API key is not configured.")
    selected_model = model or settings_service.get_user_default_model(db, user_id) or OPENROUTER_MODEL
    prompt = f"""You are a careful coding agent. Plan edits for this task:
{task}

Only modify files supplied below. Return ONLY a JSON array of objects with `path` and `content` (the full new file content). Do not add markdown.

{context}"""
    async with httpx.AsyncClient(timeout=OPENROUTER_TIMEOUT) as client:
        response = await client.post(
            "https://openrouter.ai/api/v1/chat/completions",
            headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
            json={"model": selected_model, "messages": [{"role": "user", "content": prompt}], "stream": False},
        )
    response.raise_for_status()
    content = response.json()["choices"][0]["message"]["content"]
    proposed = _json_payload(content)
    originals = {row["path"]: row["content"] for row in db.execute(
        f"SELECT path, content FROM IndexedFile WHERE path IN ({','.join('?' for _ in paths)})", paths
    ).fetchall()}
    edits = []
    for edit in proposed:
        path, new_content = edit.get("path"), edit.get("content")
        if path not in originals or not isinstance(new_content, str):
            continue
        if new_content != originals[path]:
            edits.append({"path": path, "original_content": originals[path], "modified_content": new_content})
    return edits
