'use client';

import React from 'react';
import { Bot, Sparkles } from 'lucide-react';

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
    <div className="mx-auto flex h-full max-w-3xl flex-col items-center justify-center text-center px-4">
      <div className="rounded-[32px] border border-border bg-card px-8 py-10 shadow-xl w-full">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-foreground text-background">
          <Bot className="h-7 w-7" />
        </div>
        <h2 className="text-2xl font-semibold text-foreground">
          Ask for product, code, or analytics help
        </h2>
        <p className="mt-3 text-sm text-muted-foreground leading-6">
          This workspace keeps your threads, so you can continue multi-step
          implementation work instead of starting from zero each time.
        </p>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {SUGGESTIONS.map((suggestion) => (
            <button
              key={suggestion}
              onClick={() => onSend(suggestion)}
              className="rounded-2xl border border-border bg-background p-4 text-left text-sm text-foreground transition hover:-translate-y-0.5 hover:border-foreground/20 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-foreground/50"
            >
              <Sparkles className="mb-2 h-3.5 w-3.5 text-amber-500" />
              {suggestion}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
