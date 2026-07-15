'use client';

import React from 'react';
import { TrendingUp } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string;
  hint: string;
  icon?: React.ReactNode;
}

export function StatCard({ label, value, hint, icon }: StatCardProps) {
  return (
    <div className="rounded-[28px] border border-border/80 bg-card/80 p-5 shadow-lg shadow-black/5">
      <div className="mb-4 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
          {label}
        </span>
        <div className="rounded-2xl border border-border bg-background/70 p-2 text-muted-foreground">
          {icon ?? <TrendingUp className="h-4 w-4" />}
        </div>
      </div>
      <p className="text-3xl font-semibold text-foreground">{value}</p>
      <p className="mt-2 text-sm text-muted-foreground">{hint}</p>
    </div>
  );
}
