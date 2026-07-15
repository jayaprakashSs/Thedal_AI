'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { SettingsSection } from './SettingsSection';
import { SettingRow } from './SettingRow';
import type { APISettings as APISettingsType, ApiKeysUpdateRequest } from '@/types/settings';

interface Props {
  value: APISettingsType;
  onSave: (value: ApiKeysUpdateRequest) => Promise<void>;
}

export function APISettings({ value, onSave }: Props) {
  const [form, setForm] = useState<ApiKeysUpdateRequest>({
    openrouterApiKey: '',
    githubToken: '',
    webhookUrl: '',
  });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await onSave({
        openrouterApiKey: form.openrouterApiKey?.trim() || undefined,
        githubToken: form.githubToken?.trim() || undefined,
        webhookUrl: form.webhookUrl?.trim() || undefined,
      });
      setForm({ openrouterApiKey: '', githubToken: '', webhookUrl: '' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <SettingsSection id="api" title="API Keys" description="Store masked provider credentials and webhook configuration.">
      <SettingRow label="OpenRouter API key" description={`Status: ${value.openrouterConfigured ? `Connected (${value.openrouterMasked || 'configured'})` : 'Not configured'}`}>
        <input
          type="password"
          value={form.openrouterApiKey || ''}
          onChange={(e) => setForm((prev) => ({ ...prev, openrouterApiKey: e.target.value }))}
          placeholder="sk-or-v1-..."
          className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none md:w-80"
        />
      </SettingRow>
      <SettingRow label="GitHub token" description={`Status: ${value.githubConfigured ? `Connected (${value.githubMasked || 'configured'})` : 'Not configured'}`}>
        <input
          type="password"
          value={form.githubToken || ''}
          onChange={(e) => setForm((prev) => ({ ...prev, githubToken: e.target.value }))}
          placeholder="ghp_..."
          className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none md:w-80"
        />
      </SettingRow>
      <SettingRow label="Webhook URL" description={`Status: ${value.webhookConfigured ? `Connected (${value.webhookMasked || 'configured'})` : 'Not configured'}`}>
        <input
          type="url"
          value={form.webhookUrl || ''}
          onChange={(e) => setForm((prev) => ({ ...prev, webhookUrl: e.target.value }))}
          placeholder="https://example.com/webhook"
          className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none md:w-80"
        />
      </SettingRow>
      <div className="flex justify-end">
        <Button onClick={save} loading={saving}>Save API settings</Button>
      </div>
    </SettingsSection>
  );
}
