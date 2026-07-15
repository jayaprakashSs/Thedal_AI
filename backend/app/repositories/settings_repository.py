"""settings_repository.py - data access helpers for user settings."""

import datetime
import sqlite3
import uuid
from typing import Optional


DEFAULT_SETTINGS = {
    "theme": "dark",
    "accentColor": "amber",
    "compactMode": 0,
    "provider": "openrouter",
    "defaultModel": "meta-llama/llama-3.1-8b-instruct",
    "temperature": 0.2,
    "maxTokens": 4096,
    "streamResponses": 1,
    "responseStyle": "concise",
    "saveHistory": 1,
    "enterToSend": 1,
    "showTimestamps": 1,
    "collapseCodeBlocks": 0,
    "tabSize": 2,
    "softWrap": 1,
    "lineNumbers": 1,
    "minimap": 0,
    "defaultMode": "general",
    "enableAnalytics": 1,
    "enableProjectAnalysis": 1,
    "enableCodeGeneration": 1,
    "fileUploadLimitMb": 10,
    "autoProjectContext": 1,
    "includeSecurityReview": 1,
    "includeOptimizationSuggestions": 1,
    "askBeforeDestructive": 1,
    "timezone": "UTC",
    "language": "en",
}


def _now() -> str:
    return datetime.datetime.utcnow().isoformat() + "Z"


def ensure_settings(db: sqlite3.Connection, user_id: str) -> None:
    cursor = db.cursor()
    cursor.execute("SELECT id FROM UserSettings WHERE userId = ?", (user_id,))
    if not cursor.fetchone():
        cursor.execute(
            """
            INSERT INTO UserSettings (
                id, userId, theme, accentColor, compactMode, provider, defaultModel,
                temperature, maxTokens, streamResponses, responseStyle, saveHistory,
                enterToSend, showTimestamps, collapseCodeBlocks, tabSize, softWrap,
                lineNumbers, minimap, defaultMode, enableAnalytics, enableProjectAnalysis,
                enableCodeGeneration, fileUploadLimitMb, autoProjectContext,
                includeSecurityReview, includeOptimizationSuggestions,
                askBeforeDestructive, timezone, language, updatedAt
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                str(uuid.uuid4()),
                user_id,
                DEFAULT_SETTINGS["theme"],
                DEFAULT_SETTINGS["accentColor"],
                DEFAULT_SETTINGS["compactMode"],
                DEFAULT_SETTINGS["provider"],
                DEFAULT_SETTINGS["defaultModel"],
                DEFAULT_SETTINGS["temperature"],
                DEFAULT_SETTINGS["maxTokens"],
                DEFAULT_SETTINGS["streamResponses"],
                DEFAULT_SETTINGS["responseStyle"],
                DEFAULT_SETTINGS["saveHistory"],
                DEFAULT_SETTINGS["enterToSend"],
                DEFAULT_SETTINGS["showTimestamps"],
                DEFAULT_SETTINGS["collapseCodeBlocks"],
                DEFAULT_SETTINGS["tabSize"],
                DEFAULT_SETTINGS["softWrap"],
                DEFAULT_SETTINGS["lineNumbers"],
                DEFAULT_SETTINGS["minimap"],
                DEFAULT_SETTINGS["defaultMode"],
                DEFAULT_SETTINGS["enableAnalytics"],
                DEFAULT_SETTINGS["enableProjectAnalysis"],
                DEFAULT_SETTINGS["enableCodeGeneration"],
                DEFAULT_SETTINGS["fileUploadLimitMb"],
                DEFAULT_SETTINGS["autoProjectContext"],
                DEFAULT_SETTINGS["includeSecurityReview"],
                DEFAULT_SETTINGS["includeOptimizationSuggestions"],
                DEFAULT_SETTINGS["askBeforeDestructive"],
                DEFAULT_SETTINGS["timezone"],
                DEFAULT_SETTINGS["language"],
                _now(),
            ),
        )

    cursor.execute("SELECT id FROM UserSecrets WHERE userId = ?", (user_id,))
    if not cursor.fetchone():
        cursor.execute(
            "INSERT INTO UserSecrets (id, userId, updatedAt) VALUES (?, ?, ?)",
            (str(uuid.uuid4()), user_id, _now()),
        )

    db.commit()


def get_settings_row(db: sqlite3.Connection, user_id: str) -> dict:
    ensure_settings(db, user_id)
    cursor = db.cursor()
    cursor.execute("SELECT * FROM UserSettings WHERE userId = ?", (user_id,))
    row = cursor.fetchone()
    return dict(row) if row else {}


def get_secrets_row(db: sqlite3.Connection, user_id: str) -> dict:
    ensure_settings(db, user_id)
    cursor = db.cursor()
    cursor.execute("SELECT * FROM UserSecrets WHERE userId = ?", (user_id,))
    row = cursor.fetchone()
    return dict(row) if row else {}


def update_fields(db: sqlite3.Connection, user_id: str, fields: dict) -> dict:
    ensure_settings(db, user_id)
    payload = {**fields, "updatedAt": _now()}
    assignments = ", ".join(f"{key} = ?" for key in payload.keys())
    values = list(payload.values()) + [user_id]
    cursor = db.cursor()
    cursor.execute(f"UPDATE UserSettings SET {assignments} WHERE userId = ?", values)
    db.commit()
    return get_settings_row(db, user_id)


def update_secrets(
    db: sqlite3.Connection,
    user_id: str,
    openrouter_api_key: Optional[str],
    github_token: Optional[str],
    webhook_url: Optional[str],
) -> dict:
    ensure_settings(db, user_id)
    cursor = db.cursor()
    cursor.execute(
        """
        UPDATE UserSecrets
        SET openrouterApiKey = ?, githubToken = ?, webhookUrl = ?, updatedAt = ?
        WHERE userId = ?
        """,
        (openrouter_api_key, github_token, webhook_url, _now(), user_id),
    )
    db.commit()
    return get_secrets_row(db, user_id)


def get_usage_summary(db: sqlite3.Connection, user_id: str) -> dict:
    cursor = db.cursor()
    cursor.execute(
        """
        SELECT
            COUNT(*) AS totalRequests,
            COALESCE(SUM(promptTokens + completionTokens), 0) AS totalTokens,
            COALESCE(AVG(latencyMs), 0) AS averageLatencyMs,
            COALESCE(
                ROUND(
                    SUM(CASE WHEN status = 'success' THEN 1 ELSE 0 END) * 100.0 / NULLIF(COUNT(*), 0),
                    2
                ),
                100
            ) AS successRate
        FROM UsageLog
        WHERE userId = ?
        """,
        (user_id,),
    )
    summary = dict(cursor.fetchone() or {})
    cursor.execute(
        """
        SELECT model, COUNT(*) AS count
        FROM UsageLog
        WHERE userId = ?
        GROUP BY model
        ORDER BY count DESC
        LIMIT 1
        """,
        (user_id,),
    )
    top = cursor.fetchone()
    summary["topModel"] = top["model"] if top else None
    summary["averageLatencyMs"] = int(round(summary.get("averageLatencyMs", 0) or 0))
    return summary
