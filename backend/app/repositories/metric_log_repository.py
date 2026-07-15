"""
metric_log_repository.py — Pure data-access functions for UsageLog telemetry table.
"""

import sqlite3
from typing import Optional


def list_logs(db: sqlite3.Connection, user_id: str, limit: int = 100) -> list[dict]:
    cursor = db.cursor()
    cursor.execute(
        "SELECT id, userId, model, promptTokens, completionTokens, latencyMs, status, errorMessage, createdAt "
        "FROM UsageLog WHERE userId = ? ORDER BY createdAt DESC LIMIT ?",
        (user_id, limit),
    )
    return [dict(row) for row in cursor.fetchall()]


def get_aggregates(db: sqlite3.Connection, user_id: str) -> dict:
    """Compute usage statistics for dashboard telemetry."""
    cursor = db.cursor()
    
    # Basic metrics
    cursor.execute(
        "SELECT COUNT(*), SUM(promptTokens + completionTokens), AVG(latencyMs), "
        "SUM(CASE WHEN status = 'success' THEN 1 ELSE 0 END) "
        "FROM UsageLog WHERE userId = ?",
        (user_id,),
    )
    total_requests, total_tokens, avg_latency, successful_requests = cursor.fetchone()
    
    total_requests = total_requests or 0
    total_tokens = total_tokens or 0
    avg_latency = round(avg_latency) if avg_latency else 0
    successful_requests = successful_requests or 0
    success_rate = round((successful_requests / total_requests) * 100, 1) if total_requests > 0 else 100.0
    
    # Model breakdown
    cursor.execute(
        "SELECT model, COUNT(*) FROM UsageLog WHERE userId = ? GROUP BY model",
        (user_id,),
    )
    model_breakdown = {row[0]: row[1] for row in cursor.fetchall()}
    
    # Errors breakdown
    cursor.execute(
        "SELECT errorMessage, COUNT(*) FROM UsageLog WHERE userId = ? AND status = 'error' "
        "GROUP BY errorMessage",
        (user_id,),
    )
    errors = [{"message": row[0], "count": row[1]} for row in cursor.fetchall()]
    
    # Hourly usage logs for the last 7 days
    cursor.execute(
        "SELECT strftime('%Y-%m-%d', createdAt) as day, COUNT(*), SUM(promptTokens + completionTokens) "
        "FROM UsageLog WHERE userId = ? GROUP BY day ORDER BY day ASC LIMIT 7",
        (user_id,),
    )
    daily_history = [
        {"date": row[0], "requests": row[1], "tokens": row[2] or 0}
        for row in cursor.fetchall()
    ]
    
    return {
        "totalRequests": total_requests,
        "totalTokens": total_tokens,
        "averageLatencyMs": avg_latency,
        "successRate": success_rate,
        "modelBreakdown": model_breakdown,
        "errors": errors,
        "dailyHistory": daily_history,
    }


def create_log(
    db: sqlite3.Connection,
    log_id: str,
    user_id: str,
    model: str,
    prompt_tokens: int,
    completion_tokens: int,
    latency_ms: int,
    status: str,
    error_message: Optional[str] = None,
) -> None:
    cursor = db.cursor()
    cursor.execute(
        "INSERT INTO UsageLog (id, userId, model, promptTokens, completionTokens, latencyMs, status, errorMessage) "
        "VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        (log_id, user_id, model, prompt_tokens, completion_tokens, latency_ms, status, error_message),
    )
    db.commit()
