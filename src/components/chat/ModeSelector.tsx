'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Code,
  Bug,
  HelpCircle,
  Database,
  Building,
  Terminal,
  ChevronDown,
  Sparkles,
  Check,
} from 'lucide-react';
import type { AssistantMode } from '@/types/ai';

interface ModeSelectorProps {
  activeMode: AssistantMode;
  onChange: (mode: AssistantMode) => void;
}

const MODES: {
  id: AssistantMode;
  label: string;
  desc: string;
  icon: React.ReactNode;
  badgeColor: string;
}[] = [
  {
    id: 'general',
    label: 'General Assistant',
    desc: 'Intelligent intent routing & multi-turn dialog',
    icon: <Terminal className="h-4 w-4 text-zinc-400" />,
    badgeColor: 'bg-zinc-500/15 text-zinc-300 border-zinc-500/30',
  },
  {
    id: 'code',
    label: 'Code Generator',
    desc: 'Generate clean production code & full implementations',
    icon: <Code className="h-4 w-4 text-blue-400" />,
    badgeColor: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  },
  {
    id: 'debug',
    label: 'Debugger & Diagnostics',
    desc: 'Find root causes, fix errors & trace bugs',
    icon: <Bug className="h-4 w-4 text-red-400" />,
    badgeColor: 'bg-red-500/15 text-red-300 border-red-500/30',
  },
  {
    id: 'explain',
    label: 'Code Explainer',
    desc: 'Analyze algorithms & syntax step-by-step',
    icon: <HelpCircle className="h-4 w-4 text-emerald-400" />,
    badgeColor: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  },
  {
    id: 'sql',
    label: 'SQL & Database',
    desc: 'Generate schemas, queries & database migrations',
    icon: <Database className="h-4 w-4 text-purple-400" />,
    badgeColor: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
  },
  {
    id: 'architecture',
    label: 'System Architect',
    desc: 'Evaluate tradeoffs, patterns & system design',
    icon: <Building className="h-4 w-4 text-pink-400" />,
    badgeColor: 'bg-pink-500/15 text-pink-300 border-pink-500/30',
  },
];

export function ModeSelector({ activeMode, onChange }: ModeSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const currentModeObj = MODES.find((m) => m.id === activeMode) || MODES[0];

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative select-none" ref={dropdownRef}>
      {/* Dropdown Toggle Pill */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex items-center gap-2 px-3.5 py-2 rounded-xl border border-border bg-card hover:bg-secondary text-foreground text-xs font-semibold shadow-sm transition-all duration-200 cursor-pointer active:scale-95"
      >
        <span className="flex items-center gap-2">
          {currentModeObj.icon}
          <span>{currentModeObj.label}</span>
        </span>
        <ChevronDown className={`h-3.5 w-3.5 text-muted-foreground transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* Dropdown Options Menu */}
      {isOpen && (
        <div className="absolute left-0 mt-2 w-72 rounded-2xl border border-border bg-card shadow-2xl p-1.5 z-60 animate-in fade-in zoom-in-95 duration-150">
          <div className="px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground border-b border-border/50 mb-1 flex items-center gap-1.5">
            <Sparkles className="h-3 w-3 text-primary" />
            <span>Select AI Mode</span>
          </div>

          <div className="space-y-0.5">
            {MODES.map((m) => {
              const isSelected = activeMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    onChange(m.id);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-start gap-3 p-2.5 rounded-xl transition-all text-left cursor-pointer ${
                    isSelected
                      ? 'bg-primary/10 text-foreground border border-primary/20 shadow-xs'
                      : 'hover:bg-secondary/70 text-muted-foreground hover:text-foreground border border-transparent'
                  }`}
                >
                  <div className="p-1.5 rounded-lg bg-background border border-border shrink-0 mt-0.5">
                    {m.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold text-foreground truncate">{m.label}</span>
                      {isSelected && <Check className="h-3.5 w-3.5 text-primary shrink-0" />}
                    </div>
                    <p className="text-[11px] text-muted-foreground leading-tight mt-0.5 line-clamp-1">
                      {m.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
