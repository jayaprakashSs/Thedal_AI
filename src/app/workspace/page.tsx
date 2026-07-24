'use client';

import React, { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Moon,
  Sun,
  LogOut,
  FolderOpen,
  BookOpen,
  Activity,
  ChevronLeft,
  ChevronRight,
  Settings,
  Compass,
  Layers,
} from 'lucide-react';
import AIChatPanel from '@/components/AIChatPanel';
import { FileExplorer } from '@/components/workspace/FileExplorer';
import { PromptTemplates } from '@/components/workspace/PromptTemplates';
import { DiagnosticsPanel } from '@/components/workspace/DiagnosticsPanel';
import { SkillsList } from '@/components/workspace/SkillsList';
import { ModeSelector } from '@/components/chat/ModeSelector';
import { ModelSelector } from '@/components/chat/ModelSelector';
import { useTheme } from '@/components/ThemeProvider';
import { useToast } from '@/components/ui/ToastProvider';
import { CodeEditor } from '@/components/CodeEditor';
import UpdateOrchestratorPanel from '@/components/workspace/UpdateOrchestratorPanel';
import { apiFetch } from '@/lib/api';
import type { AssistantMode } from '@/types/ai';
import type { SettingsState } from '@/types/settings';

type WorkspaceTab = 'files' | 'skills' | 'templates' | 'diagnostics' | 'tasks';

export default function WorkspacePage() {
  const router = useRouter();
  const { isDark, toggleTheme, setTheme, mounted } = useTheme();
  const { success: toastSuccess, error: toastError } = useToast();

  // Assistant preferences
  const [mode, setMode] = useState<AssistantMode>('general');
  const [model, setModel] = useState('meta-llama/llama-3.1-8b-instruct');

  // File context attachments
  const [attachedFiles, setAttachedFiles] = useState<string[]>([]);
  const [attachedFilesMap, setAttachedFilesMap] = useState<Record<string, string>>({});

  // Code editor preview tab
  const [previewFile, setPreviewFile] = useState<string | null>(null);
  const [previewContent, setPreviewContent] = useState<string>('');

  // Active right panel tool view
  const [rightPanelOpen, setRightPanelOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('files');

  // Selected prompt preset loaded to fill text area
  const [inputPrompt, setInputPrompt] = useState<{ text: string; autoSend?: boolean; mode?: string } | null>(null);

  React.useEffect(() => {
    const loadPreferences = async () => {
      try {
        const settings = await apiFetch<SettingsState>('/api/settings');
        setMode(settings.workspace.defaultMode);
        setModel(settings.ai.model);
        setTheme(settings.appearance.theme);
      } catch (err) {
        console.error('Failed to load workspace preferences:', err);
      }
    };

    loadPreferences();
  }, [setTheme]);

  const handleLogout = async () => {
    const res = await fetch('/api/auth/logout', { method: 'POST' });
    if (res.ok) {
      toastSuccess('Signed out successfully.');
      router.push('/auth');
      router.refresh();
    } else {
      toastError('Logout failed.');
    }
  };

  const handleAttachFile = useCallback((path: string, content: string) => {
    setAttachedFiles((prev) => {
      if (prev.includes(path)) return prev;
      return [...prev, path];
    });
    setAttachedFilesMap((prev) => ({ ...prev, [path]: content }));
    toastSuccess(`Attached ${path.split('/').pop()} to context.`);
  }, [toastSuccess]);

  const handleRemoveFile = useCallback((path: string) => {
    setAttachedFiles((prev) => prev.filter((p) => p !== path));
    setAttachedFilesMap((prev) => {
      const copy = { ...prev };
      delete copy[path];
      return copy;
    });
  }, []);

  const handleSelectFilePreview = useCallback((path: string, content: string) => {
    setPreviewFile(path);
    setPreviewContent(content);
    // Expand right panel automatically if closed
    setRightPanelOpen(true);
  }, []);

  const handleSelectTemplate = useCallback((content: string) => {
    let finalContent = content;
    if (previewFile && previewContent) {
      finalContent = content
        .replace(/\{\{code\}\}/g, `// file: ${previewFile}\n${previewContent}`)
        .replace(/\{\{requirements\}\}/g, `Requirements for ${previewFile}:\n`)
        .replace(/\{\{proposal\}\}/g, `Architecture proposal for ${previewFile}:\n`);
    } else {
      finalContent = content
        .replace(/\{\{code\}\}/g, '')
        .replace(/\{\{requirements\}\}/g, '')
        .replace(/\{\{proposal\}\}/g, '');
    }
    setInputPrompt({ text: finalContent, autoSend: false });
    toastSuccess('Template prompt pre-filled.');
  }, [previewFile, previewContent, toastSuccess]);

  const handleExplainError = useCallback((errorText: string) => {
    setInputPrompt({
      text: `Explain and suggest a fix for this terminal error:\n\n\`\`\`\n${errorText}\n\`\`\``,
      autoSend: true,
      mode: 'diagnostics',
    });
    toastSuccess('Traceback error sent to chat.');
  }, [toastSuccess]);

  const handleTriggerQuickAction = useCallback((actionType: 'explain' | 'refactor' | 'debug' | 'comments') => {
    if (!previewFile || !previewContent) return;
    
    let text = '';
    let targetMode = 'general';
    
    switch (actionType) {
      case 'explain':
        text = `Explain the code in this file:\n\n\`\`\`\n// file: ${previewFile}\n${previewContent}\n\`\`\``;
        targetMode = 'explain';
        break;
      case 'refactor':
        text = `Suggest refactoring improvements for this file to improve clean code and SOLID principles:\n\n\`\`\`\n// file: ${previewFile}\n${previewContent}\n\`\`\``;
        targetMode = 'refactor';
        break;
      case 'debug':
        text = `Review this code for edge cases, performance bottlenecks, and potential bugs:\n\n\`\`\`\n// file: ${previewFile}\n${previewContent}\n\`\`\``;
        targetMode = 'debug';
        break;
      case 'comments':
        text = `Add comprehensive inline comments, docstrings, and type hints to this code:\n\n\`\`\`\n// file: ${previewFile}\n${previewContent}\n\`\`\``;
        targetMode = 'code';
        break;
    }
    
    setInputPrompt({
      text,
      autoSend: true,
      mode: targetMode,
    });
    toastSuccess(`Triggered AI ${actionType} action on ${previewFile.split('/').pop()}`);
  }, [previewFile, previewContent, toastSuccess]);

  return (
    <div className="min-h-screen h-screen flex flex-col bg-background text-foreground overflow-hidden">
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <nav className="z-40 border-b border-border/70 bg-card/45 px-4 py-3 backdrop-blur select-none">
        <div className="mx-auto flex items-center justify-between gap-4">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-foreground text-background text-base font-bold shadow-lg">
              Ω
            </div>
            <div>
              <p className="text-sm font-semibold tracking-tight">Thedal AI</p>
              <p className="text-[10px] text-muted-foreground">AI Code Studio</p>
            </div>
          </div>

          {/* Center selectors: Mode selector and Model selector */}
          <div className="hidden lg:flex items-center gap-4">
            <ModeSelector activeMode={mode} onChange={setMode} />
            <ModelSelector value={model} onChange={setModel} />
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2">

            <button
              onClick={() => router.push('/settings')}
              className="flex items-center gap-1.5 rounded-xl border border-border bg-card/85 px-3.5 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground transition-all focus:outline-none cursor-pointer"
            >
              <Settings className="h-3.5 w-3.5" />
              Settings
            </button>
            <button
              onClick={toggleTheme}
              className="rounded-xl border border-border bg-card/85 p-2 text-muted-foreground hover:text-foreground transition-all focus:outline-none cursor-pointer"
              title="Toggle theme"
              aria-label="Toggle theme"
            >
              {!mounted ? <div className="h-4 w-4" /> : isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile only selector bar */}
      <div className="lg:hidden flex flex-col gap-2 p-3 border-b border-border bg-card/25 select-none">
        <ModeSelector activeMode={mode} onChange={setMode} />
        <ModelSelector value={model} onChange={setModel} />
      </div>

      {/* ── Main three column container ─────────────────────────────────── */}
      <main className="flex-1 flex min-h-0 overflow-hidden relative">
        {/* Background gradient */}
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top_left,rgba(244,114,182,0.06),transparent_35%),radial-gradient(circle_at_top_right,rgba(59,130,246,0.08),transparent_40%)]" />

        {/* 1. Left/Center panel: Chat assistant */}
        <section className="flex-1 min-w-0 h-full p-4">
          <AIChatPanel
            mode={mode}
            model={model}
            attachedFiles={attachedFiles}
            attachedFilesMap={attachedFilesMap}
            onRemoveFile={handleRemoveFile}
            inputPrompt={inputPrompt}
            onClearInputPrompt={() => setInputPrompt(null)}
            onModeChange={setMode}
            onAttachFile={handleAttachFile}
            onLogout={handleLogout}
          />
        </section>

        {/* 2. Right panel: Collapsible tools container */}
        <section
          className={`h-full border-l border-border/80 bg-card/45 backdrop-blur-md flex flex-col transition-all duration-300 ${
            rightPanelOpen ? 'w-96' : 'w-0 overflow-hidden border-l-0'
          }`}
        >
          {rightPanelOpen && (
            <div className="flex-1 flex flex-col min-h-0">
              {/* Tab Navigation header */}
              <div className="flex border-b border-border bg-muted/20 select-none">
                <button
                  onClick={() => setActiveTab('files')}
                  className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 border-b-2 transition-all cursor-pointer ${
                    activeTab === 'files'
                      ? 'border-foreground text-foreground'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  }`}
                  title="Project Explorer"
                >
                  <FolderOpen className="h-3.5 w-3.5" />
                  Files
                </button>

                <button
                  onClick={() => setActiveTab('skills')}
                  className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 border-b-2 transition-all cursor-pointer ${
                    activeTab === 'skills'
                      ? 'border-foreground text-foreground'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  }`}
                  title="Thedal AI Skills"
                >
                  <Compass className="h-3.5 w-3.5" />
                  Skills
                </button>

                <button
                  onClick={() => setActiveTab('templates')}
                  className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 border-b-2 transition-all cursor-pointer ${
                    activeTab === 'templates'
                      ? 'border-foreground text-foreground'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  }`}
                  title="Prompt Presets"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  Presets
                </button>
                <button
                  onClick={() => setActiveTab('diagnostics')}
                  className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 border-b-2 transition-all cursor-pointer ${
                    activeTab === 'diagnostics'
                      ? 'border-foreground text-foreground'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  }`}
                  title="Diagnostics Scan"
                >
                  <Activity className="h-3.5 w-3.5" />
                  Health
                </button>

                <button
                  onClick={() => setActiveTab('tasks')}
                  className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 border-b-2 transition-all cursor-pointer ${
                    activeTab === 'tasks'
                      ? 'border-foreground text-foreground'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  }`}
                  title="Feature Update Orchestrator"
                >
                  <Layers className="h-3.5 w-3.5" />
                  Tasks
                </button>
              </div>

              {/* Preview header if a file is being reviewed */}
              {previewFile && activeTab === 'files' && (
                <div className="px-4 py-2 border-b border-border bg-muted/40 flex flex-col gap-2 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-muted-foreground truncate mr-2">
                      Viewing: {previewFile.split('/').pop()}
                    </span>
                    <button
                      onClick={() => { setPreviewFile(null); setPreviewContent(''); }}
                      className="text-[10px] font-bold text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      Clear preview
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1.5 border-t border-border/30">
                    <button
                      onClick={() => handleTriggerQuickAction('explain')}
                      className="px-2 py-0.5 rounded border border-border bg-card text-[9px] font-bold text-muted-foreground hover:text-foreground hover:border-foreground/20 cursor-pointer transition active:scale-95 select-none"
                    >
                      Explain
                    </button>
                    <button
                      onClick={() => handleTriggerQuickAction('refactor')}
                      className="px-2 py-0.5 rounded border border-border bg-card text-[9px] font-bold text-muted-foreground hover:text-foreground hover:border-foreground/20 cursor-pointer transition active:scale-95 select-none"
                    >
                      Refactor
                    </button>
                    <button
                      onClick={() => handleTriggerQuickAction('debug')}
                      className="px-2 py-0.5 rounded border border-border bg-card text-[9px] font-bold text-muted-foreground hover:text-foreground hover:border-foreground/20 cursor-pointer transition active:scale-95 select-none"
                    >
                      Find Bugs
                    </button>
                    <button
                      onClick={() => handleTriggerQuickAction('comments')}
                      className="px-2 py-0.5 rounded border border-border bg-card text-[9px] font-bold text-muted-foreground hover:text-foreground hover:border-foreground/20 cursor-pointer transition active:scale-95 select-none"
                    >
                      Add Comments
                    </button>
                  </div>
                </div>
              )}

              {/* Scrollable View Area */}
              <div className="flex-1 min-h-0 overflow-hidden">
                {previewFile && activeTab === 'files' ? (
                  <div className="h-full overflow-auto p-4 text-[10px] font-mono leading-relaxed bg-background/50">
                    <CodeEditor
                      lang={previewFile.split('.').pop() ?? 'text'}
                      title={previewFile.split('/').pop() ?? 'Preview'}
                      writing={false}
                    >
                      {previewContent}
                    </CodeEditor>
                  </div>
                ) : activeTab === 'files' ? (
                  <FileExplorer
                    onAttachFile={handleAttachFile}
                    attachedFiles={attachedFiles}
                    onSelectFilePreview={handleSelectFilePreview}
                  />
                ) : activeTab === 'skills' ? (
                  <SkillsList />
                ) : activeTab === 'templates' ? (
                  <PromptTemplates onSelectPrompt={handleSelectTemplate} />
                ) : activeTab === 'tasks' ? (
                  <UpdateOrchestratorPanel />
                ) : (
                  <DiagnosticsPanel onExplainError={handleExplainError} />
                )}
              </div>
            </div>
          )}
        </section>

        {/* Panel collapse toggle button */}
        <button
          onClick={() => setRightPanelOpen((open) => !open)}
          className="absolute right-4 top-1/2 -translate-y-1/2 z-30 h-10 w-6 flex items-center justify-center rounded-xl border border-border bg-card/90 text-muted-foreground hover:text-foreground hover:shadow shadow-md transition cursor-pointer"
          aria-label={rightPanelOpen ? 'Collapse utilities panel' : 'Expand utilities panel'}
        >
          {rightPanelOpen ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </main>
    </div>
  );
}
