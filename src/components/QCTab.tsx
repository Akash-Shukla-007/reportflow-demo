'use client';

import { useState } from 'react';
import {
  ShieldCheck,
  AlertTriangle,
  AlertOctagon,
  Wand2,
  RotateCcw,
} from 'lucide-react';
import { ReportSummary, Severity } from '@/lib/types';

interface QCTabProps {
  summary: ReportSummary;
  excludeCritical: boolean;
  onToggleExcludeCritical: (val: boolean) => void;
  onAutoClean: () => void;
  onResetDataset: () => void;
  accentColor: string;
}

export function QCTab({
  summary,
  excludeCritical,
  onToggleExcludeCritical,
  onAutoClean,
  onResetDataset,
  accentColor,
}: QCTabProps) {
  const [filter, setFilter] = useState<'all' | Severity>('all');

  const filteredIssues =
    filter === 'all' ? summary.issues : summary.issues.filter((i) => i.severity === filter);

  const healthColor =
    summary.dataHealthScore >= 90
      ? 'text-emerald-600'
      : summary.dataHealthScore >= 75
      ? 'text-amber-600'
      : 'text-rose-600';

  const healthBarColor =
    summary.dataHealthScore >= 90
      ? '#059669'
      : summary.dataHealthScore >= 75
      ? '#D97706'
      : '#DC2626';

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Health & Controls Card */}
      <div className="grid gap-5 rounded-xl border bg-white p-5 shadow-card lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <ShieldCheck className="h-4 w-4" style={{ color: healthBarColor }} />
            Automated Data Health Score
          </div>
          <div className="mt-2 flex items-baseline gap-3">
            <span className={`text-4xl font-bold tabular-nums ${healthColor}`}>
              {summary.dataHealthScore}%
            </span>
            <span className="text-sm text-slate-500">
              {summary.criticalCount} critical • {summary.warningCount} warnings
            </span>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${summary.dataHealthScore}%`, backgroundColor: healthBarColor }}
            />
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t pt-4 lg:col-span-7 lg:flex-row lg:items-center lg:justify-end lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
          {/* Toggle exclude critical */}
          <label className="flex cursor-pointer items-center gap-3 rounded-lg border bg-slate-50 px-3.5 py-2.5 text-sm">
            <input
              type="checkbox"
              checked={excludeCritical}
              onChange={(e) => onToggleExcludeCritical(e.target.checked)}
              className="h-4 w-4 rounded accent-slate-900"
            />
            <div>
              <div className="font-semibold text-slate-800">Exclude critical rows</div>
              <div className="text-xs text-slate-500">
                Isolate {summary.criticalRowNumbers.length} flagged row(s) from KPIs &amp; exports
              </div>
            </div>
          </label>

          {/* Auto-Clean Button */}
          <button
            type="button"
            onClick={onAutoClean}
            disabled={summary.autoFixableCount === 0}
            className="inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
            style={{ backgroundColor: accentColor }}
          >
            <Wand2 className="h-4 w-4" />
            Auto-Clean ({summary.autoFixableCount})
          </button>

          <button
            type="button"
            onClick={onResetDataset}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border bg-white px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
            title="Restore original raw sample rows"
          >
            <RotateCcw className="h-4 w-4" />
            Reset
          </button>
        </div>
      </div>

      {/* Audit Log Table */}
      <div className="rounded-xl border bg-white shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Validation &amp; Anomaly Audit Log</h3>
            <p className="text-xs text-slate-500">
              Checks duplicates, formatting drift, missing values, negative costs, impossible ratios, and IQR outliers
            </p>
          </div>

          <div className="inline-flex rounded-lg border bg-slate-50 p-1 text-xs font-semibold">
            {(['all', 'critical', 'warning'] as const).map((tab) => {
              const active = filter === tab;
              const label =
                tab === 'all'
                  ? `All (${summary.issues.length})`
                  : tab === 'critical'
                  ? `Critical (${summary.criticalCount})`
                  : `Warnings (${summary.warningCount})`;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`rounded-md px-3 py-1.5 transition ${
                    active ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="overflow-x-auto">
          {filteredIssues.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <p className="text-sm font-semibold text-slate-900">No issues in this view</p>
              <p className="mt-1 text-xs text-slate-500">
                Your dataset is clean and ready for executive export.
              </p>
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3 font-semibold">Row</th>
                  <th className="px-4 py-3 font-semibold">Record ID</th>
                  <th className="px-4 py-3 font-semibold">Severity</th>
                  <th className="px-4 py-3 font-semibold">Field / Value</th>
                  <th className="px-4 py-3 font-semibold">Detected Issue</th>
                  <th className="px-5 py-3 font-semibold">Recommended Fix</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredIssues.map((iss) => (
                  <tr key={iss.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-mono text-xs text-slate-500">#{iss.rowNumber}</td>
                    <td className="px-4 py-3 font-medium text-slate-800">{iss.recordId}</td>
                    <td className="px-4 py-3">
                      {iss.severity === 'critical' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                          <AlertOctagon className="h-3 w-3" />
                          Critical
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                          <AlertTriangle className="h-3 w-3" />
                          Warning
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs text-slate-700">{iss.field}</span>
                      <div className="text-xs text-slate-400">{iss.value}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {iss.message}
                      {iss.autoFixable && (
                        <span className="ml-2 rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700">
                          Auto-fixable
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-600">{iss.suggestion}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
