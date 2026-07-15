"""
models.py — Backward-compatibility re-exports.
All Pydantic schemas have been moved to app/schemas/.
This file re-exports them so any existing imports still work.
"""

from .schemas.auth import LoginRequest, RegisterRequest  # noqa: F401
from .schemas.ai import (  # noqa: F401
    MessageSchema as Message,
    ChatRequest,
    CreateThreadRequest,
    RenameThreadRequest,
    ThreadOut as ThreadSummary,
    InsightPoint,
)
from .schemas.dashboard import InsightResponse, InsightPointSchema  # noqa: F401
