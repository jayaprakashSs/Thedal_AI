'use client';

import React from 'react';

interface InsightsCardProps {
  summary?: string;
}

export function InsightsCard({ summary }: InsightsCardProps) {
  return (
    <div className="rounded-[28px] border border-border/80 bg-card/80 p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
        AI insight
      </p>
      <p className="mt-4 text-sm leading-7 text-foreground">
        {summary || 'Insights will appear once metrics load.'}
      </p>
    </div>
  );
}
