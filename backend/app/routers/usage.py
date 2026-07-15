"""
usage.py — Endpoints for usage metrics and telemetry logs.
"""

import sqlite3
from fastapi import APIRouter, Depends
from ..database import get_db
from ..utils.auth import get_current_user
from ..services import metrics_service

router = APIRouter(prefix="/api/analytics", tags=["analytics"])


@router.get("/usage")
def get_usage_metrics(
    db: sqlite3.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    """Retrieve detailed telemetry aggregates for dashboard usage charts."""
    return metrics_service.get_usage_dashboard(db, current_user["id"])
