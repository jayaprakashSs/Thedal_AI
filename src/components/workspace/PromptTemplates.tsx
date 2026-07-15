'use client';

import React, { useEffect, useState } from 'react';
import { BookOpen, Play } from 'lucide-react';
import { Spinner } from '@/components/ui/Spinner';
import type { PromptTemplate } from '@/types/ai';

interface PromptTemplatesProps {
  onSelectPrompt: (content: string) => void;
}

export function PromptTemplates({ onSelectPrompt }: PromptTemplatesProps) {
  const [templates, setTemplates] = useState<PromptTemplate[]>([]);
  const [loading, setLoading] = useState(true);

  const loadTemplates = async () => {
    try {
      const res = await fetch('/api/workspace/prompts');
      if (res.ok) {
        const data = await res.json();
        setTemplates(data.templates || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timeout = setTimeout(() => {
      void loadTemplates();
    }, 0);
    return () => clearTimeout(timeout);
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Spinner size="sm" />
      </div>
    );
  }

  if (templates.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center text-center py-12 px-4 space-y-3">
        <BookOpen className="h-8 w-8 text-muted-foreground/30" />
        <h4 className="text-xs font-semibold text-foreground/80">No templates found</h4>
        <p className="text-[11px] text-muted-foreground max-w-xs leading-5">
          Templates let you build preset instructions for recurring tasks.
        </p>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto px-4 py-3 space-y-3">
      {templates.map((tpl) => (
        <button
          key={tpl.id}
          onClick={() => onSelectPrompt(tpl.content)}
          className="w-full text-left rounded-2xl border border-border bg-card/60 p-3 hover:bg-foreground/[0.02] hover:border-foreground/15 hover:shadow-sm transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-foreground/50 cursor-pointer flex justify-between items-start gap-4"
        >
          <div className="space-y-1 flex-1 min-w-0">
            <h4 className="text-xs font-semibold text-foreground">{tpl.name}</h4>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              {tpl.description}
            </p>
            <div className="inline-flex text-[9px] uppercase font-bold text-zinc-500 bg-muted/40 px-1.5 py-0.5 rounded">
              {tpl.mode}
            </div>
          </div>
          <div className="p-1.5 rounded-lg border border-border bg-background text-muted-foreground">
            <Play className="h-3 w-3" />
          </div>
        </button>
      ))}
    </div>
  );
}
