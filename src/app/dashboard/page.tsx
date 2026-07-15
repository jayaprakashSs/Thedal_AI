'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  BarChart3,
  LogOut,
  Moon,
  Sun,
  TrendingUp,
  Users,
  Cpu,
  Clock,
  CheckCircle2,
  ShieldAlert,
  ArrowLeft,
  Settings,
} from 'lucide-react';
import MetricsChart from '@/components/MetricsChart';
import { useTheme } from '@/components/ThemeProvider';
import { DashboardHero } from '@/components/dashboard/DashboardHero';
import { StatCard } from '@/components/dashboard/StatCard';
import { InsightsCard } from '@/components/dashboard/InsightsCard';
import { TopDaysCard } from '@/components/dashboard/TopDaysCard';
import { useToast } from '@/components/ui/ToastProvider';
import { Spinner } from '@/components/ui/Spinner';
import type { MetricsResponse, InsightsResponse } from '@/types/dashboard';

interface TelemetryResponse {
  totalRequests: number;
  totalTokens: number;
  averageLatencyMs: number;
  successRate: number;
  modelBreakdown: Record<string, number>;
  errors: { message: string; count: number }[];
  dailyHistory: { date: string; requests: number; tokens: number }[];
}

const revFmt = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});
const numFmt = new Intl.NumberFormat('en-US');

export default function DashboardPage() {
  const router = useRouter();
  const { isDark, toggleTheme } = useTheme();
  const { success: toastSuccess, error: toastError } = useToast();

  const [loading, setLoading] = useState(true);
  const [activeView, setActiveView] = useState<'business' | 'developer'>('business');

  // Business Performance stats
  const [metrics, setMetrics] = useState<MetricsResponse | null>(null);
  const [insights, setInsights] = useState<InsightsResponse | null>(null);

  // Developer Telemetry stats
  const [telemetry, setTelemetry] = useState<TelemetryResponse | null>(null);

  const loadDashboardData = async () => {
    try {
      const [meRes, metricsRes, insightsRes, telemetryRes] = await Promise.all([
        fetch('/api/auth/me'),
        fetch('/api/dashboard/metrics'),
        fetch('/api/dashboard/insights'),
        fetch('/api/analytics/usage'),
      ]);

      if (!meRes.ok) {
        router.push('/auth');
        return;
      }

      if (metricsRes.ok) setMetrics(await metricsRes.json());
      if (insightsRes.ok) setInsights(await insightsRes.json());
      if (telemetryRes.ok) setTelemetry(await telemetryRes.json());
    } catch (error) {
      toastError('Failed to load telemetry statistics.');
      console.error('Failed to load dashboard context:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timeout = setTimeout(() => {
      void loadDashboardData();
    }, 0);
    return () => clearTimeout(timeout);
  }, [router]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleLogout = async () => {
    const res = await fetch('/api/auth/logout', { method: 'POST' });
    if (res.ok) {
      toastSuccess('Signed out successfully.');
      router.push('/auth');
      router.refresh();
    } else {
      toastError('Logout failed.');
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <Spinner size="lg" />
          <p className="text-sm text-muted-foreground">Loading diagnostics telemetry...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground overflow-y-auto">
      {/* Background gradient */}
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top_left,rgba(244,114,182,0.06),transparent_35%),radial-gradient(circle_at_top_right,rgba(59,130,246,0.08),transparent_40%),linear-gradient(180deg,transparent,rgba(15,23,42,0.02))]" />

      {/* Navigation */}
      <nav className="sticky top-0 z-40 border-b border-border/70 bg-background/80 px-4 py-4 backdrop-blur md:px-8 select-none">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-foreground text-background text-base font-bold">
              Ω
            </div>
            <div>
              <p className="text-sm font-semibold tracking-tight">Thedal AI</p>
              <p className="text-[10px] text-muted-foreground">Analytics Console</p>
            </div>
          </div>

          {/* Toggle buttons for Performance / Developer telemetry */}
          <div className="flex bg-muted/40 border border-border p-1 rounded-xl text-xs font-semibold">
            <button
              onClick={() => setActiveView('business')}
              className={`px-4 py-2 rounded-lg transition-all cursor-pointer ${
                activeView === 'business'
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Business Performance
            </button>
            <button
              onClick={() => setActiveView('developer')}
              className={`px-4 py-2 rounded-lg transition-all cursor-pointer ${
                activeView === 'developer'
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Developer Telemetry
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => router.push('/workspace')}
              className="flex items-center gap-1.5 rounded-xl border border-border bg-card/85 px-3.5 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground transition-all focus:outline-none cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Coding Workspace
            </button>
            <button
              onClick={() => router.push('/settings')}
              className="flex items-center gap-1.5 rounded-xl border border-border bg-card/85 px-3.5 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground transition-all focus:outline-none cursor-pointer"
            >
              <Settings className="h-3.5 w-3.5" />
              Settings
            </button>
            <button
              onClick={toggleTheme}
              className="rounded-xl border border-border bg-card/85 p-2 text-muted-foreground hover:text-foreground transition-all focus:outline-none cursor-pointer"
              title="Toggle theme"
              aria-label="Toggle theme"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 rounded-xl border border-border bg-card/85 px-3 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground transition-all focus:outline-none cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </nav>

      {/* Main Grid content */}
      <main className="mx-auto max-w-7xl px-4 py-8 md:px-8 space-y-8">
        <DashboardHero />

        {activeView === 'business' ? (
          /* ── BUSINESS VIEW ── */
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <StatCard
                label="Revenue"
                value={revFmt.format(metrics?.summary.totalRevenue ?? 0)}
                hint={`Avg ${revFmt.format(metrics?.summary.averageRevenue ?? 0)} per day`}
                icon={<TrendingUp className="h-4 w-4" />}
              />
              <StatCard
                label="Signups"
                value={numFmt.format(metrics?.summary.totalSignups ?? 0)}
                hint={`Avg ${numFmt.format(metrics?.summary.averageSignups ?? 0)} per day`}
                icon={<Users className="h-4 w-4" />}
              />
            </div>

            <div className="rounded-[32px] border border-border/80 bg-card/80 p-5 shadow-xl shadow-black/5">
              <div className="mb-5 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                <BarChart3 className="h-4 w-4" />
                Metrics trend
              </div>
              <div className="h-[340px]">
                <MetricsChart data={metrics?.chartData ?? []} isDark={isDark} />
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <InsightsCard summary={insights?.summary} />
              <TopDaysCard
                topRevenueDays={insights?.topRevenueDays}
                topSignupDays={insights?.topSignupDays}
              />
            </div>
          </div>
        ) : (
          /* ── DEVELOPER TELEMETRY VIEW ── */
          <div className="space-y-6">
            {/* Telemetry Stat Cards */}
            <div className="grid gap-4 sm:grid-cols-4">
              <StatCard
                label="AI Requests"
                value={numFmt.format(telemetry?.totalRequests ?? 0)}
                hint="Total workspace calls"
                icon={<Cpu className="h-4 w-4 text-purple-400" />}
              />
              <StatCard
                label="Tokens Estimated"
                value={numFmt.format(telemetry?.totalTokens ?? 0)}
                hint="Rough token estimate"
                icon={<TrendingUp className="h-4 w-4 text-blue-400" />}
              />
              <StatCard
                label="Average Latency"
                value={`${telemetry?.averageLatencyMs ?? 0} ms`}
                hint="Avg OpenRouter response time"
                icon={<Clock className="h-4 w-4 text-amber-400" />}
              />
              <StatCard
                label="Success Rate"
                value={`${telemetry?.successRate ?? 100}%`}
                hint="API requests status"
                icon={<CheckCircle2 className="h-4 w-4 text-emerald-400" />}
              />
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              {/* Models Breakdown */}
              <div className="rounded-[28px] border border-border/80 bg-card/80 p-5 space-y-4">
                <h4 className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                  Model Distribution
                </h4>
                <div className="space-y-3">
                  {telemetry && Object.keys(telemetry.modelBreakdown).length > 0 ? (
                    Object.entries(telemetry.modelBreakdown).map(([modelName, count]) => (
                      <div
                        key={modelName}
                        className="flex justify-between items-center rounded-xl bg-background/50 px-4 py-3 text-xs"
                      >
                        <span className="font-semibold text-foreground truncate max-w-[200px]">
                          {modelName.split('/').pop()}
                        </span>
                        <span className="font-mono text-zinc-400">{count} calls</span>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-muted-foreground">No model requests logged yet.</p>
                  )}
                </div>
              </div>

              {/* Errors logs */}
              <div className="rounded-[28px] border border-border/80 bg-card/80 p-5 space-y-4">
                <h4 className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground flex items-center gap-1">
                  <ShieldAlert className="h-4 w-4 text-red-400" />
                  Recent Errors logs
                </h4>
                <div className="space-y-3">
                  {telemetry && telemetry.errors.length > 0 ? (
                    telemetry.errors.map((err, idx) => (
                      <div
                        key={idx}
                        className="flex justify-between items-start rounded-xl border border-red-500/10 bg-red-500/5 px-4 py-3 text-xs"
                      >
                        <span className="font-semibold text-red-400 leading-normal flex-1 mr-4">
                          {err.message}
                        </span>
                        <span className="font-bold text-red-500 bg-red-500/10 px-2 py-0.5 rounded text-[10px]">
                          {err.count}x
                        </span>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-muted-foreground">No telemetry exceptions logged.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
