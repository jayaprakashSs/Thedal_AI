'use client';

import { useState, useCallback } from 'react';
import {
  Zap,
  Play,
  RotateCcw,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
  FileCode2,
  Clipboard,
  ClipboardCheck,
} from 'lucide-react';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type TaskStatus = 'pending' | 'in_progress' | 'done' | 'failed';

interface UpdateTask {
  id: string;
  title: string;
  description: string;
  targetFiles: string;   // JSON-encoded string from backend
  taskOrder: number;
  status: TaskStatus;
  diffApplied?: string | null;
  errorMessage?: string | null;
  retryCount: number;
}

interface FeatureRequest {
  id: string;
  rawInput: string;
  status: string;
  createdAt: string;
  tasks: UpdateTask[];
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function parseFiles(targetFiles: string): string[] {
  try {
    return JSON.parse(targetFiles) as string[];
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function StatusIcon({ status }: { status: TaskStatus }) {
  switch (status) {
    case 'done':
      return <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />;
    case 'failed':
      return <XCircle className="h-4 w-4 text-red-400 shrink-0" />;
    case 'in_progress':
      return <Loader2 className="h-4 w-4 text-amber-400 animate-spin shrink-0" />;
    default:
      return <Clock className="h-4 w-4 text-muted-foreground shrink-0" />;
  }
}

function StatusBadge({ status }: { status: TaskStatus }) {
  const styles: Record<TaskStatus, string> = {
    pending: 'bg-muted/40 text-muted-foreground',
    in_progress: 'bg-amber-500/15 text-amber-400 animate-pulse',
    done: 'bg-emerald-500/15 text-emerald-400',
    failed: 'bg-red-500/15 text-red-400',
  };
  const labels: Record<TaskStatus, string> = {
    pending: 'Pending',
    in_progress: 'Running…',
    done: 'Done',
    failed: 'Failed',
  };
  return (
    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${styles[status]}`}>
      {labels[status]}
    </span>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };
  return (
    <button
      onClick={handleCopy}
      className="p-1 rounded hover:bg-white/10 text-muted-foreground hover:text-foreground transition cursor-pointer"
      title="Copy diff"
    >
      {copied ? <ClipboardCheck className="h-3.5 w-3.5 text-emerald-400" /> : <Clipboard className="h-3.5 w-3.5" />}
    </button>
  );
}

function TaskCard({
  task,
  onRun,
  running,
}: {
  task: UpdateTask;
  onRun: (id: string) => void;
  running: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const files = parseFiles(task.targetFiles);

  return (
    <div
      className={`rounded-lg border transition-all ${
        task.status === 'done'
          ? 'border-emerald-500/30 bg-emerald-500/5'
          : task.status === 'failed'
          ? 'border-red-500/30 bg-red-500/5'
          : task.status === 'in_progress'
          ? 'border-amber-500/30 bg-amber-500/5'
          : 'border-border/50 bg-card/30'
      }`}
    >
      {/* Card header row */}
      <div className="flex items-center gap-2 px-3 py-2.5">
        <StatusIcon status={task.status} />

        <button
          onClick={() => setExpanded((v) => !v)}
          className="flex-1 min-w-0 flex items-center gap-1.5 text-left cursor-pointer"
        >
          <span className="text-xs font-semibold truncate flex-1">{task.title}</span>
          {expanded ? (
            <ChevronDown className="h-3 w-3 text-muted-foreground shrink-0" />
          ) : (
            <ChevronRight className="h-3 w-3 text-muted-foreground shrink-0" />
          )}
        </button>

        <StatusBadge status={task.status} />

        {task.status !== 'in_progress' && task.status !== 'done' && (
          <button
            onClick={() => onRun(task.id)}
            disabled={running}
            className="ml-1 p-1.5 rounded-md bg-indigo-600/80 hover:bg-indigo-600 text-white transition disabled:opacity-40 cursor-pointer"
            title="Run this task"
          >
            <Play className="h-3 w-3" />
          </button>
        )}
        {task.status === 'failed' && (
          <button
            onClick={() => onRun(task.id)}
            disabled={running}
            className="ml-1 p-1.5 rounded-md bg-amber-600/80 hover:bg-amber-600 text-white transition disabled:opacity-40 cursor-pointer"
            title="Retry this task"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        )}
      </div>

      {/* Expanded details */}
      {expanded && (
        <div className="px-3 pb-3 space-y-2 border-t border-border/30 pt-2">
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            {task.description}
          </p>

          {files.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {files.map((f) => (
                <span
                  key={f}
                  className="flex items-center gap-1 text-[9px] font-mono px-1.5 py-0.5 rounded bg-muted/30 text-muted-foreground"
                >
                  <FileCode2 className="h-2.5 w-2.5" />
                  {f.split('/').pop()}
                </span>
              ))}
            </div>
          )}

          {task.errorMessage && (
            <p className="text-[10px] text-red-400 bg-red-500/10 rounded p-2">
              ⚠ {task.errorMessage}
            </p>
          )}

          {task.diffApplied && (
            <div className="relative">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-bold text-emerald-400">Generated Diff</span>
                <CopyButton text={task.diffApplied} />
              </div>
              <pre className="text-[9px] font-mono bg-black/40 rounded p-2 overflow-auto max-h-40 leading-relaxed whitespace-pre-wrap break-all">
                {task.diffApplied}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main panel
// ---------------------------------------------------------------------------

export default function UpdateOrchestratorPanel() {
  const [rawInput, setRawInput] = useState('');
  const [featureRequest, setFeatureRequest] = useState<FeatureRequest | null>(null);
  const [parsing, setParsing] = useState(false);
  const [runningTaskId, setRunningTaskId] = useState<string | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);

  // ── Parse ──────────────────────────────────────────────────────────────────

  const handleParse = useCallback(async () => {
    if (!rawInput.trim()) return;
    setParsing(true);
    setParseError(null);
    setFeatureRequest(null);

    try {
      const res = await fetch('/api/requirements/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ raw_text: rawInput }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: 'Unknown error' }));
        throw new Error(err.detail ?? 'Parse failed');
      }

      const data: FeatureRequest = await res.json();
      setFeatureRequest(data);
    } catch (err) {
      setParseError(err instanceof Error ? err.message : String(err));
    } finally {
      setParsing(false);
    }
  }, [rawInput]);

  // ── Execute single task ────────────────────────────────────────────────────

  const runTask = useCallback(async (taskId: string) => {
    if (runningTaskId) return;
    setRunningTaskId(taskId);

    // Optimistically mark as in_progress
    setFeatureRequest((prev) =>
      prev
        ? {
            ...prev,
            tasks: prev.tasks.map((t) =>
              t.id === taskId ? { ...t, status: 'in_progress' as TaskStatus } : t
            ),
          }
        : prev
    );

    try {
      const res = await fetch(`/api/requirements/execute/${taskId}`, {
        method: 'POST',
      });
      const result = await res.json();

      setFeatureRequest((prev) =>
        prev
          ? {
              ...prev,
              tasks: prev.tasks.map((t) =>
                t.id === taskId
                  ? {
                      ...t,
                      status: result.status as TaskStatus,
                      diffApplied: result.diff ?? t.diffApplied,
                      errorMessage: result.error ?? null,
                    }
                  : t
              ),
            }
          : prev
      );
    } catch (err) {
      setFeatureRequest((prev) =>
        prev
          ? {
              ...prev,
              tasks: prev.tasks.map((t) =>
                t.id === taskId
                  ? { ...t, status: 'failed' as TaskStatus, errorMessage: String(err) }
                  : t
              ),
            }
          : prev
      );
    } finally {
      setRunningTaskId(null);
    }
  }, [runningTaskId]);

  // ── Run All (sequential) ───────────────────────────────────────────────────

  const runAll = useCallback(async () => {
    if (!featureRequest || runningTaskId) return;
    const pending = featureRequest.tasks.filter(
      (t) => t.status === 'pending' || t.status === 'failed'
    );
    for (const t of pending) {
      await runTask(t.id);
    }
  }, [featureRequest, runningTaskId, runTask]);

  // ── Progress summary ───────────────────────────────────────────────────────

  const doneTasks = featureRequest?.tasks.filter((t) => t.status === 'done').length ?? 0;
  const totalTasks = featureRequest?.tasks.length ?? 0;
  const allDone = totalTasks > 0 && doneTasks === totalTasks;

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Header */}
      <div className="px-4 pt-4 pb-3 border-b border-border/40 shrink-0">
        <div className="flex items-center gap-2 mb-1">
          <Zap className="h-4 w-4 text-indigo-400" />
          <h3 className="text-sm font-bold tracking-tight">Feature Orchestrator</h3>
        </div>
        <p className="text-[10px] text-muted-foreground leading-relaxed">
          Paste your requirements below. The AI will parse them into tasks and generate implementation diffs one by one.
        </p>
      </div>

      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 min-h-0">

        {/* Input area */}
        {!featureRequest && (
          <div className="space-y-2">
            <textarea
              id="orchestrator-raw-input"
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
              placeholder={`Example:\n1. Add new export button in dashboard that calls /api/export\n2. Fix logout to clear JWT cookie server-side and reset client auth state\n3. Add dark mode toggle to settings page\n4. Create usage analytics chart on dashboard\n5. Add rate limiting header display in the chat UI`}
              className="w-full h-36 resize-none rounded-lg bg-black/20 border border-border/50 p-3 text-[11px] font-mono text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition"
            />

            {parseError && (
              <p className="text-[10px] text-red-400 bg-red-500/10 rounded p-2">
                ⚠ {parseError}
              </p>
            )}

            <button
              id="orchestrator-parse-btn"
              onClick={handleParse}
              disabled={parsing || !rawInput.trim()}
              className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition disabled:opacity-40 cursor-pointer"
            >
              {parsing ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Parsing…
                </>
              ) : (
                <>
                  <Zap className="h-3.5 w-3.5" />
                  Parse Requirements
                </>
              )}
            </button>
          </div>
        )}

        {/* Task list */}
        {featureRequest && (
          <div className="space-y-2">
            {/* Progress bar */}
            <div className="flex items-center justify-between text-[10px] text-muted-foreground mb-1">
              <span>
                {doneTasks} / {totalTasks} tasks complete
              </span>
              {allDone && (
                <span className="text-emerald-400 font-bold">✓ All done!</span>
              )}
            </div>
            <div className="w-full h-1.5 rounded-full bg-muted/30 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-500"
                style={{ width: `${totalTasks > 0 ? (doneTasks / totalTasks) * 100 : 0}%` }}
              />
            </div>

            {/* Control buttons */}
            <div className="flex gap-2 pt-1">
              <button
                id="orchestrator-run-all-btn"
                onClick={runAll}
                disabled={!!runningTaskId || allDone}
                className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-emerald-600/80 hover:bg-emerald-600 text-white text-xs font-semibold transition disabled:opacity-40 cursor-pointer"
              >
                <Play className="h-3 w-3" />
                Run All
              </button>
              <button
                onClick={() => { setFeatureRequest(null); setRawInput(''); }}
                className="px-3 py-1.5 rounded-lg border border-border/50 text-muted-foreground hover:text-foreground text-xs font-semibold transition cursor-pointer"
                title="Start over"
              >
                Reset
              </button>
            </div>

            {/* Task cards */}
            {featureRequest.tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                onRun={runTask}
                running={!!runningTaskId}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
