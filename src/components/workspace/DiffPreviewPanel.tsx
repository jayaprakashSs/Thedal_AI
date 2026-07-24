'use client';

import React, { useState, useMemo } from 'react';
import { X, Check, RotateCcw, ToggleLeft, ToggleRight } from 'lucide-react';
import { useToast } from '@/components/ui/ToastProvider';

interface DiffPreviewPanelProps {
  isOpen: boolean;
  onClose: () => void;
  path: string;
  originalContent: string;
  modifiedContent: string;
  onConfirmApply: () => void;
}

interface DiffLine {
  type: 'added' | 'removed' | 'unchanged';
  content: string;
  oldLineNum?: number;
  newLineNum?: number;
}

function computeDiff(original: string, modified: string): DiffLine[] {
  const one = original.split('\n');
  const two = modified.split('\n');
  const dp: number[][] = Array(one.length + 1).fill(null).map(() => Array(two.length + 1).fill(0));
  
  for (let i = 1; i <= one.length; i++) {
    for (let j = 1; j <= two.length; j++) {
      if (one[i - 1] === two[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }
  
  const diff: DiffLine[] = [];
  let i = one.length;
  let j = two.length;
  
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && one[i - 1] === two[j - 1]) {
      diff.push({
        type: 'unchanged',
        content: one[i - 1],
        oldLineNum: i,
        newLineNum: j,
      });
      i--;
      j--;
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      diff.push({
        type: 'added',
        content: two[j - 1],
        newLineNum: j,
      });
      j--;
    } else {
      diff.push({
        type: 'removed',
        content: one[i - 1],
        oldLineNum: i,
      });
      i--;
    }
  }
  
  return diff.reverse();
}

export function DiffPreviewPanel({
  isOpen,
  onClose,
  path,
  originalContent,
  modifiedContent,
  onConfirmApply,
}: DiffPreviewPanelProps) {
  const { success: toastSuccess, error: toastError } = useToast();
  const [viewMode, setViewMode] = useState<'unified' | 'split'>('unified');
  const [applying, setApplying] = useState(false);
  const [checkpointId, setCheckpointId] = useState<string | null>(null);
  const [rollingBack, setRollingBack] = useState(false);

  const diffLines = useMemo(() => {
    return computeDiff(originalContent || '', modifiedContent || '');
  }, [originalContent, modifiedContent]);

  if (!isOpen) return null;

  const handleApply = async () => {
    setApplying(true);
    try {
      const res = await fetch('/api/workspace/apply-diff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path, content: modifiedContent }),
      });
      if (res.ok) {
        const data = await res.json() as { checkpoint_id?: string };
        setCheckpointId(data.checkpoint_id ?? null);
        toastSuccess(`Applied changes to ${path.split('/').pop()}. A rollback checkpoint was saved.`);
        onConfirmApply();
      } else {
        const errData = await res.json();
        toastError(errData.detail || 'Failed to apply changes.');
      }
    } catch (err) {
      toastError('Failed to apply changes.');
    } finally {
      setApplying(false);
    }
  };

  const handleRollback = async () => {
    if (!checkpointId) return;
    setRollingBack(true);
    try {
      const res = await fetch('/api/workspace/rollback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ checkpoint_id: checkpointId }),
      });
      if (!res.ok) throw new Error();
      toastSuccess(`Restored ${path.split('/').pop()} from its checkpoint.`);
      setCheckpointId(null);
      onClose();
    } catch {
      toastError('Could not restore the checkpoint.');
    } finally {
      setRollingBack(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="glass w-full max-w-5xl h-[85vh] rounded-3xl flex flex-col overflow-hidden shadow-2xl relative animate-[slideUp_0.2s_ease-out]">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border/80 bg-card/65 backdrop-blur-md">
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-foreground">Interactive Diff Preview</h3>
            <p className="text-[11px] text-muted-foreground font-mono truncate max-w-md">Target: {path}</p>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setViewMode((m) => (m === 'unified' ? 'split' : 'unified'))}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-background text-[10px] font-bold text-muted-foreground hover:text-foreground cursor-pointer active:scale-95 transition-all select-none"
            >
              {viewMode === 'unified' ? (
                <>
                  <ToggleLeft className="h-4 w-4" />
                  Switch to Split
                </>
              ) : (
                <>
                  <ToggleRight className="h-4 w-4" />
                  Switch to Unified
                </>
              )}
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl border border-border bg-background text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Diff View Area */}
        <div className="flex-1 overflow-auto p-6 font-mono text-[11px] leading-relaxed bg-background/35">
          {viewMode === 'unified' ? (
            <div className="w-full min-w-max border border-border/50 rounded-xl overflow-hidden divide-y divide-border/20 bg-card/40">
              {diffLines.map((line, idx) => {
                const isAdded = line.type === 'added';
                const isRemoved = line.type === 'removed';
                const bgClass = isAdded
                  ? 'bg-emerald-500/10 text-emerald-400 dark:text-emerald-300'
                  : isRemoved
                  ? 'bg-red-500/10 text-red-400 dark:text-red-300'
                  : 'text-muted-foreground hover:text-foreground';
                const sign = isAdded ? '+' : isRemoved ? '-' : ' ';
                return (
                  <div key={idx} className={`flex items-stretch py-0.5 ${bgClass}`}>
                    <div className="w-10 text-right select-none pr-3 border-r border-border/20 text-muted-foreground/50">
                      {line.oldLineNum ?? ''}
                    </div>
                    <div className="w-10 text-right select-none pr-3 border-r border-border/20 text-muted-foreground/50">
                      {line.newLineNum ?? ''}
                    </div>
                    <div className="w-6 text-center select-none text-muted-foreground/40 font-bold">
                      {sign}
                    </div>
                    <div className="flex-1 px-4 whitespace-pre truncate">
                      {line.content}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 h-full">
              {/* Left: Original (Removals & Unchanged) */}
              <div className="border border-border/50 rounded-xl overflow-auto bg-card/40 flex flex-col h-full">
                <div className="border-b border-border/60 bg-muted/40 px-4 py-2 text-[10px] font-bold text-muted-foreground sticky top-0">
                  ORIGINAL
                </div>
                <div className="flex-1 divide-y divide-border/10 p-2">
                  {diffLines
                    .filter((l) => l.type !== 'added')
                    .map((line, idx) => (
                      <div
                        key={idx}
                        className={`flex items-stretch py-0.5 ${
                          line.type === 'removed' ? 'bg-red-500/10 text-red-400' : 'text-muted-foreground'
                        }`}
                      >
                        <div className="w-10 text-right select-none pr-3 border-r border-border/10 text-muted-foreground/40">
                          {line.oldLineNum ?? ''}
                        </div>
                        <div className="flex-1 px-4 whitespace-pre truncate">
                          {line.content}
                        </div>
                      </div>
                    ))}
                </div>
              </div>
              {/* Right: Modified (Additions & Unchanged) */}
              <div className="border border-border/50 rounded-xl overflow-auto bg-card/40 flex flex-col h-full">
                <div className="border-b border-border/60 bg-muted/40 px-4 py-2 text-[10px] font-bold text-muted-foreground sticky top-0">
                  MODIFIED
                </div>
                <div className="flex-1 divide-y divide-border/10 p-2">
                  {diffLines
                    .filter((l) => l.type !== 'removed')
                    .map((line, idx) => (
                      <div
                        key={idx}
                        className={`flex items-stretch py-0.5 ${
                          line.type === 'added' ? 'bg-emerald-500/10 text-emerald-400' : 'text-muted-foreground'
                        }`}
                      >
                        <div className="w-10 text-right select-none pr-3 border-r border-border/10 text-muted-foreground/40">
                          {line.newLineNum ?? ''}
                        </div>
                        <div className="flex-1 px-4 whitespace-pre truncate">
                          {line.content}
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 px-6 py-4 border-t border-border/80 bg-card/65 backdrop-blur-md">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-2xl border border-border text-xs font-semibold hover:bg-muted transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={handleApply}
            disabled={applying || Boolean(checkpointId)}
            className="flex items-center gap-1.5 px-5 py-2 rounded-2xl bg-foreground text-background text-xs font-semibold hover:opacity-90 transition disabled:opacity-50 cursor-pointer"
          >
            <Check className="h-4 w-4" />
            {applying ? 'Applying...' : 'Confirm & Apply'}
          </button>
          {checkpointId && (
            <button
              onClick={() => void handleRollback()}
              disabled={rollingBack}
              className="flex items-center gap-1.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-5 py-2 text-xs font-semibold text-amber-600 transition hover:bg-amber-500/15 disabled:opacity-50 dark:text-amber-300 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              {rollingBack ? 'Restoring...' : 'Rollback'}
            </button>
          )}
        </div>

      </div>
    </div>
  );
}
