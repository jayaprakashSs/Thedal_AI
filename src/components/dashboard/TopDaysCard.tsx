'use client';

import React from 'react';
export interface InsightPoint {
  label: string;
  value: number;
}

interface TopDaysCardProps {
  topRevenueDays?: InsightPoint[];
  topSignupDays?: InsightPoint[];
}

const fmt = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

export function TopDaysCard({ topRevenueDays = [], topSignupDays = [] }: TopDaysCardProps) {
  return (
    <div className="rounded-[28px] border border-border/80 bg-card/80 p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
        Top days
      </p>
      <div className="mt-4 space-y-3">
        {topRevenueDays.slice(0, 2).map((item) => (
          <div
            key={`rev-${item.label}`}
            className="flex items-center justify-between rounded-2xl bg-background/70 px-4 py-3"
          >
            <span className="text-sm text-foreground">Revenue on {item.label}</span>
            <span className="text-sm font-semibold text-foreground">
              {fmt.format(item.value)}
            </span>
          </div>
        ))}
        {topSignupDays.slice(0, 2).map((item) => (
          <div
            key={`sign-${item.label}`}
            className="flex items-center justify-between rounded-2xl bg-background/70 px-4 py-3"
          >
            <span className="text-sm text-foreground">Signups on {item.label}</span>
            <span className="text-sm font-semibold text-foreground">
              {new Intl.NumberFormat('en-US').format(item.value)}
            </span>
          </div>
        ))}
        {topRevenueDays.length === 0 && topSignupDays.length === 0 && (
          <p className="text-xs text-muted-foreground">No data available yet.</p>
        )}
      </div>
    </div>
  );
}
