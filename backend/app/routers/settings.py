"""settings.py - HTTP routes for user settings."""

import sqlite3
from fastapi import APIRouter, Depends

from ..database import get_db
from ..schemas.settings import (
    AISettings,
    APIKeysUpdateRequest,
    AppearanceSettings,
    ChangePasswordRequest,
    ChatSettings,
    EditorSettings,
    ProfileSettings,
    WorkspaceSettings,
)
from ..services import settings_service
from ..utils.auth import get_current_user

router = APIRouter(prefix="/api/settings", tags=["settings"])


@router.get("")
def get_settings(
    current_user: dict = Depends(get_current_user),
    db: sqlite3.Connection = Depends(get_db),
):
    return settings_service.get_settings_bundle(db, current_user["id"]).model_dump()


@router.put("/profile")
def update_profile(
    req: ProfileSettings,
    current_user: dict = Depends(get_current_user),
    db: sqlite3.Connection = Depends(get_db),
):
    return settings_service.update_profile(db, current_user["id"], req).model_dump()


@router.put("/ai")
def update_ai(
    req: AISettings,
    current_user: dict = Depends(get_current_user),
    db: sqlite3.Connection = Depends(get_db),
):
    return settings_service.update_ai(db, current_user["id"], req).model_dump()


@router.put("/chat")
def update_chat(
    req: ChatSettings,
    current_user: dict = Depends(get_current_user),
    db: sqlite3.Connection = Depends(get_db),
):
    return settings_service.update_chat(db, current_user["id"], req).model_dump()


@router.put("/appearance")
def update_appearance(
    req: AppearanceSettings,
    current_user: dict = Depends(get_current_user),
    db: sqlite3.Connection = Depends(get_db),
):
    return settings_service.update_appearance(db, current_user["id"], req).model_dump()


@router.put("/editor")
def update_editor(
    req: EditorSettings,
    current_user: dict = Depends(get_current_user),
    db: sqlite3.Connection = Depends(get_db),
):
    return settings_service.update_editor(db, current_user["id"], req).model_dump()


@router.put("/workspace")
def update_workspace(
    req: WorkspaceSettings,
    current_user: dict = Depends(get_current_user),
    db: sqlite3.Connection = Depends(get_db),
):
    return settings_service.update_workspace(db, current_user["id"], req).model_dump()


@router.put("/api-keys")
def update_api_keys(
    req: APIKeysUpdateRequest,
    current_user: dict = Depends(get_current_user),
    db: sqlite3.Connection = Depends(get_db),
):
    return settings_service.update_api_keys(db, current_user["id"], req).model_dump()


@router.post("/change-password")
def change_password(
    req: ChangePasswordRequest,
    current_user: dict = Depends(get_current_user),
    db: sqlite3.Connection = Depends(get_db),
):
    settings_service.change_password(db, current_user["id"], req)
    return {"message": "Password updated successfully."}
