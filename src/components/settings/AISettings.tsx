'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { SettingsSection } from './SettingsSection';
import { SettingRow } from './SettingRow';
import type { AISettings as AISettingsType } from '@/types/settings';

const MODELS = [
  'meta-llama/llama-3.1-8b-instruct',
  'google/gemini-flash-1.5',
  'anthropic/claude-3.5-sonnet',
  'openai/gpt-4o-mini',
  'qwen/qwen-2.5-72b-instruct',
];

interface Props {
  value: AISettingsType;
  onSave: (value: AISettingsType) => Promise<void>;
}

export function AISettings({ value, onSave }: Props) {
  const [form, setForm] = useState(value);
  const [saving, setSaving] = useState(false);

  React.useEffect(() => {
    const timeout = setTimeout(() => {
      setForm(value);
    }, 0);
    return () => clearTimeout(timeout);
  }, [value]);

  const save = async () => {
    setSaving(true);
    try {
      await onSave(form);
    } finally {
      setSaving(false);
    }
  };

  return (
    <SettingsSection
      id="ai"
      title="AI Model"
      description="Tune the default provider behavior used by your coding assistant sessions."
    >
      <SettingRow label="Provider" description="Current backend supports OpenRouter-first routing.">
        <select
          value={form.provider}
          onChange={(e) => setForm((prev) => ({ ...prev, provider: e.target.value }))}
          className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none md:w-72"
        >
          <option value="openrouter">OpenRouter</option>
        </select>
      </SettingRow>
      <SettingRow label="Default model" description="Used automatically in the workspace unless overridden manually.">
        <select
          value={form.model}
          onChange={(e) => setForm((prev) => ({ ...prev, model: e.target.value }))}
          className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none md:w-80"
        >
          {MODELS.map((model) => (
            <option key={model} value={model}>{model}</option>
          ))}
        </select>
      </SettingRow>
      <SettingRow label="Temperature" description="Lower values are more deterministic. Higher values are more creative.">
        <input
          type="number"
          min="0"
          max="2"
          step="0.1"
          value={form.temperature}
          onChange={(e) => setForm((prev) => ({ ...prev, temperature: Number(e.target.value) }))}
          className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none md:w-32"
        />
      </SettingRow>
      <SettingRow label="Max tokens" description="Maximum completion size for generated responses.">
        <input
          type="number"
          min="256"
          max="16384"
          step="256"
          value={form.maxTokens}
          onChange={(e) => setForm((prev) => ({ ...prev, maxTokens: Number(e.target.value) }))}
          className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none md:w-40"
        />
      </SettingRow>
      <SettingRow label="Streaming responses" description="Show tokens live instead of waiting for a full completion.">
        <input
          type="checkbox"
          checked={form.streamResponses}
          onChange={(e) => setForm((prev) => ({ ...prev, streamResponses: e.target.checked }))}
          className="h-5 w-5"
        />
      </SettingRow>
      <SettingRow label="Response style" description="Controls how terse or detailed default answers should feel.">
        <select
          value={form.responseStyle}
          onChange={(e) => setForm((prev) => ({ ...prev, responseStyle: e.target.value as AISettingsType['responseStyle'] }))}
          className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none md:w-52"
        >
          <option value="concise">Concise</option>
          <option value="balanced">Balanced</option>
          <option value="detailed">Detailed</option>
        </select>
      </SettingRow>
      <div className="flex justify-end">
        <Button onClick={save} loading={saving}>Save AI settings</Button>
      </div>
    </SettingsSection>
  );
}
