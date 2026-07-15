import React from 'react';
import { Spinner } from '@/components/ui/Spinner';

export default function DashboardLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-4">
        <Spinner size="lg" />
        <p className="text-sm text-muted-foreground animate-pulse">
          Loading your workspace...
        </p>
      </div>
    </div>
  );
}
