'use client';

import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function DashboardError({ error, reset }: ErrorPageProps) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="mx-auto max-w-md rounded-[28px] border border-red-500/20 bg-red-500/5 p-8 text-center shadow-xl">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/10">
          <ShieldAlert className="h-7 w-7 text-red-400" />
        </div>
        <h2 className="text-xl font-semibold text-foreground">Something went wrong</h2>
        <p className="mt-3 text-sm text-muted-foreground leading-6">
          {error.message || 'An unexpected error occurred while loading the dashboard.'}
        </p>
        {error.digest && (
          <p className="mt-2 text-[10px] font-mono text-muted-foreground/60">
            Error ID: {error.digest}
          </p>
        )}
        <div className="mt-6 flex items-center justify-center gap-3">
          <Button variant="outline" onClick={() => window.location.href = '/auth'}>
            Sign in again
          </Button>
          <Button onClick={reset}>Try again</Button>
        </div>
      </div>
    </div>
  );
}
