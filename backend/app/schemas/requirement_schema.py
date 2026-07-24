"""
requirement_schema.py — Pydantic models for the Update Orchestrator feature.
"""

from typing import Optional, List
from pydantic import BaseModel


class RequirementInput(BaseModel):
    raw_text: str


class TaskResponse(BaseModel):
    id: str
    featureRequestId: str
    title: str
    targetFiles: str          # JSON array string
    description: str
    taskOrder: int
    status: str               # pending | in_progress | done | failed
    diffApplied: Optional[str] = None
    errorMessage: Optional[str] = None
    retryCount: int
    createdAt: str
    updatedAt: str


class FeatureRequestResponse(BaseModel):
    id: str
    rawInput: str
    status: str
    createdAt: str
    tasks: List[TaskResponse]
