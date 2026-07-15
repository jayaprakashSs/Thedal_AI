'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { SettingsSection } from './SettingsSection';
import { SettingRow } from './SettingRow';
import type { EditorSettings as EditorSettingsType } from '@/types/settings';

interface Props {
  value: EditorSettingsType;
  onSave: (value: EditorSettingsType) => Promise<void>;
}

export function EditorSettings({ value, onSave }: Props) {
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
    <SettingsSection id="editor" title="Editor" description="Preferences for code-heavy responses and future editor integrations.">
      <SettingRow label="Tab size" description="Default indentation width used in future generated files and snippets.">
        <select
          value={form.tabSize}
          onChange={(e) => setForm((prev) => ({ ...prev, tabSize: Number(e.target.value) as EditorSettingsType['tabSize'] }))}
          className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none md:w-28"
        >
          <option value={2}>2 spaces</option>
          <option value={4}>4 spaces</option>
        </select>
      </SettingRow>
      <SettingRow label="Soft wrap" description="Wrap long lines in previews instead of forcing horizontal scrolling.">
        <input type="checkbox" checked={form.softWrap} onChange={(e) => setForm((prev) => ({ ...prev, softWrap: e.target.checked }))} className="h-5 w-5" />
      </SettingRow>
      <SettingRow label="Line numbers" description="Keep code blocks and previews easier to review and discuss.">
        <input type="checkbox" checked={form.lineNumbers} onChange={(e) => setForm((prev) => ({ ...prev, lineNumbers: e.target.checked }))} className="h-5 w-5" />
      </SettingRow>
      <SettingRow label="Minimap" description="Reserved for future richer editor panels inside the workspace.">
        <input type="checkbox" checked={form.minimap} onChange={(e) => setForm((prev) => ({ ...prev, minimap: e.target.checked }))} className="h-5 w-5" />
      </SettingRow>
      <div className="flex justify-end">
        <Button onClick={save} loading={saving}>Save editor settings</Button>
      </div>
    </SettingsSection>
  );
}
