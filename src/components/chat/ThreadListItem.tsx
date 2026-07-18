'use client';

import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, Pencil, Trash2, Check, X } from 'lucide-react';
import type { ChatThread } from '@/types/ai';

interface ThreadListItemProps {
  thread: ChatThread;
  isActive: boolean;
  onSelect: () => void;
  onRename: (newTitle: string) => Promise<void>;
  onDelete: () => Promise<void>;
}

export function ThreadListItem({
  thread,
  isActive,
  onSelect,
  onRename,
  onDelete,
}: ThreadListItemProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(thread.title);
  const [deleting, setDeleting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditing) inputRef.current?.focus();
  }, [isEditing]);

  const handleRenameSubmit = async () => {
    const trimmed = editValue.trim();
    if (!trimmed || trimmed === thread.title) {
      setIsEditing(false);
      setEditValue(thread.title);
      return;
    }
    await onRename(trimmed);
    setIsEditing(false);
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await onDelete();
    } finally {
      setDeleting(false);
    }
  };

  if (isEditing) {
    return (
      <div className="w-full rounded-2xl border border-foreground/15 bg-foreground/8 px-3 py-2">
        <input
          ref={inputRef}
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleRenameSubmit();
            if (e.key === 'Escape') {
              setIsEditing(false);
              setEditValue(thread.title);
            }
          }}
          className="w-full bg-transparent text-[13px] text-foreground outline-none"
          maxLength={80}
        />
        <div className="flex items-center gap-1 mt-1.5 justify-end">
          <button
            onClick={handleRenameSubmit}
            className="rounded-lg p-1 text-muted-foreground hover:text-emerald-400 transition-colors"
            aria-label="Save rename"
          >
            <Check className="h-3 w-3" />
          </button>
          <button
            onClick={() => { setIsEditing(false); setEditValue(thread.title); }}
            className="rounded-lg p-1 text-muted-foreground hover:text-foreground transition-colors"
            aria-label="Cancel rename"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`group relative w-full rounded-2xl border px-3 py-3 text-left transition ${
        isActive
          ? 'border-foreground/15 bg-foreground/8 text-foreground'
          : 'border-transparent bg-transparent text-muted-foreground hover:border-border hover:bg-background/70 hover:text-foreground'
      }`}
    >
      <button
        onClick={onSelect}
        className="flex w-full items-start gap-3 pr-12"
        aria-current={isActive ? 'page' : undefined}
      >
        <MessageSquare className="mt-0.5 h-4 w-4 flex-shrink-0" />
        <div className="min-w-0">
          <p className="truncate text-[13px] font-medium">{thread.title}</p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {new Date(thread.updatedAt).toLocaleString()}
          </p>
        </div>
      </button>

      {/* Action buttons — visible on hover/active */}
      <div
        className={`absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-0.5 transition-opacity ${
          isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
        }`}
      >
        <button
          onClick={(e) => { e.stopPropagation(); setIsEditing(true); }}
          className="rounded-lg p-1.5 text-muted-foreground hover:text-foreground transition-colors"
          aria-label="Rename thread"
          title="Rename"
        >
          <Pencil className="h-3 w-3" />
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); handleDelete(); }}
          disabled={deleting}
          className="rounded-lg p-1.5 text-muted-foreground hover:text-red-400 transition-colors disabled:opacity-50"
          aria-label="Delete thread"
          title="Delete"
        >
          <Trash2 className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}
