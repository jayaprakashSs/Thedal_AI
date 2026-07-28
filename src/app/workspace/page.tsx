'use client';

import React, { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Moon,
  Sun,
  FolderOpen,
  BookOpen,
  Activity,
  ChevronLeft,
  ChevronRight,
  Settings,
  Compass,
  Sidebar,
  X,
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
import { LocalFolderProvider } from '@/components/workspace/LocalFolderContext';
import { apiFetch } from '@/lib/api';
import type { AssistantMode } from '@/types/ai';
import type { SettingsState } from '@/types/settings';

type WorkspaceTab = 'files' | 'skills' | 'templates' | 'diagnostics';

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

  // Active right panel tool view & mobile drawer overlay
  const [rightPanelOpen, setRightPanelOpen] = useState(true);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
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
    setMobileDrawerOpen(false);
  }, [previewFile, previewContent, toastSuccess]);

  const handleExplainError = useCallback((errorText: string) => {
    setInputPrompt({
      text: `Explain and suggest a fix for this terminal error:\n\n\`\`\`\n${errorText}\n\`\`\``,
      autoSend: true,
      mode: 'diagnostics',
    });
    toastSuccess('Traceback error sent to chat.');
    setMobileDrawerOpen(false);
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
    setMobileDrawerOpen(false);
  }, [previewFile, previewContent, toastSuccess]);

  // Utility tab contents renderer
  const renderUtilityContent = () => (
    <div className="flex-1 flex flex-col min-h-0 h-full">
      {/* Tab Navigation header */}
      <div className="flex border-b border-border/80 bg-muted/30 p-1.5 select-none">
        <button
          onClick={() => setActiveTab('files')}
          className={`flex-1 rounded-xl py-2 text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
            activeTab === 'files'
              ? 'bg-background text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          }`}
          title="Project Explorer"
        >
          <FolderOpen className="h-3.5 w-3.5" />
          <span>Files</span>
        </button>

        <button
          onClick={() => setActiveTab('skills')}
          className={`flex-1 rounded-xl py-2 text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
            activeTab === 'skills'
              ? 'bg-background text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          }`}
          title="Thedal AI Skills"
        >
          <Compass className="h-3.5 w-3.5" />
          <span>Skills</span>
        </button>

        <button
          onClick={() => setActiveTab('templates')}
          className={`flex-1 rounded-xl py-2 text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
            activeTab === 'templates'
              ? 'bg-background text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          }`}
          title="Prompt Presets"
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span>Presets</span>
        </button>
        <button
          onClick={() => setActiveTab('diagnostics')}
          className={`flex-1 rounded-xl py-2 text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
            activeTab === 'diagnostics'
              ? 'bg-background text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          }`}
          title="Diagnostics Scan"
        >
          <Activity className="h-3.5 w-3.5" />
          <span>Health</span>
        </button>
      </div>

      {/* Preview header if a file is being reviewed */}
      {previewFile && activeTab === 'files' && (
        <div className="px-4 py-3 border-b border-border bg-muted/40 flex flex-col gap-2 text-xs">
          <div className="flex justify-between items-center">
            <span className="font-bold text-muted-foreground truncate mr-2">
              Viewing: {previewFile.split('/').pop()}
            </span>
            <button
              onClick={() => { setPreviewFile(null); setPreviewContent(''); }}
              className="text-[11px] font-bold text-muted-foreground hover:text-foreground cursor-pointer"
            >
              Clear preview
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5 pt-1.5 border-t border-border/40">
            <button
              onClick={() => handleTriggerQuickAction('explain')}
              className="px-2.5 py-1 rounded-lg border border-border bg-card text-[10px] font-bold text-muted-foreground hover:text-foreground hover:border-foreground/20 cursor-pointer transition active:scale-95 select-none"
            >
              Explain
            </button>
            <button
              onClick={() => handleTriggerQuickAction('refactor')}
              className="px-2.5 py-1 rounded-lg border border-border bg-card text-[10px] font-bold text-muted-foreground hover:text-foreground hover:border-foreground/20 cursor-pointer transition active:scale-95 select-none"
            >
              Refactor
            </button>
            <button
              onClick={() => handleTriggerQuickAction('debug')}
              className="px-2.5 py-1 rounded-lg border border-border bg-card text-[10px] font-bold text-muted-foreground hover:text-foreground hover:border-foreground/20 cursor-pointer transition active:scale-95 select-none"
            >
              Find Bugs
            </button>
            <button
              onClick={() => handleTriggerQuickAction('comments')}
              className="px-2.5 py-1 rounded-lg border border-border bg-card text-[10px] font-bold text-muted-foreground hover:text-foreground hover:border-foreground/20 cursor-pointer transition active:scale-95 select-none"
            >
              Add Comments
            </button>
          </div>
        </div>
      )}

      {/* Scrollable View Area */}
      <div className="flex-1 min-h-0 overflow-hidden">
        {previewFile && activeTab === 'files' ? (
          <div className="h-full overflow-auto p-4 text-[11px] font-mono leading-relaxed bg-background/50">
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
        ) : (
          <DiagnosticsPanel onExplainError={handleExplainError} />
        )}
      </div>
    </div>
  );

  return (
    <LocalFolderProvider>
    <div className="h-dvh min-h-screen flex flex-col bg-background text-foreground overflow-hidden">
      {/* ── Header Navbar ────────────────────────────────────────────────── */}
      <nav className="z-50 border-b border-border/80 bg-background/90 px-3 py-2.5 backdrop-blur-2xl select-none sm:px-5">
        <div className="flex w-full items-center justify-between gap-3">
          {/* Logo */}
          <div className="flex items-center gap-3.5 shrink-0">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-foreground text-background text-xl font-black shadow-md">
              Ω
            </div>
            <div>
              <p className="text-base md:text-lg font-bold tracking-tight leading-tight">Thedal AI</p>
              <p className="text-xs text-muted-foreground font-medium">AI Code Studio</p>
            </div>
          </div>

          {/* Center selectors: Mode & Model selectors */}
          <div className="hidden md:flex items-center gap-2.5 lg:gap-3 shrink-0">
            <ModeSelector activeMode={mode} onChange={setMode} />
            <ModelSelector value={model} onChange={setModel} />
          </div>

          {/* Right Header Controls */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Mobile/Tablet Utility Drawer button */}
            <button
              onClick={() => setMobileDrawerOpen(true)}
              className="flex xl:hidden items-center gap-1.5 rounded-2xl border border-border bg-card/85 px-3 py-2 text-xs font-semibold text-muted-foreground hover:border-foreground/20 hover:text-foreground transition-all cursor-pointer shadow-sm"
              title="Open Project Tools"
            >
              <Sidebar className="h-4 w-4" />
              <span className="hidden sm:inline">Tools</span>
            </button>

            <button
              onClick={() => router.push('/settings')}
              className="flex items-center gap-1.5 rounded-2xl border border-border bg-card/85 px-3.5 py-2 text-xs font-semibold text-muted-foreground hover:border-foreground/20 hover:text-foreground transition-all cursor-pointer shadow-sm"
            >
              <Settings className="h-4 w-4" />
              <span className="hidden sm:inline">Settings</span>
            </button>
            <button
              onClick={toggleTheme}
              className="rounded-2xl border border-border bg-card/85 p-2 text-muted-foreground hover:text-foreground transition-all cursor-pointer shadow-sm"
              title="Toggle theme"
              aria-label="Toggle theme"
            >
              {!mounted ? <div className="h-4 w-4" /> : isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </nav>

      {/* Responsive mode selector for mobile (<768px) */}
      <div className="md:hidden flex flex-col gap-2 p-2.5 border-b border-border bg-card/40 select-none">
        <ModeSelector activeMode={mode} onChange={setMode} />
        <ModelSelector value={model} onChange={setModel} />
      </div>

      {/* ── Main Workspace Container ─────────────────────────────────────── */}
      <main className="relative flex min-h-0 flex-1 gap-3 lg:gap-4 overflow-hidden p-2 sm:p-3 md:p-3 w-full max-w-none">
        {/* Subtle Ambient Background Gradient */}
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top_left,rgba(244,114,182,0.05),transparent_40%),radial-gradient(circle_at_top_right,rgba(59,130,246,0.07),transparent_45%)]" />

        {/* 1. Primary Chat Panel */}
        <section className="flex-1 min-w-0 h-full flex flex-col overflow-hidden">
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

        {/* 2. Desktop Right Utility Panel (XL and 2XL screens) */}
        <section
          className={`hidden h-full flex-col overflow-hidden rounded-3xl border border-border/80 bg-card/75 shadow-sm backdrop-blur-2xl transition-all duration-300 xl:flex ${
            rightPanelOpen ? 'w-[420px] lg:w-[460px] 2xl:w-[520px] 3xl:w-[580px]' : 'w-0 border-transparent opacity-0 overflow-hidden'
          }`}
        >
          {rightPanelOpen && renderUtilityContent()}
        </section>

        {/* Desktop Panel collapse toggle button */}
        <button
          onClick={() => setRightPanelOpen((open) => !open)}
          className="absolute right-5 top-1/2 z-30 hidden h-10 w-8 -translate-y-1/2 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground shadow-md transition hover:text-foreground hover:scale-105 xl:flex cursor-pointer"
          aria-label={rightPanelOpen ? 'Collapse utilities panel' : 'Expand utilities panel'}
        >
          {rightPanelOpen ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </main>

      {/* ── Mobile/Tablet Overlay Utility Drawer ───────────────────────────── */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 flex xl:hidden bg-black/60 backdrop-blur-sm animate-fade-in">
          <div
            className="flex-1"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <div className="w-[85%] max-w-[400px] h-full bg-background border-l border-border flex flex-col shadow-2xl animate-slide-left">
            <div className="flex items-center justify-between p-4 border-b border-border bg-card/50">
              <div className="flex items-center gap-2">
                <FolderOpen className="h-4 w-4 text-foreground" />
                <span className="font-bold text-sm">Workspace Tools</span>
              </div>
              <button
                onClick={() => setMobileDrawerOpen(false)}
                className="p-1.5 rounded-xl border border-border text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-hidden flex flex-col">
              {renderUtilityContent()}
            </div>
          </div>
        </div>
      )}
    </div>
    </LocalFolderProvider>
  );
}
