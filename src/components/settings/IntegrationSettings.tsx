'use client';

import React from 'react';
import { SettingsSection } from './SettingsSection';

import type { IntegrationSettings as IntegrationSettingsType } from '@/types/settings';

interface Props {
  value: IntegrationSettingsType;
}

const integrations: Array<keyof IntegrationSettingsType> = [
  'githubConnected',
  'figmaConnected',
  'notionConnected',
  'slackConnected',
  'driveConnected',
];

export function IntegrationSettings({ value }: Props) {
  return (
    <SettingsSection id="integrations" title="Integrations" description="Visibility into which product extensions are currently connected.">
      <div className="grid gap-3 md:grid-cols-2">
        {integrations.map((key) => (
          <div key={key} className="rounded-2xl border border-border/70 bg-background/60 p-4">
            <p className="text-sm font-medium text-foreground">
              {key.replace('Connected', '').replace(/([A-Z])/g, ' $1').trim()}
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              {value[key] ? 'Connected and ready for future workflows.' : 'Not connected yet.'}
            </p>
          </div>
        ))}
      </div>
    </SettingsSection>
  );
}
