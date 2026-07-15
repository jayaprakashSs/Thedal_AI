"""
metrics_service.py — Telemetry tracking logger and usage analytics aggregation.
All operations delegate to metric_log_repository.
"""

import sqlite3
import uuid
import time
from typing import Optional
from ..repositories import metric_log_repository


def log_ai_request(
    db: sqlite3.Connection,
    user_id: str,
    model: str,
    prompt_content: str,
    completion_content: str,
    latency_ms: int,
    status: str = "success",
    error_message: Optional[str] = None,
) -> None:
    """
    Log usage parameters and estimated token count.
    Tokens are estimated roughly (4 characters = 1 token) for dev simplicity.
    """
    prompt_tokens = len(prompt_content) // 4
    completion_tokens = len(completion_content) // 4
    
    log_id = str(uuid.uuid4())
    metric_log_repository.create_log(
        db,
        log_id,
        user_id,
        model,
        prompt_tokens,
        completion_tokens,
        latency_ms,
        status,
        error_message,
    )


def get_usage_dashboard(db: sqlite3.Connection, user_id: str) -> dict:
    """Retrieve summarized telemetry metrics for UI charts."""
    return metric_log_repository.get_aggregates(db, user_id)
