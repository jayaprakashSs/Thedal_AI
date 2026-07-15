'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { SettingsSection } from './SettingsSection';
import { SettingRow } from './SettingRow';
import type { ProfileSettings as ProfileSettingsType } from '@/types/settings';

interface Props {
  value: ProfileSettingsType;
  onSave: (value: ProfileSettingsType) => Promise<void>;
}

export function ProfileSettings({ value, onSave }: Props) {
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
      id="profile"
      title="Profile"
      description="Manage the account identity shown across the assistant workspace."
    >
      <SettingRow label="Display name" description="Used in account cards and future workspace sharing features.">
        <input
          value={form.name}
          onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
          className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none md:w-72"
        />
      </SettingRow>
      <SettingRow label="Email address" description="Primary sign-in email for this account.">
        <input
          type="email"
          value={form.email}
          onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
          className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none md:w-72"
        />
      </SettingRow>
      <SettingRow label="Timezone" description="Used for usage analytics, timestamps, and future notifications.">
        <input
          value={form.timezone}
          onChange={(e) => setForm((prev) => ({ ...prev, timezone: e.target.value }))}
          className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none md:w-72"
        />
      </SettingRow>
      <SettingRow label="Language" description="Preferred locale code for future localized assistant behavior.">
        <input
          value={form.language}
          onChange={(e) => setForm((prev) => ({ ...prev, language: e.target.value }))}
          className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none md:w-40"
        />
      </SettingRow>
      <div className="flex justify-end">
        <Button onClick={save} loading={saving}>Save profile</Button>
      </div>
    </SettingsSection>
  );
}
