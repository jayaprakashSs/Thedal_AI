"""ai.py — Pydantic schemas for AI/chat endpoints."""

from typing import List, Optional
from pydantic import BaseModel


class MessageSchema(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    messages: List[MessageSchema]
    thread_id: Optional[str] = None
    stream: bool = True  # Default to streaming
    mode: Optional[str] = "general"
    model: Optional[str] = None
    file_context: Optional[str] = ""
    active_files: List[str] = []



class CreateThreadRequest(BaseModel):
    title: str


class ApplyDiffRequest(BaseModel):
    path: str
    content: str


class RollbackCheckpointRequest(BaseModel):
    checkpoint_id: str


class ComposerRequest(BaseModel):
    task: str
    paths: List[str]
    model: Optional[str] = None


class RenameThreadRequest(BaseModel):
    title: str


class ThreadOut(BaseModel):
    id: str
    title: str
    created_at: str
    updated_at: str


class MessageOut(BaseModel):
    id: str
    role: str
    content: str
    created_at: str


class InsightPoint(BaseModel):
    label: str
    value: float
