'use client';

import React, { useRef, useEffect, useState } from 'react';
import { Send, Square, File, Code } from 'lucide-react';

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
  
  // Search Autocomplete state
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [dropdownIndex, setDropdownIndex] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [atIndex, setAtIndex] = useState(-1);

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
      setSearchResults([]);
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

  const handleSelectResult = async (item: any) => {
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

  return (
    <div className="relative w-full">
      {/* Search dropdown */}
      {showDropdown && searchResults.length > 0 && (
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

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!disabled && !streaming) onSubmit();
        }}
        className="flex items-end gap-3 rounded-[26px] border border-border bg-background px-4 py-3"
      >
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => handleTextChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          rows={1}
          className="flex-1 resize-none bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground max-h-40 leading-6 font-sans"
          aria-label="Chat message input"
        />

        {streaming ? (
          <button
            type="button"
            onClick={onAbort}
            className="flex-shrink-0 rounded-2xl border border-border bg-muted p-3 text-foreground transition hover:bg-muted/80 cursor-pointer"
            title="Stop generating"
            aria-label="Stop generation"
          >
            <Square className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={!value.trim() || disabled}
            className="flex-shrink-0 rounded-2xl bg-foreground p-3 text-background transition hover:opacity-90 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground cursor-pointer"
            aria-label="Send message"
          >
            <Send className="h-4 w-4" />
          </button>
        )}
      </form>
    </div>
  );
}
