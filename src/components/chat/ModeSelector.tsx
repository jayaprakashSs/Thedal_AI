'use client';

import React from 'react';
import {
  Code,
  Bug,
  HelpCircle,
  Sparkles,
  Database,
  Building,
  Terminal,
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
    icon: <Terminal className="h-4 w-4" />,
    color: 'text-zinc-400 border-zinc-500/20 bg-zinc-500/5',
  },
  {
    id: 'code',
    label: 'Code',
    desc: 'Generate clean production code',
    icon: <Code className="h-4 w-4" />,
    color: 'text-blue-400 border-blue-500/20 bg-blue-500/5',
  },
  {
    id: 'debug',
    label: 'Debug',
    desc: 'Find and resolve bugs',
    icon: <Bug className="h-4 w-4" />,
    color: 'text-red-400 border-red-500/20 bg-red-500/5',
  },
  {
    id: 'explain',
    label: 'Explain',
    desc: 'Analyze algorithms step-by-step',
    icon: <HelpCircle className="h-4 w-4" />,
    color: 'text-emerald-400 border-emerald-500/20 bg-emerald-500/5',
  },
  {
    id: 'refactor',
    label: 'Refactor',
    desc: 'Clean and optimize patterns',
    icon: <Sparkles className="h-4 w-4" />,
    color: 'text-amber-400 border-amber-500/20 bg-amber-500/5',
  },
  {
    id: 'sql',
    label: 'SQL',
    desc: 'Generate database schemas & queries',
    icon: <Database className="h-4 w-4" />,
    color: 'text-purple-400 border-purple-500/20 bg-purple-500/5',
  },
  {
    id: 'architecture',
    label: 'Architect',
    desc: 'Evaluate tradeoffs & designs',
    icon: <Building className="h-4 w-4" />,
    color: 'text-pink-400 border-pink-500/20 bg-pink-500/5',
  },
];

export function ModeSelector({ activeMode, onChange }: ModeSelectorProps) {
  return (
    <div className="flex flex-wrap gap-1.5 p-1 border border-border/80 bg-card/65 rounded-[22px] shadow-sm select-none">
      {MODES.map((m) => {
        const isSelected = activeMode === m.id;
        return (
          <button
            key={m.id}
            type="button"
            onClick={() => onChange(m.id)}
            className={`flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-2xl border transition-all cursor-pointer ${
              isSelected
                ? `${m.color} border-foreground/15 shadow-sm scale-[1.02]`
                : 'border-transparent text-muted-foreground hover:text-foreground hover:bg-foreground/[0.04]'
            }`}
            title={m.desc}
          >
            {m.icon}
            {m.label}
          </button>
        );
      })}
    </div>
  );
}
