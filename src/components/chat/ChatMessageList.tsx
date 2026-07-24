'use client';

import React, { useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { User, Save, Check, GitCompare, Copy, ClipboardCheck } from 'lucide-react';
import { CodeEditor } from '@/components/CodeEditor';
import { useToast } from '@/components/ui/ToastProvider';
import { DiffPreviewPanel } from '@/components/workspace/DiffPreviewPanel';
import type { ChatMessage } from '@/types/ai';

// ---------------------------------------------------------------------------
// Markdown-rendered message content
// ---------------------------------------------------------------------------

function CodeBlockWithSave({ code, lang }: { code: string; lang: string }) {
  const { success: toastSuccess, error: toastError } = useToast();
  const [saving, setSaving] = React.useState(false);
  const [saved, setSaved] = React.useState(false);
  const [diffOpen, setDiffOpen] = React.useState(false);
  const [originalContent, setOriginalContent] = React.useState('');
  const [loadingDiff, setLoadingDiff] = React.useState(false);

  const targetPath = React.useMemo(() => {
    const firstLine = code.split('\n')[0].trim();
    const match = /^(?:\/\/\s*target:|#\s*target:|\/\*\s*target:|<!--\s*target:)\s*([^\s\*]+)/i.exec(firstLine);
    if (match && match[1]) {
      return match[1].replace(/\*\/|-->$/, '').trim();
    }
    return null;
  }, [code]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/workspace/snippets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: `Code block (${lang})`,
          code,
          language: lang,
        }),
      });
      if (res.ok) {
        setSaved(true);
        toastSuccess('Snippet saved to workspace.');
      } else {
        toastError('Failed to save snippet.');
      }
    } catch {
      toastError('Failed to save snippet.');
    } finally {
      setSaving(false);
    }
  };

  const handleOpenDiff = async () => {
    if (!targetPath) return;
    setLoadingDiff(true);
    try {
      const res = await fetch(`/api/project/files/content?path=${encodeURIComponent(targetPath)}`);
      if (res.ok) {
        const data = await res.json();
        setOriginalContent(data.content || '');
      } else if (res.status === 404) {
        setOriginalContent('');
      } else {
        toastError('Could not load current file content.');
        return;
      }
      setDiffOpen(true);
    } catch {
      toastError('Could not connect to workspace file system.');
    } finally {
      setLoadingDiff(false);
    }
  };

  return (
    <div className="relative group/code">
      <CodeEditor lang={lang} title={`${lang.toUpperCase()} Block`} writing={false}>
        {code}
      </CodeEditor>
      <div className="absolute right-4 top-1.5 flex items-center gap-2 opacity-0 group-hover/code:opacity-100 transition-opacity">
        {targetPath && (
          <button
            type="button"
            onClick={handleOpenDiff}
            disabled={loadingDiff}
            className="h-7 flex items-center gap-1.5 px-2.5 rounded-lg border border-border bg-card/90 text-[10px] font-bold text-muted-foreground hover:text-foreground transition-all disabled:opacity-50 cursor-pointer active:scale-95 select-none"
            title={`Compare changes with ${targetPath}`}
          >
            <GitCompare className="h-3.5 w-3.5 text-amber-500" />
            {loadingDiff ? 'Comparing...' : 'Diff & Apply'}
          </button>
        )}
        <button
          type="button"
          onClick={handleSave}
          disabled={saved || saving}
          className="h-7 flex items-center gap-1.5 px-2.5 rounded-lg border border-border bg-card/90 text-[10px] font-bold text-muted-foreground hover:text-foreground transition-all disabled:opacity-50 cursor-pointer active:scale-95 select-none"
        >
          {saved ? (
            <>
              <Check className="h-3 w-3 text-emerald-500" />
              Saved
            </>
          ) : (
            <>
              <Save className="h-3 w-3" />
              Save Snippet
            </>
          )}
        </button>
      </div>

      {targetPath && (
        <DiffPreviewPanel
          isOpen={diffOpen}
          onClose={() => setDiffOpen(false)}
          path={targetPath}
          originalContent={originalContent}
          modifiedContent={code}
          onConfirmApply={() => {
            // refresh or handle post-apply triggers
          }}
        />
      )}
    </div>
  );
}

function MarkdownContent({ content }: { content: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        // Code blocks → CodeEditor (syntax-highlighted)
        code({ className, children, ...props }) {
          const isInline = !className;
          const match = /language-(\w+)/.exec(className || '');
          const lang = match?.[1] ?? 'text';
          const code = String(children).replace(/\n$/, '');

          if (isInline) {
            return (
              <code
                className="rounded bg-muted/60 px-1.5 py-0.5 font-mono text-[11px] text-foreground"
                {...props}
              >
                {children}
              </code>
            );
          }

          return <CodeBlockWithSave code={code} lang={lang} />;
        },

        // Tables
        table({ children }) {
          return (
            <div className="my-3 overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-sm">{children}</table>
            </div>
          );
        },
        th({ children }) {
          return (
            <th className="border-b border-border bg-muted/30 px-4 py-2 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {children}
            </th>
          );
        },
        td({ children }) {
          return (
            <td className="border-b border-border/50 px-4 py-2 text-foreground">
              {children}
            </td>
          );
        },
        // Paragraphs
        p({ children }) {
          return <p className="mb-3 last:mb-0 leading-7">{children}</p>;
        },
        // Lists
        ul({ children }) {
          return <ul className="mb-3 ml-4 list-disc space-y-1">{children}</ul>;
        },
        ol({ children }) {
          return <ol className="mb-3 ml-4 list-decimal space-y-1">{children}</ol>;
        },
        li({ children }) {
          return <li className="text-sm leading-6">{children}</li>;
        },
        // Headings
        h1({ children }) { return <h1 className="mb-3 text-lg font-semibold">{children}</h1>; },
        h2({ children }) { return <h2 className="mb-2 text-base font-semibold">{children}</h2>; },
        h3({ children }) { return <h3 className="mb-2 text-sm font-semibold">{children}</h3>; },
        // Blockquote
        blockquote({ children }) {
          return (
            <blockquote className="my-3 border-l-2 border-foreground/20 pl-4 text-muted-foreground italic">
              {children}
            </blockquote>
          );
        },
        // Strong / em
        strong({ children }) { return <strong className="font-semibold">{children}</strong>; },
        em({ children }) { return <em className="italic">{children}</em>; },
        // Links — open in new tab, safe
        a({ href, children }) {
          return (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-400 underline hover:text-blue-300 transition-colors"
            >
              {children}
            </a>
          );
        },
        // Horizontal rule
        hr() { return <hr className="my-4 border-border" />; },
      }}
    >
      {content}
    </ReactMarkdown>
  );
}

function CopyResponseButton({ content }: { content: string }) {
  const { success: toastSuccess, error: toastError } = useToast();
  const [copied, setCopied] = React.useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      toastSuccess('AI response copied.');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toastError('Could not copy the AI response.');
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-border bg-background/70 px-2.5 py-1.5 text-[11px] font-semibold text-muted-foreground transition hover:text-foreground hover:bg-muted cursor-pointer"
      title="Copy AI response"
    >
      {copied ? <ClipboardCheck className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? 'Copied' : 'Copy response'}
    </button>
  );
}

// ---------------------------------------------------------------------------
// Streaming skeleton
// ---------------------------------------------------------------------------

function StreamingBubble({ content }: { content: string }) {
  return (
    <div className="flex w-full justify-start">
      <div className="flex gap-4 max-w-[85%] rounded-3xl border border-border bg-card/90 p-5">
        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-2xl bg-foreground text-background">
          <span className="text-base font-bold">Ω</span>
        </div>
        <div className="min-w-0 flex-1 text-sm leading-7 text-foreground">
          {content ? (
            <MarkdownContent content={content} />
          ) : (
            <div className="flex items-center gap-2 text-muted-foreground">
              <span>Thedal AI is thinking</span>
              <span className="flex gap-1">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-bounce"
                    style={{ animationDelay: `${i * 150}ms` }}
                  />
                ))}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Message list
// ---------------------------------------------------------------------------

interface ChatMessageListProps {
  messages: ChatMessage[];
  streaming: boolean;
  streamingContent: string;
}

export function ChatMessageList({
  messages,
  streaming,
  streamingContent,
}: ChatMessageListProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streaming, streamingContent]);

  return (
    <div className="mx-auto max-w-4xl space-y-5 pb-4">
      {messages.map((message, index) => (
        <div
          key={`${message.role}-${index}`}
          className={`flex w-full ${
            message.role === 'assistant' ? 'justify-start' : 'justify-end'
          }`}
        >
          <div
            className={`flex gap-3.5 max-w-[82%] rounded-2xl border p-4 md:p-5 ${
              message.role === 'assistant'
                ? 'flex-row border-border bg-card/90 shadow-sm'
                : 'flex-row-reverse border-foreground/10 bg-foreground/[0.05]'
            }`}
          >
            <div
              className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl ${
                message.role === 'assistant'
                  ? 'bg-foreground text-background'
                  : 'bg-background text-foreground'
              }`}
            >
              {message.role === 'assistant' ? (
                <span className="text-base font-bold">Ω</span>
              ) : (
                <User className="h-4 w-4" />
              )}
            </div>
            <div className="min-w-0 flex-1 text-sm text-foreground">
              {message.role === 'assistant' ? (
                <>
                  <MarkdownContent content={message.content} />
                  <CopyResponseButton content={message.content} />
                </>
              ) : (
                <p className="whitespace-pre-wrap leading-7">{message.content}</p>
              )}
            </div>
          </div>
        </div>
      ))}

      {streaming && <StreamingBubble content={streamingContent} />}

      <div ref={bottomRef} />
    </div>
  );
}
