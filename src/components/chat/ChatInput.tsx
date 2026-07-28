'use client';

import React, { useRef, useEffect, useState } from 'react';
import { Send, Square, File, Code, Paperclip, Loader2 } from 'lucide-react';

interface ChatInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onAbort?: () => void;
  disabled?: boolean;
  streaming?: boolean;
  placeholder?: string;
  onAttachFile?: (path: string, content: string) => void;
}

type SearchResult = {
  type: 'file' | 'symbol';
  path: string;
  name: string;
  detail?: string;
  snippet?: string;
};

type ProjectTreeNode = {
  path: string;
  type: 'file' | 'directory';
  children?: ProjectTreeNode[];
};

function collectProjectFiles(node: ProjectTreeNode): string[] {
  if (node.type === 'file') return [node.path];
  return (node.children ?? []).flatMap(collectProjectFiles);
}

export function ChatInput({
  value,
  onChange,
  onSubmit,
  onAbort,
  disabled = false,
  streaming = false,
  placeholder = 'Ask for UI changes, backend implementation, SQL, or analytics help...',
  onAttachFile,
}: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Search Autocomplete state
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [dropdownIndex, setDropdownIndex] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [atIndex, setAtIndex] = useState(-1);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Auto-resize textarea
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = `${Math.min(ta.scrollHeight, 160)}px`;
  }, [value]);

  // Debounced search fetch
  useEffect(() => {
    if (!showDropdown) {
      return;
    }

    const delayDebounceFn = setTimeout(async () => {
      try {
        const res = await fetch(`/api/project/search?q=${encodeURIComponent(searchQuery)}`);
        if (res.ok) {
          const data = await res.json();
          setSearchResults(data.results || []);
        }
      } catch (err) {
        console.error(err);
      }
    }, 150);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery, showDropdown]);

  const handleTextChange = (text: string) => {
    onChange(text);

    const textarea = textareaRef.current;
    if (!textarea) return;

    const selectionEnd = textarea.selectionStart;
    const valueBeforeCursor = text.slice(0, selectionEnd);
    const lastAtIndex = valueBeforeCursor.lastIndexOf('@');

    if (lastAtIndex !== -1) {
      const query = valueBeforeCursor.slice(lastAtIndex + 1);
      // Match query without spaces to avoid triggering on old @ signs
      if (!/\s/.test(query)) {
        setSearchQuery(query);
        setAtIndex(lastAtIndex);
        setShowDropdown(true);
        setDropdownIndex(0);
        return;
      }
    }
    
    setShowDropdown(false);
  };

  const handleSelectResult = async (item: SearchResult) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const selectionEnd = textarea.selectionStart;
    const beforeAt = value.slice(0, atIndex);
    const afterCursor = value.slice(selectionEnd);
    
    const reference = `@${item.path} `;
    const newValue = beforeAt + reference + afterCursor;
    onChange(newValue);

    setShowDropdown(false);
    setSearchResults([]);

    setTimeout(() => {
      textarea.focus();
      const newCursorPos = atIndex + reference.length;
      textarea.setSelectionRange(newCursorPos, newCursorPos);
    }, 0);

    if (onAttachFile) {
      try {
        const res = await fetch(`/api/project/files/content?path=${encodeURIComponent(item.path)}`);
        if (res.ok) {
          const data = await res.json();
          onAttachFile(item.path, data.content);
        }
      } catch (e) {
        console.error(e);
      }
    }
  };

  const handleAttachLocalProject = async () => {
    if (!onAttachFile) return;

    setShowDropdown(false);
    setSearchResults([]);
    try {
      const response = await fetch('/api/project/files');
      if (!response.ok) throw new Error('Unable to read the active project folder.');

      const projectTree = (await response.json()) as ProjectTreeNode;
      const files = collectProjectFiles(projectTree).slice(0, 300);
      const summary = [
        'Active local project folder (the default workspace).',
        'Use this project as the scope for the user request.',
        '',
        'Project files:',
        ...files.map((path) => `- ${path}`),
      ].join('\n');

      onAttachFile('@local', summary);
      onChange(value.replace(/@local[^\s]*/i, '@local '));
    } catch {
      setUploadError('The active local project folder could not be loaded.');
    }
  };

  const handleAttachCodebase = async () => {
    if (!onAttachFile) return;
    setShowDropdown(false);
    setSearchResults([]);
    try {
      const response = await fetch('/api/project/index', { method: 'POST' });
      if (!response.ok) throw new Error('Unable to index the project.');
      const data = await response.json() as { indexed_files: number };
      onAttachFile('@codebase', `@codebase enabled. ${data.indexed_files} project files are indexed. Relevant files will be selected for this request.`);
    } catch {
      setUploadError('The project index could not be created.');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (showDropdown && searchResults.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setDropdownIndex((idx) => (idx + 1) % searchResults.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setDropdownIndex((idx) => (idx - 1 + searchResults.length) % searchResults.length);
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        void handleSelectResult(searchResults[dropdownIndex]);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setShowDropdown(false);
        return;
      }
    }

    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!disabled && !streaming && value.trim()) onSubmit();
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !onAttachFile) return;

    if (file.size > 5 * 1024 * 1024) {
      setUploadError('Choose a file smaller than 5 MB.');
      return;
    }

    setUploading(true);
    setUploadError(null);
    try {
      const content = await file.text();
      onAttachFile(`upload/${file.name}`, content);
    } catch {
      setUploadError('This file could not be read. Please choose a text file.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="relative w-full">
      {/* Search dropdown */}
      {showDropdown && searchQuery.toLowerCase().startsWith('codebase') && onAttachFile && (
        <div className="absolute bottom-full mb-3 left-0 w-full rounded-2xl border border-border bg-card/95 p-2 shadow-2xl z-50">
          <button
            type="button"
            onClick={() => void handleAttachCodebase()}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs text-foreground transition hover:bg-foreground/[0.05] cursor-pointer"
          >
            <Code className="h-4 w-4 text-violet-500" />
            <span>
              <span className="block font-semibold">@codebase — indexed project context</span>
              <span className="block pt-0.5 text-[10px] text-muted-foreground">Index the project and send the files relevant to your question.</span>
            </span>
          </button>
        </div>
      )}

      {showDropdown && searchQuery.toLowerCase().startsWith('local') && onAttachFile && (
        <div className="absolute bottom-full mb-3 left-0 w-full rounded-2xl border border-border bg-card/95 p-2 shadow-2xl z-50">
          <button
            type="button"
            onClick={() => void handleAttachLocalProject()}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs text-foreground transition hover:bg-foreground/[0.05] cursor-pointer"
          >
            <Code className="h-4 w-4 text-amber-500" />
            <span>
              <span className="block font-semibold">@local — active project folder</span>
              <span className="block pt-0.5 text-[10px] text-muted-foreground">Add the default project structure to AI context.</span>
            </span>
          </button>
        </div>
      )}

      {showDropdown && !searchQuery.toLowerCase().startsWith('local') && !searchQuery.toLowerCase().startsWith('codebase') && searchResults.length > 0 && (
        <div className="absolute bottom-full mb-3 left-0 w-full max-h-60 overflow-y-auto rounded-2xl border border-border bg-card/95 backdrop-blur-md shadow-2xl p-2 z-50 flex flex-col gap-0.5">
          {searchResults.map((item, idx) => (
            <button
              key={`${item.type}-${item.path}-${idx}`}
              type="button"
              onClick={() => void handleSelectResult(item)}
              className={`w-full text-left rounded-xl px-3 py-2 text-xs flex items-center justify-between gap-3 cursor-pointer select-none transition-colors ${
                idx === dropdownIndex ? 'bg-foreground/5 text-foreground' : 'text-muted-foreground hover:bg-foreground/[0.02] hover:text-foreground'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                {item.type === 'file' ? (
                  <File className="h-3.5 w-3.5 text-blue-400 flex-shrink-0" />
                ) : (
                  <Code className="h-3.5 w-3.5 text-amber-500 flex-shrink-0" />
                )}
                <span className="font-semibold truncate">{item.name}</span>
                <span className="text-[10px] text-muted-foreground/60 truncate font-mono">
                  {item.detail}
                </span>
              </div>
              {item.type === 'symbol' && item.snippet && (
                <span className="text-[9px] font-mono bg-muted/60 px-1.5 py-0.5 rounded truncate max-w-xs text-muted-foreground/80">
                  {item.snippet}
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {uploadError && (
        <p className="mb-2 text-xs text-red-500" role="alert">{uploadError}</p>
      )}

      <div className="mx-auto w-full max-w-full lg:max-w-[96%] xl:max-w-[92%] 2xl:max-w-[1500px]">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!disabled && !streaming) onSubmit();
          }}
          className="flex items-end gap-3 rounded-3xl border border-border/80 bg-background/95 p-3 sm:p-4 shadow-sm transition focus-within:border-foreground/30 focus-within:ring-4 focus-within:ring-foreground/[0.04]"
        >
          <input
            ref={fileInputRef}
            type="file"
            className="sr-only"
            onChange={(event) => void handleFileUpload(event)}
            aria-label="Upload a file for AI context"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={disabled || streaming || uploading || !onAttachFile}
            className="flex-shrink-0 rounded-2xl p-3 text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            title="Upload a file for AI context"
            aria-label="Upload a file for AI context"
          >
            {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Paperclip className="h-5 w-5" />}
          </button>
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => handleTextChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            rows={1}
            className="flex-1 resize-none bg-transparent text-sm md:text-base text-foreground outline-none placeholder:text-muted-foreground max-h-48 leading-relaxed font-sans py-1"
            aria-label="Chat message input"
          />

          {streaming ? (
            <button
              type="button"
              onClick={onAbort}
              className="flex-shrink-0 rounded-2xl border border-border bg-muted p-3.5 text-foreground transition hover:bg-muted/80 cursor-pointer shadow-sm active:scale-95"
              title="Stop generating"
              aria-label="Stop generation"
            >
              <Square className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!value.trim() || disabled}
              className="flex-shrink-0 rounded-2xl bg-foreground p-3.5 text-background transition hover:opacity-90 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground cursor-pointer shadow-md active:scale-95"
              aria-label="Send message"
            >
              <Send className="h-4 w-4" />
            </button>
          )}
        </form>
        <p className="mt-2.5 px-2 text-[11px] sm:text-xs text-muted-foreground">
          Attach a file with the paperclip, type <span className="font-mono text-foreground/90 font-semibold">@</span> to add a file, <span className="font-mono text-foreground/90 font-semibold">@codebase</span> for indexed project files, or <span className="font-mono text-foreground/90 font-semibold">@local</span> for workspace files.
        </p>
      </div>
    </div>
  );
}
