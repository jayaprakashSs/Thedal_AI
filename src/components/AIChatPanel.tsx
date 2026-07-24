'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { ChatSidebar } from '@/components/chat/ChatSidebar';
import { ChatMessageList } from '@/components/chat/ChatMessageList';
import { ChatInput } from '@/components/chat/ChatInput';
import { WelcomeScreen } from '@/components/chat/WelcomeScreen';
import { FileTray } from '@/components/workspace/FileTray';
import { useToast } from '@/components/ui/ToastProvider';
import { apiStream } from '@/lib/api';
import type { ChatMessage, ChatThread, AssistantMode } from '@/types/ai';

// ---------------------------------------------------------------------------
// API helpers
// ---------------------------------------------------------------------------

async function fetchThreads(page = 1): Promise<ChatThread[]> {
  const res = await fetch(`/api/ai/threads?page=${page}&page_size=30`);
  if (!res.ok) throw new Error('Failed to load chat history.');
  const data = await res.json();
  return (data.threads || []).map((t: Record<string, string>) => ({
    id: t.id,
    title: t.title,
    createdAt: t.created_at || t.createdAt,
    updatedAt: t.updated_at || t.updatedAt,
  }));
}

async function fetchThread(id: string): Promise<ChatMessage[]> {
  const res = await fetch(`/api/ai/threads/${id}?msg_page=1&msg_page_size=100`);
  if (!res.ok) throw new Error('Failed to load conversation.');
  const data = await res.json();
  return (data.messages || []).map((m: Record<string, string>) => ({
    role: m.role as ChatMessage['role'],
    content: m.content,
  }));
}

async function createThread(title: string): Promise<ChatThread> {
  const res = await fetch('/api/ai/threads', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title }),
  });
  if (!res.ok) throw new Error('Failed to create thread.');
  const data = await res.json();
  const t = data.thread;
  return {
    id: t.id,
    title: t.title,
    createdAt: t.created_at || t.createdAt,
    updatedAt: t.updated_at || t.updatedAt,
  };
}

async function renameThreadApi(id: string, title: string): Promise<void> {
  const res = await fetch(`/api/ai/threads/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title }),
  });
  if (!res.ok) throw new Error('Failed to rename thread.');
}

async function deleteThreadApi(id: string): Promise<void> {
  const res = await fetch(`/api/ai/threads/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete thread.');
}

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface AIChatPanelProps {
  mode?: AssistantMode;
  model?: string;
  attachedFiles?: string[];
  attachedFilesMap?: Record<string, string>;
  onRemoveFile?: (path: string) => void;
  inputPrompt?: { text: string; autoSend?: boolean; mode?: string } | null;
  onClearInputPrompt?: () => void;
  onModeChange?: (mode: AssistantMode) => void;
  onAttachFile?: (path: string, content: string) => void;
  onLogout?: () => void;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function AIChatPanel({
  mode = 'general',
  model,
  attachedFiles = [],
  attachedFilesMap = {},
  onRemoveFile = () => {},
  inputPrompt = null,
  onClearInputPrompt,
  onModeChange,
  onAttachFile,
  onLogout,
}: AIChatPanelProps) {
  const { success: toastSuccess, error: toastError } = useToast();

  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [activeThreadId, setActiveThreadId] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [sidebarWidth, setSidebarWidth] = useState(250);
  const [sidebarResizing, setSidebarResizing] = useState(false);

  const abortRef = useRef<(() => void) | null>(null);
  const resizeStateRef = useRef<{ startX: number; startWidth: number } | null>(null);
  // Always points to the latest handleSend so the inputPrompt effect
  // never captures a stale closure (avoids adding handleSend to deps).
  const handleSendRef = useRef<((text?: string) => void) | null>(null);

  // Auto-fill prompt when template selected
  useEffect(() => {
    if (!inputPrompt) return;

    const { text, autoSend, mode: promptMode } = inputPrompt;
    const timeout = window.setTimeout(() => {
      setInput(text);
      onClearInputPrompt?.();

      if (promptMode && onModeChange) {
        onModeChange(promptMode as AssistantMode);
      }

      if (autoSend) {
        window.setTimeout(() => {
          void handleSendRef.current?.(text);
        }, 50);
      }
    }, 0);

    return () => window.clearTimeout(timeout);
  }, [inputPrompt, onClearInputPrompt, onModeChange]);

  // Load threads on mount
  useEffect(() => {
    fetchThreads()
      .then((loaded) => {
        setThreads(loaded);
        if (loaded[0]) setActiveThreadId(loaded[0].id);
      })
      .catch((err) => toastError(err.message))
      .finally(() => setLoadingThreads(false));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Load messages when active thread changes
  useEffect(() => {
    if (!activeThreadId) return;
    const timeout = setTimeout(() => {
      setLoadingMessages(true);
      setMessages([]);
      fetchThread(activeThreadId)
        .then(setMessages)
        .catch((err) => toastError(err.message))
        .finally(() => setLoadingMessages(false));
    }, 0);
    return () => clearTimeout(timeout);
  }, [activeThreadId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Create thread
  const handleCreateThread = useCallback(
    async (seedTitle?: string): Promise<ChatThread> => {
      const thread = await createThread(seedTitle || 'New Chat');
      setThreads((prev) => [thread, ...prev]);
      setActiveThreadId(thread.id);
      setMessages([]);
      return thread;
    },
    []
  );

  const handleNewChat = useCallback(async () => {
    try {
      await handleCreateThread();
    } catch (err) {
      toastError(err instanceof Error ? err.message : 'Failed to create chat.');
    }
  }, [handleCreateThread, toastError]);

  // Rename / Delete
  const handleRenameThread = useCallback(
    async (id: string, newTitle: string) => {
      setThreads((prev) =>
        prev.map((t) => (t.id === id ? { ...t, title: newTitle } : t))
      );
      try {
        await renameThreadApi(id, newTitle);
        toastSuccess('Thread renamed.');
      } catch (err) {
        const threads_ = await fetchThreads();
        setThreads(threads_);
        toastError(err instanceof Error ? err.message : 'Rename failed.');
      }
    },
    [toastSuccess, toastError]
  );

  const handleDeleteThread = useCallback(
    async (id: string) => {
      setThreads((prev) => prev.filter((t) => t.id !== id));
      if (activeThreadId === id) {
        setActiveThreadId('');
        setMessages([]);
      }
      try {
        await deleteThreadApi(id);
        toastSuccess('Thread deleted.');
      } catch (err) {
        const threads_ = await fetchThreads();
        setThreads(threads_);
        toastError(err instanceof Error ? err.message : 'Delete failed.');
      }
    },
    [activeThreadId, toastSuccess, toastError]
  );

  // Abort streaming
  const handleAbort = useCallback(() => {
    abortRef.current?.();
    abortRef.current = null;
    setStreaming(false);
    setStreamingContent('');
  }, []);

  const clampSidebarWidth = useCallback((width: number) => {
    return Math.min(400, Math.max(220, width));
  }, []);

  const handleSidebarResizeStart = useCallback((event: React.PointerEvent<HTMLButtonElement>) => {
    setSidebarOpen(true);
    setSidebarResizing(true);
    resizeStateRef.current = {
      startX: event.clientX,
      startWidth: sidebarWidth,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }, [sidebarWidth]);

  useEffect(() => {
    if (!sidebarResizing) return;

    const handlePointerMove = (event: PointerEvent) => {
      const resizeState = resizeStateRef.current;
      if (!resizeState) return;
      const nextWidth = resizeState.startWidth + (event.clientX - resizeState.startX);
      setSidebarWidth(clampSidebarWidth(nextWidth));
    };

    const handlePointerUp = () => {
      setSidebarResizing(false);
      resizeStateRef.current = null;
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [sidebarResizing, clampSidebarWidth]);

  // Send message (streaming)
  const handleSend = useCallback(
    async (suggestedText?: string) => {
      const queryText = (suggestedText || input).trim();
      if (!queryText || streaming) return;

      setInput('');
      setStreaming(true);
      setStreamingContent('');

      const userMsg: ChatMessage = { role: 'user', content: queryText };
      const currentMessages = [...messages, userMsg];
      setMessages(currentMessages);

      let threadId = activeThreadId;

      try {
        if (!threadId) {
          const newThread = await handleCreateThread(queryText.slice(0, 40));
          threadId = newThread.id;
        }

        setThreads((prev) =>
          prev.map((t) =>
            t.id === threadId
              ? {
                  ...t,
                  title: t.title === 'New Chat' ? queryText.slice(0, 40) : t.title,
                  updatedAt: new Date().toISOString(),
                }
              : t
          )
        );

        let fullReply = '';

        // Compile attached file context
        let fileContext = '';
        if (attachedFiles.length > 0) {
          fileContext = attachedFiles
            .map((path) => `--- FILE: ${path} ---\n${attachedFilesMap[path] || ''}`)
            .join('\n\n');
        }

        const { abort } = apiStream(
          '/api/ai/chat',
          {
            method: 'POST',
            body: JSON.stringify({
              thread_id: threadId,
              messages: currentMessages,
              stream: true,
              mode,
              model,
              file_context: fileContext || undefined,
              active_files: attachedFiles,
            }),
          },
          (chunk) => {
            fullReply += chunk;
            setStreamingContent(fullReply);
          },
          () => {
            if (fullReply) {
              setMessages((prev) => [
                ...prev,
                { role: 'assistant', content: fullReply },
              ]);
            }
            setStreaming(false);
            setStreamingContent('');
            abortRef.current = null;
          },
          (err) => {
            toastError(err.message || 'AI response failed. Please try again.');
            setMessages((prev) => [
              ...prev,
              { role: 'assistant', content: `⚠ ${err.message}` },
            ]);
            setStreaming(false);
            setStreamingContent('');
            abortRef.current = null;
          }
        );

        abortRef.current = abort;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Could not connect to the AI backend.';
        toastError(message);
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: `⚠ ${message}` },
        ]);
        setStreaming(false);
        setStreamingContent('');
      }
    },
    [input, streaming, messages, activeThreadId, handleCreateThread, attachedFiles, attachedFilesMap, mode, model, toastError]
  );

  useEffect(() => {
    // Keep the ref in sync with the latest callback so inputPrompt autoSend always
    // calls the current version without relying on a stale closure.
    handleSendRef.current = handleSend;
  }, [handleSend]);

  return (
    <div className="flex h-full min-h-0 overflow-hidden rounded-2xl border border-border/80 bg-card/75 shadow-[0_14px_40px_rgba(3,8,20,0.08)]">
      {/* Sidebar */}
      <div
        className={`relative border-r border-border/80 bg-muted/20 transition-[width] duration-300 ${
          sidebarOpen ? '' : 'w-0 overflow-hidden border-r-0'
        }`}
        style={sidebarOpen ? { width: `${sidebarWidth}px` } : undefined}
      >
        <ChatSidebar
          threads={threads}
          activeThreadId={activeThreadId}
          loadingThreads={loadingThreads}
          onNewChat={handleNewChat}
          onSelectThread={setActiveThreadId}
          onRenameThread={handleRenameThread}
          onDeleteThread={handleDeleteThread}
          onLogout={onLogout}
        />
        {sidebarOpen && (
          <button
            type="button"
            onPointerDown={handleSidebarResizeStart}
            className="absolute right-0 top-0 h-full w-2 translate-x-1/2 cursor-col-resize bg-transparent"
            aria-label="Resize chat sidebar"
            title="Drag to resize sidebar"
          />
        )}
      </div>

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col bg-background/80">
        {/* Toolbar */}
        <div className="flex items-center justify-between border-b border-border/80 px-4 py-3 md:px-5">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen((s) => !s)}
              className="rounded-xl border border-border bg-background/80 p-2 text-muted-foreground transition hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-foreground/50"
              aria-label={sidebarOpen ? 'Close sidebar' : 'Open sidebar'}
            >
              {sidebarOpen ? (
                <PanelLeftClose className="h-4 w-4" />
              ) : (
                <PanelLeftOpen className="h-4 w-4" />
              )}
            </button>
            <div>
              <p className="text-sm font-semibold tracking-tight text-foreground">
                Workspace
              </p>
              <p className="text-xs text-muted-foreground">
                Ask, build, and improve your project
              </p>
            </div>
          </div>
          <div className="hidden rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 sm:flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            OpenRouter Connected
          </div>
        </div>

        {/* Messages area */}
        <div className="flex-1 overflow-y-auto px-4 py-5 md:px-8">
          {messages.length === 0 && !streaming && !loadingMessages ? (
            <WelcomeScreen onSend={handleSend} />
          ) : (
            <ChatMessageList
              messages={messages}
              streaming={streaming}
              streamingContent={streamingContent}
            />
          )}
        </div>

        {/* Attached Files Tray */}
        <FileTray attachedFiles={attachedFiles} onRemoveFile={onRemoveFile} />

        {/* Input */}
        <div className="border-t border-border/80 bg-card/90 p-3 md:p-4">
          <ChatInput
            value={input}
            onChange={setInput}
            onSubmit={handleSend}
            onAbort={handleAbort}
            disabled={loadingMessages}
            streaming={streaming}
            onAttachFile={onAttachFile}
          />
        </div>
      </div>
    </div>
  );
}
