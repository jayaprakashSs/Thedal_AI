'use client';

import React from 'react';
import {
  Code,
  Bug,
  HelpCircle,
  Database,
  Building,
  Terminal,
  ChevronDown,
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
  color: string;
}[] = [
  {
    id: 'general',
    label: 'General',
    desc: 'Intelligent intent routing',
    icon: <Terminal className="h-3.5 w-3.5" />,
    color: 'text-zinc-400 border-zinc-500/20 bg-zinc-500/10',
  },
  {
    id: 'code',
    label: 'Code',
    desc: 'Generate clean production code',
    icon: <Code className="h-3.5 w-3.5" />,
    color: 'text-blue-400 border-blue-500/25 bg-blue-500/10',
  },
  {
    id: 'debug',
    label: 'Debug',
    desc: 'Find and resolve bugs',
    icon: <Bug className="h-3.5 w-3.5" />,
    color: 'text-red-400 border-red-500/25 bg-red-500/10',
  },
  {
    id: 'explain',
    label: 'Explain',
    desc: 'Analyze algorithms step-by-step',
    icon: <HelpCircle className="h-3.5 w-3.5" />,
    color: 'text-emerald-400 border-emerald-500/25 bg-emerald-500/10',
  },
  {
    id: 'sql',
    label: 'SQL',
    desc: 'Generate database schemas & queries',
    icon: <Database className="h-3.5 w-3.5" />,
    color: 'text-purple-400 border-purple-500/25 bg-purple-500/10',
  },
  {
    id: 'architecture',
    label: 'Architect',
    desc: 'Evaluate tradeoffs & designs',
    icon: <Building className="h-3.5 w-3.5" />,
    color: 'text-pink-400 border-pink-500/25 bg-pink-500/10',
  },
];

export function ModeSelector({ activeMode, onChange }: ModeSelectorProps) {
  return (
    <div className="flex items-center gap-1 p-1 border border-border/70 bg-card/70 backdrop-blur-md rounded-2xl shadow-sm overflow-x-auto scrollbar-none max-w-full select-none">
      {MODES.map((m) => {
        const isSelected = activeMode === m.id;
        return (
          <button
            key={m.id}
            type="button"
            onClick={() => onChange(m.id)}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border whitespace-nowrap transition-all duration-200 cursor-pointer ${
              isSelected
                ? `${m.color} border-foreground/20 shadow-sm scale-[1.01]`
                : 'border-transparent text-muted-foreground hover:text-foreground hover:bg-foreground/[0.05]'
            }`}
            title={m.desc}
          >
            {m.icon}
            <span>{m.label}</span>
          </button>
        );
      })}
    </div>
  );
}
