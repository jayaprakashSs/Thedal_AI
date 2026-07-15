"""
metric_repository.py — Pure data-access functions for the Metric table.
"""

import sqlite3


def get_all(db: sqlite3.Connection) -> list[dict]:
    cursor = db.cursor()
    cursor.execute(
        "SELECT category, value, timestamp FROM Metric ORDER BY timestamp ASC"
    )
    return [dict(row) for row in cursor.fetchall()]


def get_by_category(db: sqlite3.Connection, category: str) -> list[dict]:
    cursor = db.cursor()
    cursor.execute(
        "SELECT category, value, timestamp FROM Metric "
        "WHERE category = ? ORDER BY timestamp ASC",
        (category,),
    )
    return [dict(row) for row in cursor.fetchall()]
