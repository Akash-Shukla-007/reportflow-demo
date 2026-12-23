'use client';

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
  Legend,
} from 'recharts';
import { Sparkles, Filter } from 'lucide-react';
import { ReportSummary, BrandingConfig } from '@/lib/types';
import { formatCompactCurrency, formatCurrency, normalizeLabel } from '@/lib/qc-engine';

interface OverviewTabProps {
  summary: ReportSummary;
  branding: BrandingConfig;
  allRegions: string[];
  allChannels: string[];
  selectedRegion: string;
  selectedChannel: string;
  onRegionChange: (r: string) => void;
  onChannelChange: (c: string) => void;
}

export function OverviewTab({
  summary,
  branding,
  allRegions,
  allChannels,
  selectedRegion,
  selectedChannel,
  onRegionChange,
  onChannelChange,
}: OverviewTabProps) {
  const accent = branding.accentColor;
  const currency = branding.currency;

  const hasFilters = selectedRegion !== 'ALL' || selectedChannel !== 'ALL';

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Filter & Auto-Insight Strip */}
      <div className="flex flex-col gap-4 rounded-xl border bg-white p-4 shadow-card lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <Filter className="h-3.5 w-3.5" />
            Slice View
          </div>
          <select
            value={selectedRegion}
            onChange={(e) => onRegionChange(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-medium text-slate-700 outline-none focus:border-slate-400"
          >
            <option value="ALL">All Regions / Segments</option>
            {allRegions.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <select
            value={selectedChannel}
            onChange={(e) => onChannelChange(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-medium text-slate-700 outline-none focus:border-slate-400"
          >
            <option value="ALL">All Channels / Tiers</option>
            {allChannels.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                onRegionChange('ALL');
                onChannelChange('ALL');
              }}
              className="text-xs font-semibold text-slate-500 underline hover:text-slate-800"
            >
              Reset
            </button>
          )}
        </div>
        <div className="text-xs text-slate-500">
          Showing <span className="font-semibold text-slate-800">{summary.activeRows}</span> of{' '}
          <span className="font-semibold text-slate-800">{summary.totalRows}</span> rows
          {summary.excludedCriticalRows > 0 && (
            <span className="ml-2 rounded-full bg-rose-50 px-2 py-0.5 font-medium text-rose-700">
              {summary.excludedCriticalRows} critical excluded
            </span>
          )}
        </div>
      </div>

      {/* Auto-generated Executive Takeaways */}
      <div className="rounded-xl border bg-white p-5 shadow-card">
        <div className="mb-3 flex items-center gap-2">
          <span
            className="flex h-6 w-6 items-center justify-center rounded-md text-white"
            style={{ backgroundColor: accent }}
          >
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <h3 className="text-sm font-semibold text-slate-900">
            Automated Executive Takeaways
          </h3>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
            Synced to PPTX / PDF exports
          </span>
        </div>
        <div className="grid gap-2.5 md:grid-cols-2">
          {summary.autoInsights.map((insight, i) => (
            <div
              key={i}
              className="flex items-start gap-2.5 rounded-lg bg-slate-50 px-3.5 py-2.5 text-sm leading-snug text-slate-700"
            >
              <span
                className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                style={{ backgroundColor: accent }}
              />
              <span>{insight}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Regional Bar Chart */}
        <div className="rounded-xl border bg-white p-5 shadow-card">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-900">Revenue vs. Spend by Region</h3>
            <p className="text-xs text-slate-500">Comparing gross revenue against acquisition cost</p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.byRegion} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis
                  tickFormatter={(v) => formatCompactCurrency(Number(v), currency)}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  width={60}
                />
                <Tooltip
                  formatter={(value: number | string) => formatCurrency(Number(value), currency)}
                  contentStyle={{
                    borderRadius: 10,
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 4px 16px rgba(15,23,42,0.08)',
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="revenue" name="Revenue" fill={accent} radius={[6, 6, 0, 0]} />
                <Bar dataKey="spend" name="Spend" fill="#CBD5E1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Monthly Trend Area Chart */}
        <div className="rounded-xl border bg-white p-5 shadow-card">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-900">Monthly Performance Trajectory</h3>
            <p className="text-xs text-slate-500">Revenue and spend progression across reporting months</p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={summary.byMonth} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={accent} stopOpacity={0.22} />
                    <stop offset="95%" stopColor={accent} stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis
                  tickFormatter={(v) => formatCompactCurrency(Number(v), currency)}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  width={60}
                />
                <Tooltip
                  formatter={(value: number | string) => formatCurrency(Number(value), currency)}
                  contentStyle={{
                    borderRadius: 10,
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 4px 16px rgba(15,23,42,0.08)',
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue"
                  stroke={accent}
                  strokeWidth={2.5}
                  fill="url(#revGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="spend"
                  name="Spend"
                  stroke="#94A3B8"
                  strokeWidth={2}
                  fill="transparent"
                  strokeDasharray="4 4"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Tables Grid */}
      <div className="grid gap-6 lg:grid-cols-5">
        {/* Channel Efficiency */}
        <div className="rounded-xl border bg-white p-5 shadow-card lg:col-span-2">
          <h3 className="mb-1 text-sm font-semibold text-slate-900">Channel / Tier Efficiency</h3>
          <p className="mb-4 text-xs text-slate-500">Ranked by revenue share &amp; return on spend</p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="pb-2 font-semibold">Channel</th>
                  <th className="pb-2 text-right font-semibold">Revenue</th>
                  <th className="pb-2 text-right font-semibold">ROAS</th>
                  <th className="pb-2 text-right font-semibold">Conv.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {summary.byChannel.map((ch) => (
                  <tr key={ch.name} className="hover:bg-slate-50">
                    <td className="py-2.5">
                      <div className="font-medium text-slate-800">{ch.name}</div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${Math.min(100, ch.sharePct * 1.4)}%`, backgroundColor: accent }}
                        />
                      </div>
                    </td>
                    <td className="py-2.5 text-right tabular-nums text-slate-700">
                      {formatCompactCurrency(ch.revenue, currency)}
                    </td>
                    <td className="py-2.5 text-right font-semibold tabular-nums" style={{ color: accent }}>
                      {ch.roas}x
                    </td>
                    <td className="py-2.5 text-right tabular-nums text-slate-600">
                      {ch.conversionRate}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Top Campaigns */}
        <div className="rounded-xl border bg-white p-5 shadow-card lg:col-span-3">
          <h3 className="mb-1 text-sm font-semibold text-slate-900">Top Performing Campaigns / Cohorts</h3>
          <p className="mb-4 text-xs text-slate-500">Highest revenue records in current filtered view</p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="pb-2 font-semibold">Campaign</th>
                  <th className="pb-2 font-semibold">Region</th>
                  <th className="pb-2 text-right font-semibold">Spend</th>
                  <th className="pb-2 text-right font-semibold">Revenue</th>
                  <th className="pb-2 text-right font-semibold">ROAS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {summary.topCampaigns.slice(0, 7).map((rec) => {
                  const roas = rec.spend && rec.spend > 0 && rec.revenue ? (rec.revenue / rec.spend).toFixed(2) : '—';
                  return (
                    <tr key={`${rec.id}-${rec.rowNumber}`} className="hover:bg-slate-50">
                      <td className="py-2.5">
                        <div className="font-medium text-slate-800">{rec.campaign}</div>
                        <div className="text-[11px] text-slate-400">
                          {rec.id} • {normalizeLabel(rec.channel)}
                        </div>
                      </td>
                      <td className="py-2.5 text-xs text-slate-600">{normalizeLabel(rec.region)}</td>
                      <td className="py-2.5 text-right tabular-nums text-slate-600">
                        {rec.spend !== null ? formatCompactCurrency(rec.spend, currency) : '—'}
                      </td>
                      <td className="py-2.5 text-right font-medium tabular-nums text-slate-900">
                        {rec.revenue !== null ? formatCompactCurrency(rec.revenue, currency) : '—'}
                      </td>
                      <td className="py-2.5 text-right font-semibold tabular-nums" style={{ color: accent }}>
                        {roas === '—' ? roas : `${roas}x`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
