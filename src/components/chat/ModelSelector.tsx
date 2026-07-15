'use client';

import React from 'react';
import { Cpu } from 'lucide-react';

interface ModelSelectorProps {
  value: string;
  onChange: (model: string) => void;
}

const SUPPORTED_MODELS = [
  { id: 'meta-llama/llama-3.1-8b-instruct', name: 'Llama 3.1 8B (Default)' },
  { id: 'google/gemini-flash-1.5', name: 'Gemini 1.5 Flash (Fast)' },
  { id: 'anthropic/claude-3.5-sonnet', name: 'Claude 3.5 Sonnet' },
  { id: 'openai/gpt-4o-mini', name: 'GPT-4o Mini' },
  { id: 'qwen/qwen-2.5-72b-instruct', name: 'Qwen 2.5 72B' },
];

export function ModelSelector({ value, onChange }: ModelSelectorProps) {
  return (
    <div className="relative inline-flex items-center gap-2 rounded-2xl border border-border bg-background/80 px-3 py-1.5 text-xs text-muted-foreground select-none">
      <Cpu className="h-3.5 w-3.5 text-amber-500" />
      <span className="font-medium mr-1">Model:</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="bg-transparent font-semibold text-foreground focus:outline-none cursor-pointer pr-1"
        aria-label="Select AI model"
      >
        {SUPPORTED_MODELS.map((m) => (
          <option key={m.id} value={m.id} className="bg-background text-foreground text-xs py-1.5">
            {m.name}
          </option>
        ))}
      </select>
    </div>
  );
}
