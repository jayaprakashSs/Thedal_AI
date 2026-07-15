"""settings_service.py - business logic for settings management."""

import datetime
import sqlite3
from zoneinfo import ZoneInfo

from ..config import OPENROUTER_API_KEY
from ..repositories import settings_repository, user_repository
from ..schemas.settings import (
    AISettings,
    APIKeysUpdateRequest,
    AppearanceSettings,
    ChatSettings,
    ChangePasswordRequest,
    EditorSettings,
    IntegrationSettings,
    ProfileSettings,
    SettingsBundle,
    UsageSettings,
    WorkspaceSettings,
    SecuritySettings,
    APISettings,
)
from ..services import auth_service
from ..utils.errors import ConflictError, UnauthorizedError, ValidationError


def _mask_secret(value: str | None) -> str | None:
    if not value:
        return None
    if len(value) <= 6:
        return "*" * len(value)
    return f"{value[:3]}{'*' * max(4, len(value) - 5)}{value[-2:]}"


def _validate_timezone(timezone: str) -> None:
    try:
        ZoneInfo(timezone)
    except Exception as exc:
        raise ValidationError(f"Invalid timezone: {timezone}") from exc


def _row_to_bundle(user: dict, settings: dict, secrets: dict, usage: dict) -> SettingsBundle:
    return SettingsBundle(
        profile=ProfileSettings(
            name=user.get("name") or "Anonymous User",
            email=user["email"],
            timezone=settings["timezone"],
            language=settings["language"],
        ),
        ai=AISettings(
            provider=settings["provider"],
            model=settings["defaultModel"],
            temperature=settings["temperature"],
            maxTokens=settings["maxTokens"],
            streamResponses=bool(settings["streamResponses"]),
            responseStyle=settings["responseStyle"],
        ),
        chat=ChatSettings(
            saveHistory=bool(settings["saveHistory"]),
            enterToSend=bool(settings["enterToSend"]),
            showTimestamps=bool(settings["showTimestamps"]),
            collapseCodeBlocks=bool(settings["collapseCodeBlocks"]),
        ),
        appearance=AppearanceSettings(
            theme=settings["theme"],
            accentColor=settings["accentColor"],
            compactMode=bool(settings["compactMode"]),
        ),
        editor=EditorSettings(
            tabSize=settings["tabSize"],
            softWrap=bool(settings["softWrap"]),
            lineNumbers=bool(settings["lineNumbers"]),
            minimap=bool(settings["minimap"]),
        ),
        workspace=WorkspaceSettings(
            defaultMode=settings["defaultMode"],
            enableAnalytics=bool(settings["enableAnalytics"]),
            enableProjectAnalysis=bool(settings["enableProjectAnalysis"]),
            enableCodeGeneration=bool(settings["enableCodeGeneration"]),
            fileUploadLimitMb=settings["fileUploadLimitMb"],
            autoProjectContext=bool(settings["autoProjectContext"]),
            includeSecurityReview=bool(settings["includeSecurityReview"]),
            includeOptimizationSuggestions=bool(settings["includeOptimizationSuggestions"]),
            askBeforeDestructive=bool(settings["askBeforeDestructive"]),
        ),
        api=APISettings(
            openrouterConfigured=bool(secrets.get("openrouterApiKey") or OPENROUTER_API_KEY),
            openrouterMasked=_mask_secret(secrets.get("openrouterApiKey")),
            githubConfigured=bool(secrets.get("githubToken")),
            githubMasked=_mask_secret(secrets.get("githubToken")),
            webhookConfigured=bool(secrets.get("webhookUrl")),
            webhookMasked=_mask_secret(secrets.get("webhookUrl")),
        ),
        integrations=IntegrationSettings(
            githubConnected=bool(secrets.get("githubToken")),
            figmaConnected=False,
            notionConnected=False,
            slackConnected=False,
            driveConnected=False,
        ),
        security=SecuritySettings(
            sessionTimeoutMinutes=10080,
            passwordLastChangedLabel="Password managed locally",
            twoFactorEnabled=False,
        ),
        usage=UsageSettings(**usage),
    )


def get_settings_bundle(db: sqlite3.Connection, user_id: str) -> SettingsBundle:
    user = user_repository.get_by_id(db, user_id)
    settings = settings_repository.get_settings_row(db, user_id)
    secrets = settings_repository.get_secrets_row(db, user_id)
    usage = settings_repository.get_usage_summary(db, user_id)
    return _row_to_bundle(user, settings, secrets, usage)


def update_profile(db: sqlite3.Connection, user_id: str, payload: ProfileSettings) -> SettingsBundle:
    _validate_timezone(payload.timezone)
    existing = user_repository.get_by_email(db, payload.email)
    if existing and existing["id"] != user_id:
        raise ConflictError("Another account already uses that email address.")
    now = datetime.datetime.utcnow().isoformat() + "Z"
    user_repository.update_profile(db, user_id, payload.name, payload.email, now)
    settings_repository.update_fields(
        db,
        user_id,
        {"timezone": payload.timezone, "language": payload.language},
    )
    return get_settings_bundle(db, user_id)


def update_ai(db: sqlite3.Connection, user_id: str, payload: AISettings) -> SettingsBundle:
    settings_repository.update_fields(
        db,
        user_id,
        {
            "provider": payload.provider,
            "defaultModel": payload.model,
            "temperature": payload.temperature,
            "maxTokens": payload.maxTokens,
            "streamResponses": int(payload.streamResponses),
            "responseStyle": payload.responseStyle,
        },
    )
    return get_settings_bundle(db, user_id)


def update_chat(db: sqlite3.Connection, user_id: str, payload: ChatSettings) -> SettingsBundle:
    settings_repository.update_fields(
        db,
        user_id,
        {
            "saveHistory": int(payload.saveHistory),
            "enterToSend": int(payload.enterToSend),
            "showTimestamps": int(payload.showTimestamps),
            "collapseCodeBlocks": int(payload.collapseCodeBlocks),
        },
    )
    return get_settings_bundle(db, user_id)


def update_appearance(db: sqlite3.Connection, user_id: str, payload: AppearanceSettings) -> SettingsBundle:
    settings_repository.update_fields(
        db,
        user_id,
        {
            "theme": payload.theme,
            "accentColor": payload.accentColor,
            "compactMode": int(payload.compactMode),
        },
    )
    return get_settings_bundle(db, user_id)


def update_editor(db: sqlite3.Connection, user_id: str, payload: EditorSettings) -> SettingsBundle:
    settings_repository.update_fields(
        db,
        user_id,
        {
            "tabSize": payload.tabSize,
            "softWrap": int(payload.softWrap),
            "lineNumbers": int(payload.lineNumbers),
            "minimap": int(payload.minimap),
        },
    )
    return get_settings_bundle(db, user_id)


def update_workspace(db: sqlite3.Connection, user_id: str, payload: WorkspaceSettings) -> SettingsBundle:
    settings_repository.update_fields(
        db,
        user_id,
        {
            "defaultMode": payload.defaultMode,
            "enableAnalytics": int(payload.enableAnalytics),
            "enableProjectAnalysis": int(payload.enableProjectAnalysis),
            "enableCodeGeneration": int(payload.enableCodeGeneration),
            "fileUploadLimitMb": payload.fileUploadLimitMb,
            "autoProjectContext": int(payload.autoProjectContext),
            "includeSecurityReview": int(payload.includeSecurityReview),
            "includeOptimizationSuggestions": int(payload.includeOptimizationSuggestions),
            "askBeforeDestructive": int(payload.askBeforeDestructive),
        },
    )
    return get_settings_bundle(db, user_id)


def update_api_keys(db: sqlite3.Connection, user_id: str, payload: APIKeysUpdateRequest) -> SettingsBundle:
    current = settings_repository.get_secrets_row(db, user_id)
    settings_repository.update_secrets(
        db,
        user_id,
        payload.openrouterApiKey if payload.openrouterApiKey is not None else current.get("openrouterApiKey"),
        payload.githubToken if payload.githubToken is not None else current.get("githubToken"),
        str(payload.webhookUrl) if payload.webhookUrl is not None else current.get("webhookUrl"),
    )
    return get_settings_bundle(db, user_id)


def change_password(db: sqlite3.Connection, user_id: str, payload: ChangePasswordRequest) -> None:
    user = user_repository.get_by_id(db, user_id)
    if not user:
        raise UnauthorizedError("User not found.")
    full_user = user_repository.get_by_email(db, user["email"])
    if not full_user or not auth_service.verify_password(payload.currentPassword, full_user["passwordHash"]):
        raise UnauthorizedError("Current password is incorrect.")
    if payload.currentPassword == payload.newPassword:
        raise ValidationError("New password must be different from current password.")

    user_repository.update_password(
        db,
        user_id,
        auth_service.hash_password(payload.newPassword),
        datetime.datetime.utcnow().isoformat() + "Z",
    )


def get_user_openrouter_key(db: sqlite3.Connection, user_id: str) -> str | None:
    secrets = settings_repository.get_secrets_row(db, user_id)
    return secrets.get("openrouterApiKey") or None


def get_user_default_model(db: sqlite3.Connection, user_id: str) -> str | None:
    settings = settings_repository.get_settings_row(db, user_id)
    return settings.get("defaultModel")
