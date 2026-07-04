import sqlite3
import datetime
from fastapi import APIRouter, Depends
from ..database import get_db
from ..utils.auth import get_current_user

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])

@router.get("/metrics")
def get_metrics(current_user: dict = Depends(get_current_user), db: sqlite3.Connection = Depends(get_db)):
    cursor = db.cursor()
    cursor.execute("SELECT category, value, timestamp FROM Metric ORDER BY timestamp ASC")
    raw_metrics = cursor.fetchall()
    
    grouped_data_map = {}
    
    for row in raw_metrics:
        raw_ts = row["timestamp"]
        if isinstance(raw_ts, (int, float)):
            # Handle millisecond vs second timestamps
            if raw_ts > 1e11:
                dt = datetime.datetime.fromtimestamp(raw_ts / 1000.0, datetime.timezone.utc)
            else:
                dt = datetime.datetime.fromtimestamp(raw_ts, datetime.timezone.utc)
            date_str = dt.strftime("%Y-%m-%d")
        elif isinstance(raw_ts, str):
            date_str = raw_ts.split("T")[0]
        else:
            date_str = str(raw_ts).split("T")[0]
        
        if date_str not in grouped_data_map:
            grouped_data_map[date_str] = {
                "date": date_str,
                "revenue": 0,
                "signups": 0
            }
            
        if row["category"] == "revenue":
            grouped_data_map[date_str]["revenue"] = row["value"]
        elif row["category"] == "signups":
            grouped_data_map[date_str]["signups"] = row["value"]
            
    chart_data = sorted(grouped_data_map.values(), key=lambda x: x["date"])
    
    total_revenue = sum(d["revenue"] for d in chart_data)
    total_signups = sum(d["signups"] for d in chart_data)
    avg_revenue = round(total_revenue / len(chart_data)) if chart_data else 0
    avg_signups = round(total_signups / len(chart_data)) if chart_data else 0
    
    return {
        "chartData": chart_data,
        "summary": {
            "totalRevenue": total_revenue,
            "totalSignups": total_signups,
            "averageRevenue": avg_revenue,
            "averageSignups": avg_signups
        }
    }
