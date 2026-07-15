'use client';

import React from 'react';
import { SettingsSidebar } from './SettingsSidebar';

interface SettingsLayoutProps {
  sections: { id: string; label: string }[];
  activeSection: string;
  onSelectSection: (id: string) => void;
  children: React.ReactNode;
}

export function SettingsLayout({
  sections,
  activeSection,
  onSelectSection,
  children,
}: SettingsLayoutProps) {
  return (
    <div className="grid gap-6 xl:grid-cols-[280px_minmax(0,1fr)]">
      <div className="xl:sticky xl:top-24 xl:self-start">
        <SettingsSidebar
          sections={sections}
          activeSection={activeSection}
          onSelect={onSelectSection}
        />
      </div>
      <div className="space-y-6">{children}</div>
    </div>
  );
}
