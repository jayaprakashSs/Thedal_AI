'use client';

import React from 'react';

interface SettingsSidebarProps {
  sections: { id: string; label: string }[];
  activeSection: string;
  onSelect: (id: string) => void;
}

export function SettingsSidebar({ sections, activeSection, onSelect }: SettingsSidebarProps) {
  return (
    <aside className="rounded-[24px] border border-border/80 bg-card/80 p-3 shadow-lg shadow-black/5">
      <p className="hidden xl:block px-3 pb-3 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
        Settings
      </p>
      <div className="flex xl:flex-col gap-1.5 overflow-x-auto no-scrollbar pb-1 xl:pb-0">
        {sections.map((section) => (
          <button
            key={section.id}
            onClick={() => onSelect(section.id)}
            className={`whitespace-nowrap rounded-xl px-4 py-2.5 text-xs xl:text-sm font-semibold transition cursor-pointer ${
              activeSection === section.id
                ? 'bg-primary text-primary-foreground border border-primary/20 shadow-xs'
                : 'text-muted-foreground border border-transparent hover:bg-muted/70 hover:text-foreground'
            }`}
          >
            {section.label}
          </button>
        ))}
      </div>
    </aside>
  );
}
