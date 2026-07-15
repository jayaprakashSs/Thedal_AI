'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { SettingsSection } from './SettingsSection';
import { SettingRow } from './SettingRow';
import type { ChangePasswordRequest, SecuritySettings as SecuritySettingsType } from '@/types/settings';

interface Props {
  value: SecuritySettingsType;
  onChangePassword: (value: ChangePasswordRequest) => Promise<void>;
}

export function SecuritySettings({ value, onChangePassword }: Props) {
  const [form, setForm] = useState<ChangePasswordRequest>({
    currentPassword: '',
    newPassword: '',
  });
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [localError, setLocalError] = useState('');

  const save = async () => {
    setLocalError('');
    if (form.newPassword !== confirmPassword) {
      setLocalError('New password and confirmation do not match.');
      return;
    }
    setSaving(true);
    try {
      await onChangePassword(form);
      setForm({ currentPassword: '', newPassword: '' });
      setConfirmPassword('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SettingsSection id="security" title="Security" description="Password management and account protection controls.">
      <div className="grid gap-3 md:grid-cols-3">
        <div className="rounded-2xl border border-border/70 bg-background/60 p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Session timeout</p>
          <p className="mt-2 text-sm text-foreground">{value.sessionTimeoutMinutes} minutes</p>
        </div>
        <div className="rounded-2xl border border-border/70 bg-background/60 p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Password status</p>
          <p className="mt-2 text-sm text-foreground">{value.passwordLastChangedLabel}</p>
        </div>
        <div className="rounded-2xl border border-border/70 bg-background/60 p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Two-factor auth</p>
          <p className="mt-2 text-sm text-foreground">{value.twoFactorEnabled ? 'Enabled' : 'Planned'}</p>
        </div>
      </div>
      <SettingRow label="Current password" description="Required to confirm a password update.">
        <input
          type="password"
          value={form.currentPassword}
          onChange={(e) => setForm((prev) => ({ ...prev, currentPassword: e.target.value }))}
          className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none md:w-72"
        />
      </SettingRow>
      <SettingRow label="New password" description="Use at least 8 characters.">
        <input
          type="password"
          value={form.newPassword}
          onChange={(e) => setForm((prev) => ({ ...prev, newPassword: e.target.value }))}
          className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none md:w-72"
        />
      </SettingRow>
      <SettingRow label="Confirm password" description="Must match the new password exactly.">
        <input
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none md:w-72"
        />
      </SettingRow>
      {localError && <p className="text-sm text-red-400">{localError}</p>}
      <div className="flex justify-end">
        <Button onClick={save} loading={saving}>
          Update password
        </Button>
      </div>
    </SettingsSection>
  );
}
