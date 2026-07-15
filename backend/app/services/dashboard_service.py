"""
dashboard_service.py — Business logic for metrics and insights.
Delegates all DB access to metric_repository.
"""

import datetime
import sqlite3

from ..repositories import metric_repository
from ..utils.logger import get_logger

logger = get_logger(__name__)


def _parse_date(raw_ts) -> str:
    if isinstance(raw_ts, (int, float)):
        ts = raw_ts / 1000.0 if raw_ts > 1e11 else raw_ts
        dt = datetime.datetime.fromtimestamp(ts, datetime.timezone.utc)
        return dt.strftime("%Y-%m-%d")
    return str(raw_ts).split("T")[0]


def get_metrics(db: sqlite3.Connection) -> dict:
    """Aggregate raw metric rows into chart-ready data with a summary."""
    raw_metrics = metric_repository.get_all(db)

    grouped: dict[str, dict] = {}
    for row in raw_metrics:
        date_str = _parse_date(row["timestamp"])
        if date_str not in grouped:
            grouped[date_str] = {"date": date_str, "revenue": 0, "signups": 0}
        if row["category"] == "revenue":
            grouped[date_str]["revenue"] = row["value"]
        elif row["category"] == "signups":
            grouped[date_str]["signups"] = row["value"]

    chart_data = sorted(grouped.values(), key=lambda x: x["date"])
    total_revenue = sum(d["revenue"] for d in chart_data)
    total_signups = sum(d["signups"] for d in chart_data)
    count = max(len(chart_data), 1)

    return {
        "chartData": chart_data,
        "summary": {
            "totalRevenue": total_revenue,
            "totalSignups": total_signups,
            "averageRevenue": round(total_revenue / count),
            "averageSignups": round(total_signups / count),
        },
    }


def get_insights(db: sqlite3.Connection) -> dict:
    """Compute AI-ready insight data from aggregated metrics."""
    metrics = get_metrics(db)
    chart_data = metrics["chartData"]

    if not chart_data:
        return {
            "summary": "No metrics are available yet. Seed or ingest data to unlock analytics insights.",
            "strongestCategory": "revenue",
            "strongestValue": 0,
            "weakestCategory": "signups",
            "weakestValue": 0,
            "dailyAverageRevenue": 0,
            "dailyAverageSignups": 0,
            "topRevenueDays": [],
            "topSignupDays": [],
        }

    total_revenue = metrics["summary"]["totalRevenue"]
    total_signups = metrics["summary"]["totalSignups"]
    days = max(len(chart_data), 1)
    avg_revenue = round(total_revenue / days, 2)
    avg_signups = round(total_signups / days, 2)

    revenue_peak = max(chart_data, key=lambda item: item["revenue"])
    signup_peak = max(chart_data, key=lambda item: item["signups"])
    strongest = "revenue" if revenue_peak["revenue"] >= signup_peak["signups"] else "signups"
    weakest = "signups" if strongest == "revenue" else "revenue"

    top_revenue_days = sorted(chart_data, key=lambda x: x["revenue"], reverse=True)[:3]
    top_signup_days = sorted(chart_data, key=lambda x: x["signups"], reverse=True)[:3]

    return {
        "summary": (
            f"Revenue averaged {avg_revenue} per day across {days} days, "
            f"while signups averaged {avg_signups}. "
            f"Peak revenue landed on {revenue_peak['date']} and peak signup "
            f"activity landed on {signup_peak['date']}."
        ),
        "strongestCategory": strongest,
        "strongestValue": revenue_peak["revenue"] if strongest == "revenue" else signup_peak["signups"],
        "weakestCategory": weakest,
        "weakestValue": signup_peak["signups"] if weakest == "signups" else revenue_peak["revenue"],
        "dailyAverageRevenue": avg_revenue,
        "dailyAverageSignups": avg_signups,
        "topRevenueDays": [{"label": d["date"], "value": d["revenue"]} for d in top_revenue_days],
        "topSignupDays": [{"label": d["date"], "value": d["signups"]} for d in top_signup_days],
    }
