'use client';

import React, { useEffect, useState } from 'react';
import { Copy, Trash2, ClipboardCheck, BookOpen } from 'lucide-react';
import { useToast } from '@/components/ui/ToastProvider';
import { Spinner } from '@/components/ui/Spinner';
import type { SavedSnippet } from '@/types/ai';

export function SnippetManager() {
  const { success: toastSuccess, error: toastError } = useToast();
  const [snippets, setSnippets] = useState<SavedSnippet[]>([]);
  const [loading, setLoading] = useState(true);
  const [copyId, setCopyId] = useState<string | null>(null);

  const loadSnippets = async () => {
    try {
      const res = await fetch('/api/workspace/snippets');
      if (res.ok) {
        const data = await res.json();
        setSnippets(data.snippets || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timeout = setTimeout(() => {
      void loadSnippets();
    }, 0);
    return () => clearTimeout(timeout);
  }, []);

  const handleCopy = async (id: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopyId(id);
      toastSuccess('Snippet copied.');
      setTimeout(() => setCopyId(null), 2000);
    } catch {
      toastError('Copy failed.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/workspace/snippets/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setSnippets((current) => current.filter((s) => s.id !== id));
        toastSuccess('Snippet removed.');
      } else {
        toastError('Delete failed.');
      }
    } catch {
      toastError('Delete failed.');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Spinner size="sm" />
      </div>
    );
  }

  if (snippets.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center text-center py-12 px-4 space-y-3">
        <BookOpen className="h-8 w-8 text-muted-foreground/30" />
        <h4 className="text-xs font-semibold text-foreground/80">Snippet bin is empty</h4>
        <p className="text-[11px] text-muted-foreground max-w-xs leading-5">
          Copy code blocks in chat or save important codes to access them here instantly.
        </p>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto px-4 py-3 space-y-4">
      {snippets.map((snip) => (
        <div key={snip.id} className="group rounded-2xl border border-border bg-card/60 p-3 relative space-y-2">
          <div className="flex justify-between items-center pr-16 min-w-0">
            <h4 className="text-xs font-semibold text-foreground truncate">{snip.title}</h4>
            <span className="text-[10px] uppercase font-bold text-zinc-500 bg-muted/40 px-2 py-0.5 rounded-lg">
              {snip.language}
            </span>
          </div>

          <pre className="text-[10px] font-mono bg-background/80 border border-border/40 p-2.5 rounded-xl overflow-x-auto max-h-40 leading-relaxed text-muted-foreground">
            <code>{snip.code}</code>
          </pre>

          {/* Action Hover Panel */}
          <div className="absolute right-2 top-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={() => handleCopy(snip.id, snip.code)}
              className="p-1.5 rounded-lg border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
              title="Copy code"
            >
              {copyId === snip.id ? <ClipboardCheck className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
            <button
              onClick={() => handleDelete(snip.id)}
              className="p-1.5 rounded-lg border border-border bg-card hover:bg-red-500/10 text-muted-foreground hover:text-red-400 cursor-pointer"
              title="Delete snippet"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
