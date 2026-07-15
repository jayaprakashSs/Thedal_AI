'use client';

import React from 'react';
import { Plus, Sparkles } from 'lucide-react';
import { ThreadListItem } from './ThreadListItem';
import { EmptyState } from '@/components/ui/EmptyState';
import { Spinner } from '@/components/ui/Spinner';
import type { ChatThread } from '@/types/ai';

interface ChatSidebarProps {
  threads: ChatThread[];
  activeThreadId: string;
  loadingThreads: boolean;
  onNewChat: () => void;
  onSelectThread: (id: string) => void;
  onRenameThread: (id: string, newTitle: string) => Promise<void>;
  onDeleteThread: (id: string) => Promise<void>;
}

export function ChatSidebar({
  threads,
  activeThreadId,
  loadingThreads,
  onNewChat,
  onSelectThread,
  onRenameThread,
  onDeleteThread,
}: ChatSidebarProps) {
  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="border-b border-border/80 p-4">
        <button
          onClick={onNewChat}
          className="flex w-full items-center justify-between rounded-2xl border border-border bg-background/80 px-4 py-3 text-sm font-semibold text-foreground transition hover:bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-foreground/50"
        >
          <span className="flex items-center gap-2">
            <Plus className="h-4 w-4" />
            New chat
          </span>
          <Sparkles className="h-4 w-4 text-amber-500" />
        </button>
      </div>

      {/* Thread list label */}
      <div className="px-4 pt-4 text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
        Saved threads
      </div>

      {/* Scrollable thread list */}
      <div className="flex-1 overflow-y-auto px-3 py-3">
        {loadingThreads ? (
          <div className="flex justify-center py-8">
            <Spinner size="sm" />
          </div>
        ) : threads.length === 0 ? (
          <EmptyState
            title="No conversations yet"
            description="Your first conversation will appear here."
          />
        ) : (
          <div className="space-y-1">
            {threads.map((thread) => (
              <ThreadListItem
                key={thread.id}
                thread={thread}
                isActive={activeThreadId === thread.id}
                onSelect={() => onSelectThread(thread.id)}
                onRename={(newTitle) => onRenameThread(thread.id, newTitle)}
                onDelete={() => onDeleteThread(thread.id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
