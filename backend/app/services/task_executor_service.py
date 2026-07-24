"""
task_executor_service.py — Executes a single UpdateTask by calling OpenRouter
to generate implementation guidance (unified diff format), validates, retries.
"""

import json
import httpx
import sqlite3
from ..config import OPENROUTER_API_KEY, OPENROUTER_MODEL, OPENROUTER_TIMEOUT
from ..repositories import requirement_repo
from ..utils.logger import get_logger

logger = get_logger(__name__)

MAX_RETRIES = 2

CODE_GEN_SYSTEM_PROMPT = """You are a senior engineer implementing ONE specific task
in the Thedal AI codebase (Next.js 15 frontend + FastAPI backend + SQLite).

You will be given:
- Task title
- Detailed description
- Target files

Your output must be a UNIFIED DIFF (git diff format) covering only the affected files.

Rules:
- Output raw diff only. No markdown fences, no explanation text before or after.
- Only touch the files listed in "Target files". Do not modify unrelated files.
- Follow existing code style:
  - Frontend: TypeScript, React functional components, Tailwind CSS, "use client" directive
  - Backend: Python 3.12, FastAPI, Pydantic v2, raw SQLite via sqlite3
- For logout changes: clear JWT cookie server-side AND reset client auth state (React Query cache) — do not leave stale auth state.
- For new backend endpoints: add Pydantic schema, repository function, and router handler.
- Diff header format: --- a/path/to/file  +++ b/path/to/file

If no changes are needed for a file, skip it entirely.
"""


def _validate_diff(diff: str) -> tuple[bool, str | None]:
    """
    Basic validation: ensure the diff is non-empty and has proper unified diff markers.
    Windows-safe (no subprocess git apply).
    """
    if not diff or not diff.strip():
        return False, "Empty diff generated — no changes produced."

    lines = diff.strip().splitlines()
    has_diff_marker = any(
        l.startswith("--- ") or l.startswith("+++ ") or l.startswith("@@ ")
        for l in lines
    )
    if not has_diff_marker:
        return False, "Output does not look like a valid unified diff (missing --- / +++ / @@ markers)."

    return True, None


async def execute_task(db: sqlite3.Connection, task_id: str) -> dict:
    """
    Execute one UpdateTask: generate an implementation diff, validate it,
    retry up to MAX_RETRIES times, then persist result.
    """
    task = requirement_repo.get_task(db, task_id)
    if not task:
        return {"status": "failed", "error": f"Task {task_id} not found."}

    if task["status"] == "done":
        return {"status": "done", "diff": task.get("diffApplied", "")}

    # Parse target files from JSON string
    try:
        target_files = json.loads(task["targetFiles"]) if task["targetFiles"] else []
    except (json.JSONDecodeError, TypeError):
        target_files = []

    requirement_repo.update_task_status(db, task_id, "in_progress")

    last_error: str | None = None

    for attempt in range(MAX_RETRIES + 1):
        user_prompt = f"""Task: {task['title']}

Description:
{task['description']}

Target files:
{chr(10).join(f'  - {f}' for f in target_files) or '  (infer from description)'}
"""
        if attempt > 0 and last_error:
            user_prompt += f"\n\nPrevious attempt failed validation:\n{last_error}\nPlease fix the issue and output a valid unified diff."

        try:
            diff = await _call_openrouter(CODE_GEN_SYSTEM_PROMPT, user_prompt)
        except Exception as exc:
            last_error = str(exc)
            logger.warning(
                "OpenRouter call failed on attempt %d for task %s: %s",
                attempt + 1, task_id, last_error,
            )
            if attempt >= MAX_RETRIES:
                break
            continue

        valid, error = _validate_diff(diff)

        if valid:
            requirement_repo.save_diff(db, task_id, diff)
            logger.info("Task %s completed on attempt %d", task_id, attempt + 1)
            return {"status": "done", "diff": diff}

        last_error = error
        logger.warning(
            "Diff validation failed on attempt %d for task %s: %s",
            attempt + 1, task_id, error,
        )

        current_retry = attempt + 1
        requirement_repo.update_task_status(
            db, task_id, "in_progress", error_message=error, retry_count=current_retry
        )

    # All retries exhausted
    requirement_repo.update_task_status(
        db, task_id, "failed",
        error_message=last_error or "Max retries exceeded.",
        retry_count=MAX_RETRIES,
    )
    return {"status": "failed", "error": last_error}


async def _call_openrouter(system_prompt: str, user_prompt: str) -> str:
    """Shared OpenRouter call helper used by the executor."""
    if not OPENROUTER_API_KEY:
        raise RuntimeError("OPENROUTER_API_KEY is not configured.")

    payload = {
        "model": OPENROUTER_MODEL,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        "temperature": 0.1,
        "max_tokens": 4096,
    }

    async with httpx.AsyncClient(timeout=OPENROUTER_TIMEOUT) as client:
        response = await client.post(
            "https://openrouter.ai/api/v1/chat/completions",
            json=payload,
            headers={
                "Authorization": f"Bearer {OPENROUTER_API_KEY}",
                "Content-Type": "application/json",
                "HTTP-Referer": "https://thedal.ai",
                "X-Title": "Thedal AI Task Executor",
            },
        )
        response.raise_for_status()

    return response.json()["choices"][0]["message"]["content"].strip()
