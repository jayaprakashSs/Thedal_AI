'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { SettingsSection } from './SettingsSection';
import { SettingRow } from './SettingRow';
import type { ChatSettings as ChatSettingsType } from '@/types/settings';

interface Props {
  value: ChatSettingsType;
  onSave: (value: ChatSettingsType) => Promise<void>;
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: (checked: boolean) => void }) {
  return <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-5 w-5" />;
}

export function ChatSettings({ value, onSave }: Props) {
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
    <SettingsSection id="chat" title="Chat Behavior" description="Control how conversations behave in the assistant workspace.">
      <SettingRow label="Save history" description="Persist new conversations and replies to your account.">
        <Toggle checked={form.saveHistory} onChange={(checked) => setForm((prev) => ({ ...prev, saveHistory: checked }))} />
      </SettingRow>
      <SettingRow label="Enter to send" description="Press Enter to send quickly instead of inserting a newline.">
        <Toggle checked={form.enterToSend} onChange={(checked) => setForm((prev) => ({ ...prev, enterToSend: checked }))} />
      </SettingRow>
      <SettingRow label="Show timestamps" description="Reserved for richer message metadata and future thread detail UI.">
        <Toggle checked={form.showTimestamps} onChange={(checked) => setForm((prev) => ({ ...prev, showTimestamps: checked }))} />
      </SettingRow>
      <SettingRow label="Collapse long code blocks" description="Keep large generated code responses more compact in chat history.">
        <Toggle checked={form.collapseCodeBlocks} onChange={(checked) => setForm((prev) => ({ ...prev, collapseCodeBlocks: checked }))} />
      </SettingRow>
      <div className="flex justify-end">
        <Button onClick={save} loading={saving}>Save chat settings</Button>
      </div>
    </SettingsSection>
  );
}
