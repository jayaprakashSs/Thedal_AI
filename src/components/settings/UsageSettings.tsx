'use client';

import React from 'react';
import { SettingsSection } from './SettingsSection';
import type { UsageSettings as UsageSettingsType } from '@/types/settings';

const numFmt = new Intl.NumberFormat('en-US');

interface Props {
  value: UsageSettingsType;
}

export function UsageSettings({ value }: Props) {
  return (
    <SettingsSection id="usage" title="Usage" description="High-level request and token telemetry for this account.">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-border/70 bg-background/60 p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Requests</p>
          <p className="mt-2 text-2xl font-semibold text-foreground">{numFmt.format(value.totalRequests)}</p>
        </div>
        <div className="rounded-2xl border border-border/70 bg-background/60 p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Tokens</p>
          <p className="mt-2 text-2xl font-semibold text-foreground">{numFmt.format(value.totalTokens)}</p>
        </div>
        <div className="rounded-2xl border border-border/70 bg-background/60 p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Avg latency</p>
          <p className="mt-2 text-2xl font-semibold text-foreground">{value.averageLatencyMs} ms</p>
        </div>
        <div className="rounded-2xl border border-border/70 bg-background/60 p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Success rate</p>
          <p className="mt-2 text-2xl font-semibold text-foreground">{value.successRate}%</p>
        </div>
      </div>
      <div className="rounded-2xl border border-border/70 bg-background/60 p-4">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Top model</p>
        <p className="mt-2 text-sm text-foreground">{value.topModel || 'No model usage logged yet.'}</p>
      </div>
    </SettingsSection>
  );
}
