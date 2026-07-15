"""
prompts.py — Endpoints for prompt templates and saved snippets.
"""

import sqlite3
import uuid
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel

from ..database import get_db
from ..utils.auth import get_current_user
from ..repositories import prompt_repository, snippet_repository

router = APIRouter(prefix="/api/workspace", tags=["workspace"])

# ---------------------------------------------------------------------------
# Schemas
# ---------------------------------------------------------------------------

class PromptTemplateCreate(BaseModel):
    name: str
    description: str
    content: str
    mode: str


class SavedSnippetCreate(BaseModel):
    title: str
    code: str
    language: str
    threadId: Optional[str] = None


# ---------------------------------------------------------------------------
# Prompt Templates CRUD
# ---------------------------------------------------------------------------

@router.get("/prompts")
def list_prompts(
    mode: Optional[str] = Query(None, description="Filter templates by mode"),
    db: sqlite3.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    return {"templates": prompt_repository.list_templates(db, mode)}


@router.post("/prompts", status_code=status.HTTP_201_CREATED)
def create_prompt(
    req: PromptTemplateCreate,
    db: sqlite3.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    if req.mode not in ["code", "debug", "explain", "refactor", "sql", "architecture"]:
        raise HTTPException(status_code=400, detail="Invalid template mode")
    template_id = str(uuid.uuid4())
    template = prompt_repository.create_template(
        db, template_id, req.name, req.description, req.content, req.mode
    )
    return {"template": template}


@router.delete("/prompts/{prompt_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_prompt(
    prompt_id: str,
    db: sqlite3.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    deleted = prompt_repository.delete_template(db, prompt_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Template not found")


# ---------------------------------------------------------------------------
# Saved Snippets CRUD
# ---------------------------------------------------------------------------

@router.get("/snippets")
def list_snippets(
    thread_id: Optional[str] = Query(None, description="Filter snippets by conversation thread"),
    db: sqlite3.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    return {"snippets": snippet_repository.list_snippets(db, thread_id)}


@router.post("/snippets", status_code=status.HTTP_201_CREATED)
def save_snippet(
    req: SavedSnippetCreate,
    db: sqlite3.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    snippet_id = str(uuid.uuid4())
    snippet = snippet_repository.create_snippet(
        db, snippet_id, req.title, req.code, req.language, req.threadId
    )
    return {"snippet": snippet}


@router.delete("/snippets/{snippet_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_snippet(
    snippet_id: str,
    db: sqlite3.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    deleted = snippet_repository.delete_snippet(db, snippet_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Snippet not found")
