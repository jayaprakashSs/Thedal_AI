'use client';

import React from 'react';
import { Sparkles } from 'lucide-react';

export function DashboardHero() {
  return (
    <div className="rounded-[32px] border border-border/80 bg-card/80 p-6 shadow-xl shadow-black/5">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
        <Sparkles className="h-4 w-4" />
        Workspace brief
      </div>
      <h1 className="mt-4 max-w-xl text-3xl font-semibold tracking-tight text-foreground">
        Your AI console now blends metrics visibility with persistent implementation threads.
      </h1>
      <p className="mt-4 max-w-2xl text-sm leading-7 text-muted-foreground">
        Use the left side to spot trends quickly, then hand those findings to the copilot on the right
        for SQL, code changes, or product recommendations without losing conversation history.
      </p>
    </div>
  );
}
