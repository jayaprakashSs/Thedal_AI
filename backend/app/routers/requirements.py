"""
requirements.py (router) — Requirement intake, parsing, execution, and status endpoints.
"""

import sqlite3
from fastapi import APIRouter, Depends, HTTPException

from ..database import get_db
from ..schemas.requirement_schema import RequirementInput
from ..services.requirement_service import parse_requirements
from ..services.task_executor_service import execute_task
from ..repositories import requirement_repo
from ..utils.auth import get_current_user
from ..utils.logger import get_logger

logger = get_logger(__name__)

router = APIRouter(prefix="/api/v1/requirements", tags=["requirements"])


@router.post("/parse")
async def parse(
    body: RequirementInput,
    current_user: dict = Depends(get_current_user),
    db: sqlite3.Connection = Depends(get_db),
):
    """
    Parse raw requirement text into structured tasks and persist them.
    Returns the created FeatureRequest with its task list.
    """
    if not body.raw_text or not body.raw_text.strip():
        raise HTTPException(status_code=400, detail="raw_text must not be empty.")

    try:
        tasks = await parse_requirements(body.raw_text)
    except Exception as exc:
        logger.error("Requirement parsing failed: %s", exc)
        raise HTTPException(status_code=502, detail=f"AI parsing failed: {exc}")

    if not tasks:
        raise HTTPException(status_code=400, detail="Could not extract any tasks from the input.")

    feature_request = requirement_repo.create_feature_request(db, body.raw_text, tasks)
    logger.info(
        "FeatureRequest created",
        extra={"id": feature_request["id"], "task_count": len(tasks), "user": current_user["id"]},
    )
    return feature_request


@router.post("/execute/{task_id}")
async def execute(
    task_id: str,
    current_user: dict = Depends(get_current_user),
    db: sqlite3.Connection = Depends(get_db),
):
    """
    Execute a single UpdateTask — generates an implementation diff via AI,
    validates, retries up to 2 times, and persists the result.
    """
    task = requirement_repo.get_task(db, task_id)
    if not task:
        raise HTTPException(status_code=404, detail=f"Task {task_id} not found.")

    result = await execute_task(db, task_id)
    return result


@router.get("/{feature_request_id}")
def get_status(
    feature_request_id: str,
    current_user: dict = Depends(get_current_user),
    db: sqlite3.Connection = Depends(get_db),
):
    """Return a FeatureRequest and all its child tasks with current statuses."""
    feature_request = requirement_repo.get_feature_request(db, feature_request_id)
    if not feature_request:
        raise HTTPException(status_code=404, detail=f"Feature request {feature_request_id} not found.")
    return feature_request
