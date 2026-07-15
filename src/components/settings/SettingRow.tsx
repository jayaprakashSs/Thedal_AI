'use client';

import React from 'react';

interface SettingRowProps {
  label: string;
  description: string;
  children: React.ReactNode;
}

export function SettingRow({ label, description, children }: SettingRowProps) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border/70 bg-background/60 p-4 md:flex-row md:items-center md:justify-between">
      <div className="max-w-xl">
        <p className="text-sm font-medium text-foreground">{label}</p>
        <p className="text-xs leading-5 text-muted-foreground">{description}</p>
      </div>
      <div className="w-full md:w-auto">{children}</div>
    </div>
  );
}
