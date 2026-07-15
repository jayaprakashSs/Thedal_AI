'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { SettingsSection } from './SettingsSection';
import { SettingRow } from './SettingRow';
import type { WorkspaceSettings as WorkspaceSettingsType } from '@/types/settings';
import type { AssistantMode } from '@/types/ai';

interface Props {
  value: WorkspaceSettingsType;
  onSave: (value: WorkspaceSettingsType) => Promise<void>;
}

const MODES: AssistantMode[] = ['general', 'code', 'debug', 'explain', 'refactor', 'sql', 'architecture'];

function Toggle({ checked, onChange }: { checked: boolean; onChange: (checked: boolean) => void }) {
  return <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-5 w-5" />;
}

export function WorkspaceSettings({ value, onSave }: Props) {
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
    <SettingsSection id="workspace" title="Workspace" description="Choose default assistant behavior and product capabilities.">
      <SettingRow label="Default mode" description="Starting assistant mode when you open the engineering workspace.">
        <select
          value={form.defaultMode}
          onChange={(e) => setForm((prev) => ({ ...prev, defaultMode: e.target.value as AssistantMode }))}
          className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none md:w-56"
        >
          {MODES.map((mode) => (
            <option key={mode} value={mode}>{mode}</option>
          ))}
        </select>
      </SettingRow>
      <SettingRow label="Enable analytics cards" description="Keep business and developer telemetry visible in the product.">
        <Toggle checked={form.enableAnalytics} onChange={(checked) => setForm((prev) => ({ ...prev, enableAnalytics: checked }))} />
      </SettingRow>
      <SettingRow label="Enable project analysis" description="Allow project review and architecture-oriented helper flows.">
        <Toggle checked={form.enableProjectAnalysis} onChange={(checked) => setForm((prev) => ({ ...prev, enableProjectAnalysis: checked }))} />
      </SettingRow>
      <SettingRow label="Enable code generation" description="Allow the assistant to bias toward implementation help and generated code.">
        <Toggle checked={form.enableCodeGeneration} onChange={(checked) => setForm((prev) => ({ ...prev, enableCodeGeneration: checked }))} />
      </SettingRow>
      <SettingRow label="File upload limit (MB)" description="Upper size limit for future uploaded context files.">
        <input
          type="number"
          min="1"
          max="100"
          value={form.fileUploadLimitMb}
          onChange={(e) => setForm((prev) => ({ ...prev, fileUploadLimitMb: Number(e.target.value) }))}
          className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none md:w-32"
        />
      </SettingRow>
      <SettingRow label="Auto project context" description="Attach file and project context more aggressively during coding sessions.">
        <Toggle checked={form.autoProjectContext} onChange={(checked) => setForm((prev) => ({ ...prev, autoProjectContext: checked }))} />
      </SettingRow>
      <SettingRow label="Include security review" description="Encourage the assistant to include security observations by default.">
        <Toggle checked={form.includeSecurityReview} onChange={(checked) => setForm((prev) => ({ ...prev, includeSecurityReview: checked }))} />
      </SettingRow>
      <SettingRow label="Include optimization suggestions" description="Ask for performance and maintainability suggestions by default.">
        <Toggle checked={form.includeOptimizationSuggestions} onChange={(checked) => setForm((prev) => ({ ...prev, includeOptimizationSuggestions: checked }))} />
      </SettingRow>
      <SettingRow label="Ask before destructive changes" description="Reserved for future guarded file-edit and deletion flows.">
        <Toggle checked={form.askBeforeDestructive} onChange={(checked) => setForm((prev) => ({ ...prev, askBeforeDestructive: checked }))} />
      </SettingRow>
      <div className="flex justify-end">
        <Button onClick={save} loading={saving}>Save workspace settings</Button>
      </div>
    </SettingsSection>
  );
}
