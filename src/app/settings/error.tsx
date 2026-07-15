'use client';

export default function SettingsError() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background text-foreground">
      <p className="text-sm text-muted-foreground">Settings failed to load.</p>
    </div>
  );
}
