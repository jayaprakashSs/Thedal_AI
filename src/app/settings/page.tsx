'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Moon, Sun } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useTheme } from '@/components/ThemeProvider';
import { useToast } from '@/components/ui/ToastProvider';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { SettingsLayout } from '@/components/settings/SettingsLayout';
import { ProfileSettings } from '@/components/settings/ProfileSettings';
import { AISettings } from '@/components/settings/AISettings';
import { ChatSettings } from '@/components/settings/ChatSettings';
import { AppearanceSettings } from '@/components/settings/AppearanceSettings';
import { EditorSettings } from '@/components/settings/EditorSettings';
import { WorkspaceSettings } from '@/components/settings/WorkspaceSettings';
import { APISettings } from '@/components/settings/APISettings';
import { IntegrationSettings } from '@/components/settings/IntegrationSettings';
import { SecuritySettings } from '@/components/settings/SecuritySettings';
import { UsageSettings } from '@/components/settings/UsageSettings';
import type {
  SettingsState,
  ProfileSettings as ProfileSettingsType,
  AISettings as AISettingsType,
  ChatSettings as ChatSettingsType,
  AppearanceSettings as AppearanceSettingsType,
  EditorSettings as EditorSettingsType,
  WorkspaceSettings as WorkspaceSettingsType,
  ApiKeysUpdateRequest,
  ChangePasswordRequest,
} from '@/types/settings';

const sections = [
  { id: 'profile', label: 'Profile' },
  { id: 'ai', label: 'AI' },
  { id: 'chat', label: 'Chat' },
  { id: 'appearance', label: 'Appearance' },
  { id: 'editor', label: 'Editor' },
  { id: 'workspace', label: 'Workspace' },
  { id: 'api', label: 'API Keys' },
  { id: 'integrations', label: 'Integrations' },
  { id: 'security', label: 'Security' },
  { id: 'usage', label: 'Usage' },
];

export default function SettingsPage() {
  const router = useRouter();
  const { isDark, toggleTheme, setTheme, mounted } = useTheme();
  const { success, error } = useToast();
  const [settings, setSettings] = useState<SettingsState | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeSection, setActiveSection] = useState('profile');

  const loadSettings = async () => {
    try {
      const meRes = await fetch('/api/auth/me');
      if (!meRes.ok) {
        router.push('/auth');
        return;
      }
      const data = await apiFetch<SettingsState>('/api/settings');
      setSettings(data);
    } catch (err) {
      error(err instanceof Error ? err.message : 'Failed to load settings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timeout = setTimeout(() => {
      void loadSettings();
    }, 0);
    return () => clearTimeout(timeout);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const scrollToSection = (id: string) => {
    setActiveSection(id);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const saveSection = async <T,>(path: string, payload: T, successMessage: string) => {
    const updated = await apiFetch<SettingsState>(`/api/settings/${path}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    setSettings(updated);
    success(successMessage);
    return updated;
  };

  const handlers = useMemo(() => ({
    profile: (payload: ProfileSettingsType) => saveSection('profile', payload, 'Profile updated.'),
    ai: (payload: AISettingsType) => saveSection('ai', payload, 'AI settings updated.'),
    chat: (payload: ChatSettingsType) => saveSection('chat', payload, 'Chat settings updated.'),
    appearance: async (payload: AppearanceSettingsType) => {
      const updated = await saveSection('appearance', payload, 'Appearance updated.');
      setTheme(updated.appearance.theme);
    },
    editor: (payload: EditorSettingsType) => saveSection('editor', payload, 'Editor settings updated.'),
    workspace: (payload: WorkspaceSettingsType) => saveSection('workspace', payload, 'Workspace settings updated.'),
    api: (payload: ApiKeysUpdateRequest) => saveSection('api-keys', payload, 'API settings updated.'),
    password: async (payload: ChangePasswordRequest) => {
      await apiFetch<{ message: string }>('/api/settings/change-password', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      success('Password updated.');
      await loadSettings();
    },
  }), [success, setTheme]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading || !settings) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <Spinner size="lg" />
          <p className="text-sm text-muted-foreground">Loading settings workspace...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top_left,rgba(251,191,36,0.12),transparent_26%),radial-gradient(circle_at_top_right,rgba(59,130,246,0.12),transparent_32%)]" />
      <nav className="sticky top-0 z-40 border-b border-border/70 bg-background/80 px-4 py-4 backdrop-blur md:px-8">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-foreground text-background font-bold">Ω</div>
            <div>
              <p className="text-sm font-semibold tracking-tight">Thedal AI</p>
              <p className="text-[10px] text-muted-foreground">Workspace settings and control center</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => router.push('/workspace')} leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}>
              Back to workspace
            </Button>
            <button
              onClick={toggleTheme}
              className="rounded-xl border border-border bg-card/85 p-2 text-muted-foreground hover:text-foreground transition-all"
              title="Toggle theme"
            >
              {!mounted ? <div className="h-4 w-4" /> : isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-7xl px-4 py-8 md:px-8">
        <div className="mb-8 rounded-[32px] border border-border/80 bg-card/80 p-6 shadow-xl shadow-black/5">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Control center</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-foreground">Customize how your coding assistant behaves.</h1>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-muted-foreground">
            These settings cover identity, model defaults, chat behavior, editor preferences, workspace logic, API credentials, integrations, security, and account usage.
          </p>
        </div>

        <SettingsLayout sections={sections} activeSection={activeSection} onSelectSection={scrollToSection}>
          <ProfileSettings value={settings.profile} onSave={async (payload) => {
            try {
              await handlers.profile(payload);
            } catch (err) {
              error(err instanceof Error ? err.message : 'Profile update failed.');
            }
          }} />
          <AISettings value={settings.ai} onSave={async (payload) => {
            try {
              await handlers.ai(payload);
            } catch (err) {
              error(err instanceof Error ? err.message : 'AI settings update failed.');
            }
          }} />
          <ChatSettings value={settings.chat} onSave={async (payload) => {
            try {
              await handlers.chat(payload);
            } catch (err) {
              error(err instanceof Error ? err.message : 'Chat settings update failed.');
            }
          }} />
          <AppearanceSettings value={settings.appearance} onSave={async (payload) => {
            try {
              await handlers.appearance(payload);
            } catch (err) {
              error(err instanceof Error ? err.message : 'Appearance update failed.');
            }
          }} />
          <EditorSettings value={settings.editor} onSave={async (payload) => {
            try {
              await handlers.editor(payload);
            } catch (err) {
              error(err instanceof Error ? err.message : 'Editor settings update failed.');
            }
          }} />
          <WorkspaceSettings value={settings.workspace} onSave={async (payload) => {
            try {
              await handlers.workspace(payload);
            } catch (err) {
              error(err instanceof Error ? err.message : 'Workspace settings update failed.');
            }
          }} />
          <APISettings value={settings.api} onSave={async (payload) => {
            try {
              await handlers.api(payload);
            } catch (err) {
              error(err instanceof Error ? err.message : 'API settings update failed.');
            }
          }} />
          <IntegrationSettings value={settings.integrations} />
          <SecuritySettings value={settings.security} onChangePassword={async (payload) => {
            try {
              await handlers.password(payload);
            } catch (err) {
              error(err instanceof Error ? err.message : 'Password update failed.');
              throw err;
            }
          }} />
          <UsageSettings value={settings.usage} />
        </SettingsLayout>
      </main>
    </div>
  );
}
