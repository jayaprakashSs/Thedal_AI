'use client';

import React, { useState } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

interface ChartDataPoint {
  date: string;
  revenue: number;
  signups: number;
}

interface MetricsChartProps {
  data: ChartDataPoint[];
  isDark?: boolean;
}

export default function MetricsChart({ data, isDark = true }: MetricsChartProps) {
  const [activeMetric, setActiveMetric] = useState<'both' | 'revenue' | 'signups'>('both');
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  // Format date for ticks (e.g. "Jul 04")
  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  };

  // Format revenue as currency (e.g., "$1,200")
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(val);
  };

  // Custom premium tooltips matching dark/light themes
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="glass rounded-xl p-4 shadow-xl text-xs text-foreground">
          <p className="font-semibold text-muted-foreground mb-2">
            {new Date(label).toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
              timeZone: 'UTC',
            })}
          </p>
          <div className="space-y-1">
            {payload.map((p: any) => (
              <div key={p.name} className="flex justify-between items-center gap-6">
                <span className="flex items-center gap-1.5" style={{ color: p.color }}>
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color }} />
                  {p.name === 'revenue' ? 'Revenue' : 'New Signups'}
                </span>
                <span className="font-bold text-foreground">
                  {p.name === 'revenue' ? formatCurrency(p.value) : p.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      );
    }
    return null;
  };

  // Dynamic colors based on theme
  const revenueColor = isDark ? '#ffffff' : '#09090b';
  const signupsColor = isDark ? '#a1a1aa' : '#71717a';
  const gridColor = isDark ? 'rgba(255,255,255,0.03)' : 'rgba(9,9,11,0.05)';
  const axisColor = isDark ? 'rgba(255,255,255,0.3)' : 'rgba(9,9,11,0.4)';
  const tooltipCursorColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(9,9,11,0.08)';

  if (!mounted) {
    return (
      <div className="flex-grow w-full h-full flex items-center justify-center min-h-[300px]">
        <div className="w-6 h-6 border-2 border-foreground/30 border-t-foreground rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full w-full space-y-4">
      {/* Metric Selector Tabs */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
          Performance History
        </h3>
        <div className="flex bg-muted/30 border border-border p-1 rounded-lg text-xs font-semibold flex-shrink-0">
          <button
            onClick={() => setActiveMetric('both')}
            className={`px-3 py-1.5 rounded-md transition-all whitespace-nowrap flex-shrink-0 cursor-pointer ${
              activeMetric === 'both'
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Combined
          </button>
          <button
            onClick={() => setActiveMetric('revenue')}
            className={`px-3 py-1.5 rounded-md transition-all whitespace-nowrap flex-shrink-0 cursor-pointer ${
              activeMetric === 'revenue'
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Revenue
          </button>
          <button
            onClick={() => setActiveMetric('signups')}
            className={`px-3 py-1.5 rounded-md transition-all whitespace-nowrap flex-shrink-0 cursor-pointer ${
              activeMetric === 'signups'
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Signups
          </button>
        </div>
      </div>

      {/* Chart Canvas */}
      <div className="flex-1 w-full min-h-0">
        <ResponsiveContainer width="100%" height="100%" key={isDark ? 'dark' : 'light'}>
          <AreaChart
            data={data}
            margin={{ top: 10, right: 10, left: 10, bottom: 0 }}
          >
            <defs>
              <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={revenueColor} stopOpacity={0.15} />
                <stop offset="95%" stopColor={revenueColor} stopOpacity={0.0} />
              </linearGradient>
              <linearGradient id="colorSignups" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={signupsColor} stopOpacity={0.15} />
                <stop offset="95%" stopColor={signupsColor} stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
            <XAxis
              dataKey="date"
              tickFormatter={formatDate}
              stroke={axisColor}
              fontSize={10}
              tickLine={false}
              axisLine={false}
              dy={10}
            />
            {/* Left Axis for Revenue */}
            {(activeMetric === 'both' || activeMetric === 'revenue') && (
              <YAxis
                yAxisId="left"
                stroke={axisColor}
                fontSize={10}
                tickFormatter={(val) => `$${val}`}
                tickLine={false}
                axisLine={false}
                dx={-2}
              />
            )}
            {/* Right Axis for Signups */}
            {(activeMetric === 'both' || activeMetric === 'signups') && (
              <YAxis
                yAxisId="right"
                orientation="right"
                stroke={axisColor}
                fontSize={10}
                tickLine={false}
                axisLine={false}
                dx={2}
              />
            )}
            <Tooltip content={<CustomTooltip />} cursor={{ stroke: tooltipCursorColor }} />
            
            {/* Render Areas */}
            {(activeMetric === 'both' || activeMetric === 'revenue') && (
              <Area
                yAxisId="left"
                type="monotone"
                dataKey="revenue"
                name="revenue"
                stroke={revenueColor}
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#colorRevenue)"
              />
            )}
            {(activeMetric === 'both' || activeMetric === 'signups') && (
              <Area
                yAxisId="right"
                type="monotone"
                dataKey="signups"
                name="signups"
                stroke={signupsColor}
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#colorSignups)"
              />
            )}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
