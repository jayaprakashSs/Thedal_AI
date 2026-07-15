"""
ai.py (router) — AI chat, thread management, streaming, and telemetry tracking.
"""

import json
import sqlite3
import time
import uuid
from typing import Optional, AsyncGenerator

import httpx
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse

from ..database import get_db
from ..schemas.ai import ChatRequest, CreateThreadRequest, RenameThreadRequest, ApplyDiffRequest
from ..services import chat_service, ai_service, metrics_service, settings_service, project_service
from ..utils.auth import get_current_user
from ..utils.logger import get_logger
from ..config import OPENROUTER_API_KEY, OPENROUTER_MODEL, OPENROUTER_TIMEOUT

logger = get_logger(__name__)
router = APIRouter(prefix="/api/ai", tags=["ai"])

# ---------------------------------------------------------------------------
# Simple in-memory rate limiter (per user, sliding window)
# ---------------------------------------------------------------------------
from collections import defaultdict

_rate_buckets: dict[str, list[float]] = defaultdict(list)
_RATE_LIMIT = 30   # max requests
_RATE_WINDOW = 60  # seconds


def _check_rate_limit(user_id: str) -> None:
    now = time.time()
    bucket = _rate_buckets[user_id]
    _rate_buckets[user_id] = [t for t in bucket if now - t < _RATE_WINDOW]
    if len(_rate_buckets[user_id]) >= _RATE_LIMIT:
        raise HTTPException(
            status_code=429,
            detail=f"Rate limit exceeded. Maximum {_RATE_LIMIT} AI requests per minute.",
        )
    _rate_buckets[user_id].append(now)


# ---------------------------------------------------------------------------
# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------

@router.post("/chat")
async def chat(
    req: ChatRequest,
    current_user: dict = Depends(get_current_user),
    db: sqlite3.Connection = Depends(get_db),
):
    _check_rate_limit(current_user["id"])

    # Intent routing and prompt generation
    user_content = req.messages[-1].content if req.messages else ""
    active_mode = req.mode or "general"
    if active_mode == "general":
        active_mode = ai_service.classify_intent(user_content)

    messages_payload = ai_service.format_messages_with_context(
        req.messages, active_mode, req.file_context
    )

    if req.thread_id:
        chat_service.verify_thread_owner(db, req.thread_id, current_user["id"])

    return StreamingResponse(
        chat_service.stream_chat_response(
            messages_payload,
            req.thread_id,
            user_content,
            current_user["id"],
            req.model,
            active_mode,
            db,
        ),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )


# ---------------------------------------------------------------------------
# Workspace diff apply router
# ---------------------------------------------------------------------------
workspace_router = APIRouter(prefix="/api/workspace", tags=["workspace"])

@workspace_router.post("/apply-diff")
def apply_diff(
    req: ApplyDiffRequest,
    current_user: dict = Depends(get_current_user),
):
    try:
        project_service.write_project_file(req.path, req.content)
        return {"status": "success", "message": f"Successfully applied changes to {req.path}."}
    except PermissionError as e:
        raise HTTPException(status_code=403, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/threads")
def list_threads(
    current_user: dict = Depends(get_current_user),
    db: sqlite3.Connection = Depends(get_db),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
):
    return chat_service.list_threads(db, current_user["id"], page, page_size)


@router.post("/threads", status_code=201)
def create_thread(
    req: CreateThreadRequest,
    current_user: dict = Depends(get_current_user),
    db: sqlite3.Connection = Depends(get_db),
):
    thread = chat_service.create_thread(db, current_user["id"], req.title)
    return {"thread": thread}


@router.get("/threads/{thread_id}")
def get_thread(
    thread_id: str,
    current_user: dict = Depends(get_current_user),
    db: sqlite3.Connection = Depends(get_db),
    msg_page: int = Query(1, ge=1),
    msg_page_size: int = Query(50, ge=1, le=200),
):
    return chat_service.get_thread_with_messages(
        db, thread_id, current_user["id"], msg_page, msg_page_size
    )


@router.patch("/threads/{thread_id}")
def rename_thread(
    thread_id: str,
    req: RenameThreadRequest,
    current_user: dict = Depends(get_current_user),
    db: sqlite3.Connection = Depends(get_db),
):
    thread = chat_service.rename_thread(db, thread_id, current_user["id"], req.title)
    return {"thread": thread}


@router.delete("/threads/{thread_id}", status_code=204)
def delete_thread(
    thread_id: str,
    current_user: dict = Depends(get_current_user),
    db: sqlite3.Connection = Depends(get_db),
):
    chat_service.delete_thread(db, thread_id, current_user["id"])
