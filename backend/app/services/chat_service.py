import datetime
import uuid
import sqlite3
import time
import json
import httpx
from typing import Optional, AsyncGenerator

from ..repositories import thread_repository, message_repository
from ..utils.errors import NotFoundError, ForbiddenError
from ..utils.logger import get_logger
from ..config import OPENROUTER_API_KEY, OPENROUTER_MODEL, OPENROUTER_TIMEOUT
from . import settings_service, metrics_service

logger = get_logger(__name__)


def _now() -> str:
    return datetime.datetime.utcnow().isoformat() + "Z"


# ---------------------------------------------------------------------------
# Threads
# ---------------------------------------------------------------------------

def list_threads(
    db: sqlite3.Connection,
    user_id: str,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    threads = thread_repository.list_by_user(db, user_id, page, page_size)
    total = thread_repository.count_by_user(db, user_id)
    return {"threads": threads, "total": total, "page": page, "page_size": page_size}


def create_thread(
    db: sqlite3.Connection,
    user_id: str,
    title: str,
) -> dict:
    cleaned = (title or "").strip() or "New Chat"
    thread_id = str(uuid.uuid4())
    thread = thread_repository.create(db, thread_id, user_id, cleaned, _now())
    logger.info("Thread created", extra={"thread_id": thread_id, "user_id": user_id})
    return thread


def get_thread_with_messages(
    db: sqlite3.Connection,
    thread_id: str,
    user_id: str,
    msg_page: int = 1,
    msg_page_size: int = 50,
) -> dict:
    thread = thread_repository.get_by_id(db, thread_id, user_id)
    if not thread:
        raise NotFoundError("Thread not found.")

    messages = message_repository.list_by_thread(db, thread_id, msg_page, msg_page_size)
    total_messages = message_repository.count_by_thread(db, thread_id)
    return {
        "thread": thread,
        "messages": messages,
        "total": total_messages,
        "page": msg_page,
        "page_size": msg_page_size,
    }


def rename_thread(
    db: sqlite3.Connection,
    thread_id: str,
    user_id: str,
    new_title: str,
) -> dict:
    cleaned = (new_title or "").strip()
    if not cleaned:
        raise ValueError("Thread title cannot be empty.")

    updated = thread_repository.update_title(db, thread_id, user_id, cleaned, _now())
    if not updated:
        raise NotFoundError("Thread not found.")

    thread = thread_repository.get_by_id(db, thread_id, user_id)
    logger.info("Thread renamed", extra={"thread_id": thread_id, "new_title": cleaned})
    return thread  # type: ignore[return-value]


def delete_thread(
    db: sqlite3.Connection,
    thread_id: str,
    user_id: str,
) -> None:
    deleted = thread_repository.delete(db, thread_id, user_id)
    if not deleted:
        raise NotFoundError("Thread not found.")
    logger.info("Thread deleted", extra={"thread_id": thread_id, "user_id": user_id})


# ---------------------------------------------------------------------------
# Messages
# ---------------------------------------------------------------------------

def save_exchange(
    db: sqlite3.Connection,
    thread_id: str,
    user_content: str,
    assistant_content: str,
) -> None:
    """Atomically save the user message and the assistant reply."""
    now = _now()
    messages = [
        {
            "id": str(uuid.uuid4()),
            "thread_id": thread_id,
            "role": "user",
            "content": user_content,
            "created_at": now,
        },
        {
            "id": str(uuid.uuid4()),
            "thread_id": thread_id,
            "role": "assistant",
            "content": assistant_content,
            "created_at": now,
        },
    ]
    message_repository.bulk_create(db, messages)
    thread_repository.touch(db, thread_id, now)
    logger.info("Exchange saved", extra={"thread_id": thread_id})


def verify_thread_owner(
    db: sqlite3.Connection,
    thread_id: str,
    user_id: str,
) -> None:
    """Raise NotFoundError if the thread doesn't exist or belong to this user."""
    thread = thread_repository.get_by_id(db, thread_id, user_id)
    if not thread:
        raise NotFoundError("Thread not found.")


def set_active_files(
    db: sqlite3.Connection,
    thread_id: str,
    active_files: list[str],
) -> None:
    """Persist the currently mentioned project files for this conversation."""
    safe_paths = [path for path in dict.fromkeys(active_files) if path and not path.startswith("@")][:12]
    db.execute("UPDATE ai_threads SET active_files = ? WHERE id = ?", (json.dumps(safe_paths), thread_id))
    db.commit()


async def stream_chat_response(
    messages_payload: list[dict],
    thread_id: Optional[str],
    user_content: str,
    user_id: str,
    selected_model: str,
    mode: str,
    db: sqlite3.Connection,
) -> AsyncGenerator[str, None]:
    """
    Stream tokens from OpenRouter as SSE data events with fallback logic.
    Records latency, status, error reasons, and saves thread messages.
    """
    start_time = time.time()
    user_api_key = settings_service.get_user_openrouter_key(db, user_id) or OPENROUTER_API_KEY
    primary_model = selected_model or settings_service.get_user_default_model(db, user_id) or OPENROUTER_MODEL

    if not user_api_key:
        error_msg = "OpenRouter API key is not configured"
        metrics_service.log_ai_request(db, user_id, primary_model, user_content, "", 0, "error", error_msg)
        yield f"data: {json.dumps({'error': error_msg})}\n\n"
        return

    # Fallback model queue
    fallback_list = [
        "google/gemini-flash-1.5",
        "meta-llama/llama-3.1-8b-instruct",
        "openai/gpt-4o-mini",
        "qwen/qwen-2.5-72b-instruct"
    ]
    candidates = [primary_model]
    for model in fallback_list:
        if model not in candidates:
            candidates.append(model)

    headers = {
        "Authorization": f"Bearer {user_api_key}",
        "Content-Type": "application/json",
        "HTTP-Referer": "http://localhost:3000",
        "X-Title": "Thedal AI Workspace",
    }

    full_reply = ""
    status = "error"
    error_message = None
    success_model = primary_model

    for attempt_idx, current_model in enumerate(candidates):
        body = {
            "model": current_model,
            "messages": messages_payload,
            "stream": True,
        }
        
        try:
            if attempt_idx > 0:
                yield f"data: {json.dumps({'warning': f'Primary model failed/timed out. Switching to fallback model: {current_model}'})}\n\n"
                logger.info(f"Model fallback triggered. Switching to {current_model}")

            async with httpx.AsyncClient(timeout=OPENROUTER_TIMEOUT) as client:
                async with client.stream(
                    "POST",
                    "https://openrouter.ai/api/v1/chat/completions",
                    headers=headers,
                    json=body,
                ) as response:
                    if response.status_code != 200:
                        error_body = await response.aread()
                        error_message = f"OpenRouter API error {response.status_code} for {current_model}"
                        logger.error(
                            f"OpenRouter error: {error_message}",
                            extra={"status": response.status_code, "body": error_body.decode(), "model": current_model},
                        )
                        # Try next model in loop
                        continue

                    async for line in response.aiter_lines():
                        if not line.startswith("data: "):
                            continue
                        data = line[6:].strip()
                        if data == "[DONE]":
                            break

                        try:
                            chunk = json.loads(data)
                            token = (
                                chunk.get("choices", [{}])[0]
                                .get("delta", {})
                                .get("content", "")
                            )
                            if token:
                                full_reply += token
                                yield f"data: {json.dumps({'token': token})}\n\n"
                        except Exception:
                            continue
            
            # If we reached here without exception and response was 200, the stream completed successfully
            status = "success"
            success_model = current_model
            error_message = None
            break

        except httpx.TimeoutException:
            error_message = f"Model {current_model} timed out"
            logger.warning(f"Timeout on model {current_model}")
        except Exception as exc:
            error_message = f"Model {current_model} error: {str(exc)}"
            logger.error(f"Error on model {current_model}", exc_info=True)

    if status != "success" and error_message:
        yield f"data: {json.dumps({'error': f'All model attempts failed. Last error: {error_message}'})}\n\n"

    latency_ms = int((time.time() - start_time) * 1000)
    
    # Telemetry logging
    try:
        metrics_service.log_ai_request(
            db, user_id, success_model, user_content, full_reply,
            latency_ms, status, error_message
        )
    except Exception as exc:
        logger.error("Failed to log telemetry", extra={"error": str(exc)})

    # Persist the conversation history if success
    if status == "success" and thread_id and full_reply:
        try:
            save_exchange(db, thread_id, user_content, full_reply)
        except Exception as exc:
            logger.error("Failed to save exchange", extra={"error": str(exc)})

    yield "data: [DONE]\n\n"
