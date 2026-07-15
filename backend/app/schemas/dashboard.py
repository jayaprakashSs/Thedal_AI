"""dashboard.py — Pydantic schemas for dashboard endpoints."""

from typing import List
from pydantic import BaseModel


class InsightPointSchema(BaseModel):
    label: str
    value: float


class InsightResponse(BaseModel):
    summary: str
    strongestCategory: str
    strongestValue: float
    weakestCategory: str
    weakestValue: float
    dailyAverageRevenue: float
    dailyAverageSignups: float
    topRevenueDays: List[InsightPointSchema]
    topSignupDays: List[InsightPointSchema]
