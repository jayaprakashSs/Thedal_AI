"""
requirement_service.py — Parses raw user requirement text into structured tasks
using the OpenRouter API (same infrastructure as chat_service).
"""

import json
import httpx
from ..config import OPENROUTER_API_KEY, OPENROUTER_MODEL, OPENROUTER_TIMEOUT
from ..utils.logger import get_logger

logger = get_logger(__name__)

PARSE_SYSTEM_PROMPT = """You are a software architect. Given a list of update requests, output ONLY a JSON array of tasks.
No markdown, no explanation — raw JSON only.

Schema:
[{"title":"short title","description":"exact implementation detail","target_files":["path/to/file"],"order":1}]

File path rules: frontend → src/components or src/app, backend → backend/app/routers or backend/app/services, DB → backend/app/database.py
One task per requirement. Order foundational (backend/DB) tasks before UI tasks."""



async def parse_requirements(raw_text: str) -> list[dict]:
    """Call OpenRouter to parse raw requirement text into a structured task list."""
    if not OPENROUTER_API_KEY:
        raise RuntimeError("OPENROUTER_API_KEY is not configured.")

    payload = {
        "model": OPENROUTER_MODEL,
        "messages": [
            {"role": "system", "content": PARSE_SYSTEM_PROMPT},
            {"role": "user", "content": raw_text},
        ],
        "temperature": 0.2,
        "max_tokens": 2048,
    }

    async with httpx.AsyncClient(timeout=OPENROUTER_TIMEOUT) as client:
        response = await client.post(
            "https://openrouter.ai/api/v1/chat/completions",
            json=payload,
            headers={
                "Authorization": f"Bearer {OPENROUTER_API_KEY}",
                "Content-Type": "application/json",
                "HTTP-Referer": "https://thedal.ai",
                "X-Title": "Thedal AI Requirement Parser",
            },
        )
        response.raise_for_status()

    resp_json = response.json()
    logger.info("OpenRouter raw response keys: %s", list(resp_json.keys()))

    # Guard: check for top-level API error (e.g. rate limit, content policy)
    if "error" in resp_json:
        raise RuntimeError(f"OpenRouter API error: {resp_json['error']}")

    choices = resp_json.get("choices", [])
    if not choices:
        raise RuntimeError(f"OpenRouter returned no choices. Full response: {resp_json}")

    message = choices[0].get("message", {})
    finish_reason = choices[0].get("finish_reason", "unknown")

    # content can be None when model uses tool_calls or hits a content filter
    content = message.get("content") or ""
    content = content.strip()

    logger.info(
        "Parse response: finish_reason=%s content_len=%d preview=%s",
        finish_reason, len(content), repr(content[:200]),
    )

    if not content:
        raise RuntimeError(
            f"Model returned empty content (finish_reason={finish_reason}). "
            f"The system prompt may be too long for this model. Try a shorter input."
        )

    # Strip accidental markdown fences
    if content.startswith("```"):
        lines = content.split("\n")
        lines = [l for l in lines if not l.strip().startswith("```")]
        content = "\n".join(lines).strip()

    # Find the JSON array bounds (handles any leading/trailing text)
    start = content.find("[")
    end = content.rfind("]") + 1
    if start != -1 and end > start:
        content = content[start:end]

    try:
        tasks = json.loads(content)
    except json.JSONDecodeError as e:
        raise RuntimeError(
            f"Model output is not valid JSON: {e}. "
            f"Raw content (first 300 chars): {repr(content[:300])}"
        )

    if not isinstance(tasks, list):
        raise ValueError(f"Expected JSON array from model, got {type(tasks).__name__}: {tasks}")

    return tasks

