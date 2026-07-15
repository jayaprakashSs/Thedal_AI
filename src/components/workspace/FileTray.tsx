'use client';

import React from 'react';
import { File, X } from 'lucide-react';

interface FileTrayProps {
  attachedFiles: string[];
  onRemoveFile: (path: string) => void;
}

export function FileTray({ attachedFiles, onRemoveFile }: FileTrayProps) {
  if (attachedFiles.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2 px-4 py-2 border-b border-border/80 bg-muted/10 animate-[slideUp_0.15s_ease-out]">
      <span className="text-[10px] uppercase font-bold text-muted-foreground self-center mr-1">
        Context:
      </span>
      {attachedFiles.map((path) => {
        const parts = path.split('/');
        const filename = parts[parts.length - 1];

        return (
          <div
            key={path}
            className="flex items-center gap-1.5 rounded-lg border border-border bg-background/80 pl-2.5 pr-1 py-1 text-[11px] font-semibold text-foreground hover:border-foreground/15 shadow-sm"
          >
            <File className="h-3 w-3 text-zinc-400" />
            <span className="truncate max-w-[120px]" title={path}>
              {filename}
            </span>
            <button
              type="button"
              onClick={() => onRemoveFile(path)}
              className="p-0.5 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              aria-label={`Remove context file ${filename}`}
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
