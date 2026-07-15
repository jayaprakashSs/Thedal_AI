'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { SettingsSection } from './SettingsSection';
import { SettingRow } from './SettingRow';
import type { AppearanceSettings as AppearanceSettingsType } from '@/types/settings';

interface Props {
  value: AppearanceSettingsType;
  onSave: (value: AppearanceSettingsType) => Promise<void>;
}

export function AppearanceSettings({ value, onSave }: Props) {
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
    <SettingsSection id="appearance" title="Appearance" description="Control theme preferences and density for the interface.">
      <SettingRow label="Theme" description="Applied immediately after saving.">
        <select
          value={form.theme}
          onChange={(e) => setForm((prev) => ({ ...prev, theme: e.target.value as AppearanceSettingsType['theme'] }))}
          className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none md:w-40"
        >
          <option value="dark">Dark</option>
          <option value="light">Light</option>
        </select>
      </SettingRow>
      <SettingRow label="Accent color" description="Used for future product theming and panel highlights.">
        <select
          value={form.accentColor}
          onChange={(e) => setForm((prev) => ({ ...prev, accentColor: e.target.value }))}
          className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none md:w-48"
        >
          <option value="amber">Amber</option>
          <option value="blue">Blue</option>
          <option value="emerald">Emerald</option>
          <option value="rose">Rose</option>
        </select>
      </SettingRow>
      <SettingRow label="Compact mode" description="Tighter spacing across future settings, workspace, and dashboard panels.">
        <input
          type="checkbox"
          checked={form.compactMode}
          onChange={(e) => setForm((prev) => ({ ...prev, compactMode: e.target.checked }))}
          className="h-5 w-5"
        />
      </SettingRow>
      <div className="flex justify-end">
        <Button onClick={save} loading={saving}>Save appearance</Button>
      </div>
    </SettingsSection>
  );
}
