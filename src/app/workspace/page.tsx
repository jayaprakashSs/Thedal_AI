'use client';

import React, { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import AIChatPanel from '@/components/AIChatPanel';
import { FileExplorer } from '@/components/workspace/FileExplorer';
import { PromptTemplates } from '@/components/workspace/PromptTemplates';
import { DiagnosticsPanel } from '@/components/workspace/DiagnosticsPanel';
import { SkillsList } from '@/components/workspace/SkillsList';
import { useTheme } from '@/components/ThemeProvider';
import { useToast } from '@/components/ui/ToastProvider';
import { CodeEditor } from '@/components/CodeEditor';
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
  const [previewFile, setPreviewFile] = useState<string | null>('analysis.js');
  const [previewContent, setPreviewContent] = useState<string>(
`import { computeWeights } from './math-engine';

/**
 * Initiates AI analysis on the current workspace
 */
async function analyzeProjectBuffer(data) {
  const result = await computeWeights(data);
  if (!result) throw new Error('Compute failed');

  return {
    score: result.metrics.score,
    timestamp: new Date().toISOString()
  };
}`
  );

  // Active right panel tool view & mobile drawer overlay
  const [rightPanelOpen, setRightPanelOpen] = useState(true);
  const [leftNavOpen, setLeftNavOpen] = useState(true);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('files');

  // Command bar collapse state
  const [commandBarVisible, setCommandBarVisible] = useState(true);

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

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-background text-on-background">
      {/* ── Top Navigation Header ─────────────────────────────────────────── */}
      <header className="flex justify-between items-center px-6 sticky top-0 z-40 w-full h-16 border-b border-border bg-card shadow-sm shrink-0">
        <div className="flex items-center gap-6">
          <button 
            onClick={() => setLeftNavOpen((prev) => !prev)}
            className="p-2 hover:bg-secondary rounded-lg transition-colors cursor-pointer text-muted-foreground hover:text-foreground"
            title="Toggle Side Navigation"
          >
            <span className="material-symbols-outlined text-[22px]">menu</span>
          </button>
          <span className="text-xl font-black tracking-tight text-foreground">Thedal AI</span>
          
          <div className="hidden md:flex items-center bg-muted/60 px-4 py-1.5 rounded-full border border-border focus-within:ring-2 focus-within:ring-primary focus-within:border-transparent transition-all w-80">
            <span className="material-symbols-outlined text-muted-foreground text-[20px] mr-2">search</span>
            <input 
              className="bg-transparent border-none outline-none focus:outline-none text-sm w-full p-0 placeholder:text-muted-foreground/60 text-foreground" 
              placeholder="Search workspace..." 
              type="text"
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button 
            onClick={() => router.push('/settings')}
            className="hidden sm:flex items-center gap-2 px-4 py-2 border border-border rounded-lg hover:bg-secondary transition-all text-xs font-medium text-foreground cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">settings</span>
            Settings
          </button>

          <button 
            onClick={toggleTheme}
            className="p-2 border border-border rounded-lg hover:bg-secondary transition-all text-foreground cursor-pointer"
            title="Toggle theme"
          >
            {!mounted ? (
              <span className="material-symbols-outlined text-[20px]">dark_mode</span>
            ) : isDark ? (
              <span className="material-symbols-outlined text-[20px]">light_mode</span>
            ) : (
              <span className="material-symbols-outlined text-[20px]">dark_mode</span>
            )}
          </button>

          <button 
            onClick={() => setRightPanelOpen((prev) => !prev)}
            className="flex items-center gap-2 px-5 py-2 bg-primary text-primary-foreground rounded-lg hover:brightness-110 active:scale-95 duration-150 text-xs font-bold shadow-md cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>analytics</span>
            Analyze
          </button>

          <div className="flex items-center gap-3 border-l border-border pl-4 ml-1">
            <button 
              onClick={handleLogout}
              className="p-2 hover:bg-secondary rounded-full transition-all text-muted-foreground hover:text-foreground cursor-pointer"
              title="Sign out"
            >
              <span className="material-symbols-outlined text-[20px]">logout</span>
            </button>
            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-xs border border-border cursor-pointer">
              Ω
            </div>
          </div>
        </div>
      </header>

      {/* ── Middle Main Body Layout ───────────────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden relative">
        {/* Left Side Navigation Bar */}
        {leftNavOpen && (
          <aside className="w-64 border-r border-border bg-card flex flex-col p-4 z-30 transition-all shrink-0">
            <div className="flex flex-col gap-2 mb-6">
              <div className="flex items-center gap-3 mb-3 px-2">
                <div className="w-9 h-9 bg-primary rounded-xl flex items-center justify-center text-primary-foreground shadow-sm">
                  <span className="material-symbols-outlined text-[20px]">terminal</span>
                </div>
                <div>
                  <div className="text-xs font-bold text-foreground">Technical Workspace</div>
                  <div className="text-[10px] text-muted-foreground uppercase tracking-widest font-semibold">Active Project</div>
                </div>
              </div>

              <nav className="space-y-1">
                <button 
                  onClick={() => setActiveTab('files')}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    activeTab === 'files' 
                      ? 'bg-primary text-primary-foreground shadow-sm' 
                      : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>clinical_notes</span>
                  <span>Workspace Files</span>
                </button>
                <button 
                  onClick={() => setActiveTab('skills')}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    activeTab === 'skills' 
                      ? 'bg-primary text-primary-foreground shadow-sm' 
                      : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]">psychology</span>
                  <span>AI Skills</span>
                </button>
                <button 
                  onClick={() => setActiveTab('templates')}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    activeTab === 'templates' 
                      ? 'bg-primary text-primary-foreground shadow-sm' 
                      : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]">auto_stories</span>
                  <span>Prompt Presets</span>
                </button>
                <button 
                  onClick={() => setActiveTab('diagnostics')}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    activeTab === 'diagnostics' 
                      ? 'bg-primary text-primary-foreground shadow-sm' 
                      : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]">monitor_heart</span>
                  <span>Health Check</span>
                </button>
              </nav>
            </div>

            {/* File Explorer Tree in Left Sidebar */}
            <div className="flex-1 overflow-y-auto no-scrollbar border-t border-border pt-4">
              <FileExplorer 
                onAttachFile={handleAttachFile}
                attachedFiles={attachedFiles}
                onSelectFilePreview={handleSelectFilePreview}
              />
            </div>

            {/* Cloud Status Footer Card */}
            <div className="mt-auto p-3.5 bg-muted/50 rounded-xl border border-border">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span className="text-[11px] font-bold text-foreground">Cloud Connected</span>
              </div>
              <div className="w-full bg-border rounded-full h-1 mb-2 overflow-hidden">
                <div className="bg-primary h-1 rounded-full w-[65%]"></div>
              </div>
              <div className="text-[10px] text-muted-foreground flex justify-between">
                <span>Usage: 6.5 / 10 GB</span>
                <span className="text-primary font-bold cursor-pointer hover:underline">Upgrade</span>
              </div>
            </div>
          </aside>
        )}

        {/* Center Main Stage: Code Editor & Floating AI Command Bar */}
        <main className="flex-1 flex flex-col bg-background relative overflow-hidden">
          {/* File Tabs Bar */}
          <div className="flex items-center px-4 py-2 border-b border-border bg-card overflow-x-auto no-scrollbar shrink-0">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-background border border-border border-b-transparent rounded-t-lg text-xs font-semibold text-primary -mb-[9px] z-10 min-w-[140px] shadow-sm">
              <span className="material-symbols-outlined text-[18px]">javascript</span>
              <span>{previewFile ? previewFile.split('/').pop() : 'analysis.js'}</span>
              <button 
                onClick={() => { setPreviewFile(null); setPreviewContent(''); }}
                className="ml-auto p-0.5 hover:bg-secondary rounded cursor-pointer"
              >
                <span className="material-symbols-outlined text-[14px]">close</span>
              </button>
            </div>
            <div 
              onClick={() => handleSelectFilePreview('engine.js', '// Core engine logic\nexport function computeWeights(data) {\n  return { metrics: { score: 94 } };\n}')}
              className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-secondary rounded cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">javascript</span>
              <span>engine.js</span>
            </div>
            <div 
              onClick={() => handleSelectFilePreview('styles.css', '/* Workspace custom CSS */\n.technical-code { font-family: monospace; }')}
              className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-secondary rounded cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">css</span>
              <span>styles.css</span>
            </div>
          </div>

          {/* Code View Canvas */}
          <div className="flex-1 p-4 md:p-6 overflow-y-auto relative font-mono text-xs">
            {previewFile ? (
              <div className="relative z-10 h-full">
                <CodeEditor
                  lang={previewFile.split('.').pop() ?? 'javascript'}
                  title={previewFile.split('/').pop() ?? 'analysis.js'}
                  writing={false}
                >
                  {previewContent}
                </CodeEditor>

                {/* Floating AI Code Suggestion Card */}
                <div className="absolute top-12 right-6 w-80 bg-card rounded-xl shadow-xl border border-border p-4 z-20 animate-in fade-in duration-300">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="material-symbols-outlined text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>auto_awesome</span>
                    <span className="text-xs font-bold text-foreground">AI Suggestion</span>
                  </div>
                  <p className="text-xs text-muted-foreground mb-3 leading-relaxed">
                    Consider wrapping the <code className="bg-muted px-1 py-0.5 rounded text-[11px]">computeWeights</code> call in a try-catch block to handle edge-case network latency errors.
                  </p>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => handleTriggerQuickAction('refactor')}
                      className="flex-1 py-1.5 bg-primary text-primary-foreground rounded text-[11px] font-bold hover:brightness-110 cursor-pointer"
                    >
                      Apply Fix
                    </button>
                    <button 
                      onClick={() => toastSuccess('Suggestion dismissed.')}
                      className="flex-1 py-1.5 border border-border rounded text-[11px] font-bold hover:bg-secondary cursor-pointer"
                    >
                      Ignore
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground p-8">
                <span className="material-symbols-outlined text-[48px] mb-3">code_blocks</span>
                <p className="text-sm font-semibold">Select a file from the explorer to preview code.</p>
              </div>
            )}
          </div>

          {/* Contextual Bottom Command Bar */}
          {commandBarVisible ? (
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-3 bg-card/95 backdrop-blur-md px-4 py-2 rounded-full border border-border shadow-2xl z-30 transition-all duration-300">
              <div className="flex bg-muted rounded-full p-1 border border-border gap-1">
                <button 
                  onClick={() => setMode('general')}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    mode === 'general' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  General
                </button>
                <button 
                  onClick={() => setMode('code')}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    mode === 'code' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Code
                </button>
                <button 
                  onClick={() => setMode('debug')}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    mode === 'debug' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Debug
                </button>
              </div>

              <div className="h-6 w-[1px] bg-border mx-1"></div>

              <button 
                onClick={() => handleTriggerQuickAction('explain')}
                className="flex items-center gap-2 px-4 py-1.5 bg-primary rounded-full text-primary-foreground cursor-pointer hover:brightness-110 text-xs font-bold shadow-md transition-transform active:scale-95"
              >
                <span className="material-symbols-outlined text-[16px]">bolt</span>
                <span>Ask AI (Cmd+K)</span>
              </button>

              <button 
                onClick={() => setCommandBarVisible(false)}
                className="p-1.5 hover:bg-secondary rounded-full text-muted-foreground hover:text-foreground cursor-pointer"
                title="Hide Command Bar"
              >
                <span className="material-symbols-outlined text-[18px]">keyboard_arrow_down</span>
              </button>
            </div>
          ) : (
            <button 
              onClick={() => setCommandBarVisible(true)}
              className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-card border border-border px-4 py-1.5 rounded-full shadow-md text-xs font-bold text-muted-foreground hover:text-foreground hover:border-foreground/30 transition-all cursor-pointer z-30"
            >
              Press / for command bar
            </button>
          )}
        </main>

        {/* Right Side Panel: AI Chat & Analytics */}
        {rightPanelOpen && (
          <aside className="w-[420px] lg:w-[460px] border-l border-border bg-card flex flex-col z-20 shrink-0 shadow-lg">
            <div className="flex border-b border-border bg-muted/40 p-1.5 select-none">
              <button
                onClick={() => setActiveTab('files')}
                className={`flex-1 rounded-lg py-2 text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'files'
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]">chat</span>
                <span>AI Chat</span>
              </button>
              <button
                onClick={() => setActiveTab('skills')}
                className={`flex-1 rounded-lg py-2 text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'skills'
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]">psychology</span>
                <span>Skills</span>
              </button>
              <button
                onClick={() => setActiveTab('templates')}
                className={`flex-1 rounded-lg py-2 text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'templates'
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]">auto_stories</span>
                <span>Presets</span>
              </button>
              <button
                onClick={() => setActiveTab('diagnostics')}
                className={`flex-1 rounded-lg py-2 text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'diagnostics'
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]">activity_zone</span>
                <span>Health</span>
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
              {activeTab === 'files' ? (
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
              ) : activeTab === 'skills' ? (
                <SkillsList />
              ) : activeTab === 'templates' ? (
                <PromptTemplates onSelectPrompt={handleSelectTemplate} />
              ) : (
                <DiagnosticsPanel onExplainError={handleExplainError} />
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
