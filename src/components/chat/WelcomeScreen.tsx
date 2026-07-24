'use client';

import React from 'react';
import { Lightbulb } from 'lucide-react';

const SUGGESTIONS = [
  'Summarize the revenue metrics for the last 30 days.',
  'Give me a SQL query to fetch all metrics grouped by category.',
  'Explain the architecture of this project and suggest the next backend improvement.',
];

interface WelcomeScreenProps {
  onSend: (text: string) => void;
}

export function WelcomeScreen({ onSend }: WelcomeScreenProps) {
  return (
    <div className="mx-auto flex h-full max-w-3xl flex-col items-center justify-center px-4 text-center">
      <div className="w-full rounded-3xl border border-border bg-card/80 px-6 py-8 shadow-[0_16px_40px_rgba(3,8,20,0.08)] md:px-10 md:py-10">
        <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-foreground text-background text-lg font-bold shadow-sm">
          Ω
        </div>
        <h2 className="text-2xl font-semibold tracking-tight text-foreground">
          What would you like to build?
        </h2>
        <p className="mt-3 text-sm text-muted-foreground leading-6">
          Ask a question, attach a file, or use <span className="font-mono text-foreground/80">@local</span> to give the AI your active project context.
        </p>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {SUGGESTIONS.map((suggestion) => (
            <button
              key={suggestion}
              onClick={() => onSend(suggestion)}
              className="rounded-xl border border-border bg-background/70 p-4 text-left text-sm text-foreground transition hover:border-foreground/25 hover:bg-background hover:shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-foreground/50"
            >
              <Lightbulb className="mb-2 h-3.5 w-3.5 text-amber-500" />
              {suggestion}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
