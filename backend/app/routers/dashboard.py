"""
dashboard.py (router) — Thin HTTP layer for dashboard endpoints.
All business logic lives in dashboard_service.
"""

import sqlite3
from fastapi import APIRouter, Depends
from ..database import get_db
from ..services import dashboard_service
from ..utils.auth import get_current_user
from ..schemas.dashboard import InsightResponse

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("/metrics")
def get_metrics(
    current_user: dict = Depends(get_current_user),
    db: sqlite3.Connection = Depends(get_db),
):
    return dashboard_service.get_metrics(db)


@router.get("/insights", response_model=InsightResponse)
def get_insights(
    current_user: dict = Depends(get_current_user),
    db: sqlite3.Connection = Depends(get_db),
):
    return dashboard_service.get_insights(db)
