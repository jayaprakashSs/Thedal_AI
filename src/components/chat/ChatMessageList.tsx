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
// Markdown-rendered message content with responsive formatting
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
    <div className="relative group/code my-4 w-full overflow-hidden">
      <CodeEditor lang={lang} title={`${lang.toUpperCase()} Block`} writing={false}>
        {code}
      </CodeEditor>
      <div className="absolute right-4 top-2 flex items-center gap-2 opacity-0 group-hover/code:opacity-100 transition-opacity">
        {targetPath && (
          <button
            type="button"
            onClick={handleOpenDiff}
            disabled={loadingDiff}
            className="h-7 flex items-center gap-1.5 px-3 rounded-lg border border-border bg-card/95 text-[11px] font-bold text-muted-foreground hover:text-foreground shadow-sm transition-all disabled:opacity-50 cursor-pointer active:scale-95 select-none"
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
          className="h-7 flex items-center gap-1.5 px-3 rounded-lg border border-border bg-card/95 text-[11px] font-bold text-muted-foreground hover:text-foreground shadow-sm transition-all disabled:opacity-50 cursor-pointer active:scale-95 select-none"
        >
          {saved ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-500" />
              Saved
            </>
          ) : (
            <>
              <Save className="h-3.5 w-3.5" />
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
          onConfirmApply={() => {}}
        />
      )}
    </div>
  );
}

function MarkdownContent({ content }: { content: string }) {
  return (
    <div className="w-full min-w-0 overflow-hidden prose dark:prose-invert max-w-none text-sm md:text-base leading-relaxed">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          code({ className, children, ...props }) {
            const isInline = !className;
            const match = /language-(\w+)/.exec(className || '');
            const lang = match?.[1] ?? 'text';
            const code = String(children).replace(/\n$/, '');

            if (isInline) {
              return (
                <code
                  className="rounded-md bg-muted/80 px-2 py-0.5 font-mono text-xs font-semibold text-foreground border border-border/40"
                  {...props}
                >
                  {children}
                </code>
              );
            }

            return <CodeBlockWithSave code={code} lang={lang} />;
          },

          table({ children }) {
            return (
              <div className="my-4 w-full overflow-x-auto rounded-2xl border border-border/80 bg-card/50 shadow-sm p-1">
                <table className="w-full border-collapse text-sm md:text-base text-left">{children}</table>
              </div>
            );
          },
          th({ children }) {
            return (
              <th className="border-b border-border bg-muted/40 px-4 py-3.5 text-xs md:text-sm font-bold uppercase tracking-wider text-muted-foreground">
                {children}
              </th>
            );
          },
          td({ children }) {
            return (
              <td className="border-b border-border/40 px-4 py-3.5 text-foreground text-sm md:text-base font-normal">
                {children}
              </td>
            );
          },
          p({ children }) {
            return <p className="mb-4 last:mb-0 leading-relaxed text-sm md:text-base text-foreground/90">{children}</p>;
          },
          ul({ children }) {
            return <ul className="mb-4 ml-6 list-disc space-y-2 text-sm md:text-base text-foreground/90">{children}</ul>;
          },
          ol({ children }) {
            return <ol className="mb-4 ml-6 list-decimal space-y-2 text-sm md:text-base text-foreground/90">{children}</ol>;
          },
          li({ children }) {
            return <li className="leading-relaxed">{children}</li>;
          },
          h1({ children }) { return <h1 className="mt-6 mb-4 text-2xl md:text-3xl font-bold tracking-tight text-foreground">{children}</h1>; },
          h2({ children }) { return <h2 className="mt-5 mb-3 text-xl md:text-2xl font-bold tracking-tight text-foreground">{children}</h2>; },
          h3({ children }) { return <h3 className="mt-4 mb-2.5 text-lg md:text-xl font-semibold tracking-tight text-foreground">{children}</h3>; },
          blockquote({ children }) {
            return (
              <blockquote className="my-4 border-l-4 border-foreground/30 bg-muted/30 py-2.5 px-4 rounded-r-xl text-muted-foreground italic">
                {children}
              </blockquote>
            );
          },
          strong({ children }) { return <strong className="font-bold text-foreground">{children}</strong>; },
          em({ children }) { return <em className="italic">{children}</em>; },
          a({ href, children }) {
            return (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-500 font-medium underline underline-offset-4 hover:text-blue-400 transition-colors"
              >
                {children}
              </a>
            );
          },
          hr() { return <hr className="my-6 border-border/80" />; },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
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
      className="mt-4 inline-flex items-center gap-2 rounded-xl border border-border bg-background/80 px-3 py-1.5 text-xs font-semibold text-muted-foreground transition hover:text-foreground hover:bg-muted cursor-pointer shadow-sm active:scale-95 select-none"
      title="Copy AI response"
    >
      {copied ? <ClipboardCheck className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
      <span>{copied ? 'Copied to clipboard' : 'Copy response'}</span>
    </button>
  );
}

// ---------------------------------------------------------------------------
// Streaming indicator bubble
// ---------------------------------------------------------------------------

function StreamingBubble({ content }: { content: string }) {
  return (
    <div className="flex w-full justify-start">
      <div className="flex gap-4 w-full max-w-full lg:max-w-[96%] xl:max-w-[92%] 2xl:max-w-[90%] rounded-3xl border border-border bg-card/95 shadow-sm p-4 sm:p-5 md:p-6 lg:p-7">
        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-2xl bg-foreground text-background shadow-md">
          <span className="text-lg font-extrabold">Ω</span>
        </div>
        <div className="min-w-0 flex-1 text-sm md:text-base leading-relaxed text-foreground">
          {content ? (
            <MarkdownContent content={content} />
          ) : (
            <div className="flex items-center gap-3 text-muted-foreground font-medium py-1">
              <span>Thedal AI is processing</span>
              <span className="flex gap-1.5">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className="h-2 w-2 rounded-full bg-foreground/60 animate-bounce"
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
    <div className="mx-auto w-full max-w-full lg:max-w-[96%] xl:max-w-[92%] 2xl:max-w-[1500px] space-y-6 pb-6">
      {messages.map((message, index) => (
        <div
          key={`${message.role}-${index}`}
          className={`flex w-full ${
            message.role === 'assistant' ? 'justify-start' : 'justify-end'
          }`}
        >
          <div
            className={`flex gap-3.5 sm:gap-4 md:gap-5 w-full ${
              message.role === 'assistant'
                ? 'max-w-full lg:max-w-[96%] xl:max-w-[92%] 2xl:max-w-[90%] flex-row border border-border bg-card/90 shadow-sm rounded-3xl p-4 sm:p-5 md:p-6 lg:p-7'
                : 'max-w-[92%] sm:max-w-[85%] lg:max-w-[80%] flex-row-reverse border border-foreground/10 bg-foreground/[0.05] rounded-3xl p-4 sm:p-5'
            }`}
          >
            <div
              className={`flex h-9 w-9 sm:h-10 sm:w-10 flex-shrink-0 items-center justify-center rounded-2xl shadow-sm ${
                message.role === 'assistant'
                  ? 'bg-foreground text-background font-bold text-base sm:text-lg'
                  : 'bg-background text-foreground'
              }`}
            >
              {message.role === 'assistant' ? (
                <span>Ω</span>
              ) : (
                <User className="h-4 w-4 sm:h-5 sm:w-5" />
              )}
            </div>
            <div className="min-w-0 flex-1 text-sm md:text-base text-foreground">
              {message.role === 'assistant' ? (
                <>
                  <MarkdownContent content={message.content} />
                  <CopyResponseButton content={message.content} />
                </>
              ) : (
                <p className="whitespace-pre-wrap leading-relaxed font-sans">{message.content}</p>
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
