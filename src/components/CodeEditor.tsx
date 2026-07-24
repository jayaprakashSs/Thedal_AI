'use client';

import * as React from 'react';
import { Check, Copy } from 'lucide-react';
import { type UseInViewOptions, useInView } from 'motion/react';
import { useTheme } from '@/components/ThemeProvider';

const cn = (...classes: Array<string | false | null | undefined>) => classes.filter(Boolean).join(' ');

const normalizeLang = (l: string): string => {
  const normalized = (l || '').toLowerCase().trim();
  if (normalized === 'ht' || normalized === 'html') return 'html';
  if (normalized === 'js' || normalized === 'javascript') return 'javascript';
  if (normalized === 'ts' || normalized === 'typescript') return 'typescript';
  if (normalized === 'py' || normalized === 'python') return 'python';
  if (normalized === 'rb' || normalized === 'ruby') return 'ruby';
  if (normalized === 'sh' || normalized === 'bash' || normalized === 'shell') return 'shell';
  if (normalized === 'yml' || normalized === 'yaml') return 'yaml';
  if (normalized === 'md' || normalized === 'markdown') return 'markdown';
  
  const supported = [
    'html', 'css', 'javascript', 'typescript', 'jsx', 'tsx', 'json', 'yaml', 
    'markdown', 'python', 'sql', 'bash', 'shell', 'docker', 'dockerfile', 
    'rust', 'go', 'cpp', 'c', 'java', 'text', 'txt'
  ];
  if (supported.includes(normalized)) return normalized;
  return 'text';
};


interface CopyButtonProps {
  content: string;
  className?: string;
  onCopy?: (content: string) => void;
}

export function CopyButton({
  content,
  className,
  onCopy,
}: CopyButtonProps) {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      onCopy?.(content);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  return (
    <button
      className={cn(
        'h-7 w-7 p-0 flex items-center justify-center rounded-lg border border-border bg-muted/40 hover:bg-muted/80 text-muted-foreground hover:text-foreground transition-all cursor-pointer active:scale-95',
        className
      )}
      onClick={handleCopy}
    >
      {copied ? <Check className="h-3 w-3 text-green-500" /> : <Copy className="h-3 w-3" />}
    </button>
  );
}

export interface CodeEditorProps extends Omit<React.ComponentProps<'div'>, 'children' | 'onCopy'> {
  children: string;
  lang: string;
  themes?: {
    light: string;
    dark: string;
  };
  duration?: number;
  delay?: number;
  header?: boolean;
  dots?: boolean;
  icon?: React.ReactNode;
  cursor?: boolean;
  inView?: boolean;
  inViewMargin?: UseInViewOptions['margin'];
  inViewOnce?: boolean;
  copyButton?: boolean;
  writing?: boolean;
  title?: string;
  onDone?: () => void;
  onCopyContent?: (content: string) => void;
}

export function CodeEditor({
  children: code,
  lang,
  themes = {
    light: 'github-light',
    dark: 'github-dark',
  },
  duration = 3,
  delay = 0,
  className,
  header = true,
  dots = true,
  icon,
  cursor = false,
  inView = false,
  inViewMargin = '0px',
  inViewOnce = true,
  copyButton = true,
  writing = true,
  title,
  onDone,
  onCopyContent,
  ...props
}: CodeEditorProps) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const editorRef = React.useRef<HTMLDivElement>(null);
  const [visibleCode, setVisibleCode] = React.useState('');
  const [highlightedCode, setHighlightedCode] = React.useState('');
  const [isDone, setIsDone] = React.useState(false);

  const inViewResult = useInView(editorRef, {
    once: inViewOnce,
    margin: inViewMargin,
  });
  const isInView = !inView || inViewResult;


  React.useEffect(() => {
    if (!visibleCode.length || !isInView) {
      return;
    }

    const loadHighlightedCode = async () => {
      try {
        const { codeToHtml } = await import('shiki');

        const finalLang = normalizeLang(lang);
        const highlighted = await codeToHtml(visibleCode, {
          lang: finalLang,
          themes: {
            light: themes.light,
            dark: themes.dark,
          },
          defaultColor: isDark ? 'dark' : 'light',
        });

        setHighlightedCode(highlighted);
      } catch (e) {
        console.error(`Language "${lang}" could not be loaded.`, e);
      }
    };

    loadHighlightedCode();
  }, [lang, themes, writing, isInView, duration, delay, visibleCode, isDark]);

  React.useEffect(() => {
    if (!writing) {
      const timeout = setTimeout(() => {
        setVisibleCode(code);
        setIsDone(true);
        onDone?.();
      }, 0);

      return () => clearTimeout(timeout);
    }

    const timeout = setTimeout(() => {
      setVisibleCode('');
      setIsDone(false);
    }, 0);

    return () => clearTimeout(timeout);
  }, [code, writing, onDone]);

  React.useEffect(() => {
    if (!writing) {
      return;
    }

    if (!code.length || !isInView) {
      return;
    }

    const characters = Array.from(code);
    let index = 0;
    const totalDuration = duration * 1000;
    const interval = Math.max(1, totalDuration / characters.length);
    let intervalId: NodeJS.Timeout;

    const timeout = setTimeout(() => {
      intervalId = setInterval(() => {
        if (index < characters.length) {
          setVisibleCode(prev => {
            const currentIndex = index;
            index += 1;
            return prev + characters[currentIndex];
          });
          editorRef.current?.scrollTo({
            top: editorRef.current?.scrollHeight,
            behavior: 'smooth',
          });
        } else {
          clearInterval(intervalId);
          setIsDone(true);
          onDone?.();
        }
      }, interval);
    }, delay * 1000);

    return () => {
      clearTimeout(timeout);
      clearInterval(intervalId);
    };
  }, [code, duration, delay, isInView, writing, onDone]);

  return (
    <div
      className={cn(
        'relative bg-muted/20 w-full border border-border overflow-hidden flex flex-col rounded-xl my-4 shadow-sm',
        className
      )}
      {...props}
    >
      {header ? (
        <div className="bg-muted/40 border-b border-border/75 dark:border-border/50 relative flex flex-row items-center justify-between h-9 px-4">
          {dots && (
            <div className="flex flex-row gap-x-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-red-500/80" />
              <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/80" />
              <div className="w-2.5 h-2.5 rounded-full bg-green-500/80" />
            </div>
          )}

          {title && (
            <div
              className={cn(
                'flex flex-row items-center gap-2',
                dots && 'absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2'
              )}
            >
              {icon && <div className="text-muted-foreground">{icon}</div>}
              <span className="truncate text-muted-foreground text-xs font-semibold">
                {title}
              </span>
            </div>
          )}

          {copyButton ? (
            <CopyButton
              className="ml-auto"
              content={code}
              onCopy={onCopyContent}
            />
          ) : null}
        </div>
      ) : (
        copyButton && (
            <CopyButton
              className="absolute right-2 top-2 z-[2]"
              content={code}
              onCopy={onCopyContent}
            />
        )
      )}
      <div
        className="h-full w-full text-xs p-4 font-mono relative overflow-auto flex-1 max-h-[350px]"
        ref={editorRef}
      >
        <div
          className={cn(
            '[&>pre,_&_code]:!bg-transparent [&>pre,_&_code]:[background:transparent_!important] [&>pre,_&_code]:border-none [&_code]:!text-[12px] [&_code]:leading-relaxed',
            cursor &&
              !isDone &&
              "[&_.line:last-of-type::after]:content-['|'] [&_.line:last-of-type::after]:animate-pulse [&_.line:last-of-type::after]:inline-block [&_.line:last-of-type::after]:w-[1ch] [&_.line:last-of-type::after]:-translate-px"
          )}
          dangerouslySetInnerHTML={{ __html: highlightedCode || `<code>${visibleCode}</code>` }}
        />
      </div>
    </div>
  );
}
