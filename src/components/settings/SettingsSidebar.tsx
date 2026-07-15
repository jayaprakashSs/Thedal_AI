'use client';

import React from 'react';

interface SettingsSidebarProps {
  sections: { id: string; label: string }[];
  activeSection: string;
  onSelect: (id: string) => void;
}

export function SettingsSidebar({ sections, activeSection, onSelect }: SettingsSidebarProps) {
  return (
    <aside className="rounded-[28px] border border-border/80 bg-card/80 p-4 shadow-lg shadow-black/5">
      <p className="px-3 pb-3 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
        Settings
      </p>
      <div className="space-y-1">
        {sections.map((section) => (
          <button
            key={section.id}
            onClick={() => onSelect(section.id)}
            className={`w-full rounded-2xl px-3 py-3 text-left text-sm transition ${
              activeSection === section.id
                ? 'bg-foreground/8 text-foreground border border-foreground/10'
                : 'text-muted-foreground border border-transparent hover:bg-background/70 hover:text-foreground'
            }`}
          >
            {section.label}
          </button>
        ))}
      </div>
    </aside>
  );
}
