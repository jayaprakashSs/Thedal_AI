/** dashboard.ts — Shared dashboard/metrics types used across frontend. */

export interface ChartDataPoint {
  date: string;
  revenue: number;
  signups: number;
}

export interface MetricsSummary {
  totalRevenue: number;
  totalSignups: number;
  averageRevenue: number;
  averageSignups: number;
}

export interface MetricsResponse {
  chartData: ChartDataPoint[];
  summary: MetricsSummary;
}

export interface InsightPoint {
  label: string;
  value: number;
}

export interface InsightsResponse {
  summary: string;
  strongestCategory: string;
  strongestValue: number;
  weakestCategory: string;
  weakestValue: number;
  dailyAverageRevenue: number;
  dailyAverageSignups: number;
  topRevenueDays: InsightPoint[];
  topSignupDays: InsightPoint[];
}
