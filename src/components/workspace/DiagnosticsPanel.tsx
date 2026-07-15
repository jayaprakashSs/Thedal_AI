'use client';

import React, { useEffect, useState } from 'react';
import { ShieldCheck, ShieldAlert, Activity, FileText } from 'lucide-react';
import { Spinner } from '@/components/ui/Spinner';
import type { ProjectHealthResponse } from '@/types/project';

export function DiagnosticsPanel({ onExplainError }: { onExplainError?: (errorText: string) => void }) {
  const [report, setReport] = useState<ProjectHealthResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [terminalError, setTerminalError] = useState('');

  const runDiagnostics = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/project/analyze', { method: 'POST' });
      if (res.ok) {
        setReport(await res.json());
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timeout = setTimeout(() => {
      void runDiagnostics();
    }, 0);
    return () => clearTimeout(timeout);
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-12 space-y-3">
        <Spinner size="sm" />
        <p className="text-[10px] text-muted-foreground animate-pulse">Scanning repository structure...</p>
      </div>
    );
  }

  if (!report) return null;

  const { issues, stats } = report;

  return (
    <div className="h-full overflow-y-auto px-4 py-3 space-y-4">
      {/* Overview Stats */}
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-xl border border-border bg-card/40 p-2.5 space-y-1">
          <span className="text-[9px] uppercase font-bold text-muted-foreground tracking-wider block">Total LOC</span>
          <span className="text-sm font-bold text-foreground">{new Intl.NumberFormat('en-US').format(stats.loc)}</span>
        </div>
        <div className="rounded-xl border border-border bg-card/40 p-2.5 space-y-1">
          <span className="text-[9px] uppercase font-bold text-muted-foreground tracking-wider block">Active Files</span>
          <span className="text-sm font-bold text-foreground">{stats.totalFiles}</span>
        </div>
      </div>

      {/* Terminal Traceback Explainer */}
      <div className="rounded-2xl border border-border bg-card/40 p-3 space-y-2">
        <h4 className="text-xs font-semibold text-foreground flex items-center gap-1.5">
          <Activity className="h-3.5 w-3.5 text-zinc-500" />
          Command & Log Explainer
        </h4>
        <textarea
          value={terminalError}
          onChange={(e) => setTerminalError(e.target.value)}
          placeholder="Paste compiler tracebacks, shell errors, or log messages..."
          rows={3}
          className="w-full text-[10px] font-mono p-2 rounded-xl border border-border bg-background/50 text-foreground placeholder:text-muted-foreground outline-none resize-none leading-relaxed"
        />
        <button
          onClick={() => {
            if (terminalError.trim() && onExplainError) {
              onExplainError(terminalError);
              setTerminalError('');
            }
          }}
          disabled={!terminalError.trim()}
          className="w-full text-center py-2 text-[10px] font-bold uppercase tracking-wider text-background bg-foreground hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition cursor-pointer"
        >
          Explain & Fix Error
        </button>
      </div>

      {/* Issues list */}
      <div className="space-y-2">
        <h4 className="text-xs font-semibold text-foreground flex items-center gap-1.5 mb-2">
          <Activity className="h-3.5 w-3.5 text-zinc-500" />
          Health Issues ({issues.length})
        </h4>

        {issues.length === 0 ? (
          <div className="rounded-2xl border border-emerald-500/10 bg-emerald-500/5 p-4 text-center space-y-2">
            <ShieldCheck className="h-6 w-6 text-emerald-500 mx-auto" />
            <h5 className="text-xs font-semibold text-emerald-400">All Checks Passed</h5>
            <p className="text-[10px] text-muted-foreground leading-relaxed">
              No configuration anomalies or outdated Next.js conventions detected in the workspace root.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {issues.map((issue, idx) => (
              <div
                key={idx}
                className={`rounded-2xl border p-3 flex gap-3 items-start ${
                  issue.severity === 'high'
                    ? 'border-red-500/20 bg-red-500/5'
                    : 'border-amber-500/20 bg-amber-500/5'
                }`}
              >
                <ShieldAlert
                  className={`h-4 w-4 mt-0.5 flex-shrink-0 ${
                    issue.severity === 'high' ? 'text-red-400' : 'text-amber-400'
                  }`}
                />
                <div className="space-y-1 min-w-0 flex-1">
                  <span
                    className={`text-[9px] uppercase font-extrabold px-1.5 py-0.5 rounded ${
                      issue.severity === 'high'
                        ? 'bg-red-500/10 text-red-400'
                        : 'bg-amber-500/10 text-amber-400'
                    }`}
                  >
                    {issue.category}
                  </span>
                  <p className="text-xs font-semibold text-foreground leading-relaxed">
                    {issue.message}
                  </p>
                  {issue.file && (
                    <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground bg-muted/40 px-2 py-0.5 rounded-lg font-mono">
                      <FileText className="h-3 w-3" />
                      {issue.file}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <button
        onClick={runDiagnostics}
        className="w-full text-center py-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground border border-border bg-card/65 rounded-xl transition cursor-pointer"
      >
        Re-scan Repository
      </button>
    </div>
  );
}
