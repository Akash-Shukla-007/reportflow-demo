'use client';

import { FileText, Download } from 'lucide-react';
import { BrandingConfig, ReportSummary } from '@/lib/types';
import { formatCompactCurrency, formatCurrency } from '@/lib/qc-engine';

interface ReportPreviewTabProps {
  branding: BrandingConfig;
  summary: ReportSummary;
  excludeCritical: boolean;
  onExport: (format: 'pptx' | 'pdf' | 'xlsx') => void;
  exporting: 'pptx' | 'pdf' | 'xlsx' | null;
}

export function ReportPreviewTab({
  branding,
  summary,
  excludeCritical,
  onExport,
  exporting,
}: ReportPreviewTabProps) {
  const accent = branding.accentColor;
  const currency = branding.currency;

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white px-5 py-3 shadow-card">
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <FileText className="h-4 w-4 text-slate-400" />
          Live preview of branded deliverable — edit Client Name or Accent Color above to see instant updates
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onExport('pptx')}
            disabled={exporting !== null}
            className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            PowerPoint (.pptx)
          </button>
          <button
            type="button"
            onClick={() => onExport('pdf')}
            disabled={exporting !== null}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
            style={{ backgroundColor: accent }}
          >
            <Download className="h-3.5 w-3.5" />
            PDF Brief (.pdf)
          </button>
        </div>
      </div>

      {/* Simulated Executive Factsheet Page */}
      <div className="mx-auto max-w-4xl overflow-hidden rounded-xl border border-slate-300 bg-white shadow-elevated">
        {/* Banner */}
        <div className="relative bg-slate-900 px-8 py-7 text-white">
          <div className="absolute inset-x-0 bottom-0 h-1.5" style={{ backgroundColor: accent }} />
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-300">
                {branding.clientName || 'Client Name'}
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight">
                {branding.reportTitle || 'Executive Performance Brief'}
              </h2>
              <p className="mt-1.5 text-xs text-slate-400">
                Period: {branding.periodLabel} &nbsp;•&nbsp; Prepared by{' '}
                {branding.preparedBy || 'ReportFlow Automation'}
              </p>
            </div>
            <div className="rounded-lg border border-slate-700 bg-slate-800/80 px-4 py-2.5 text-right">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Data Health
              </div>
              <div className="text-2xl font-bold tabular-nums">{summary.dataHealthScore}%</div>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="space-y-6 p-8">
          {/* 4 KPI boxes */}
          <div className="grid gap-3 sm:grid-cols-4">
            {[
              { label: 'Total Revenue', val: formatCompactCurrency(summary.totalRevenue, currency), sub: formatCurrency(summary.totalRevenue, currency) },
              { label: 'Total Spend', val: formatCompactCurrency(summary.totalSpend, currency), sub: `Net: ${formatCompactCurrency(summary.netProfit, currency)}` },
              { label: 'Blended ROAS', val: `${summary.roas}x`, sub: `ROI: ${summary.roiPct}%` },
              { label: 'Conv. Rate', val: `${summary.conversionRate}%`, sub: `${summary.totalConversions.toLocaleString()} deals` },
            ].map((k) => (
              <div key={k.label} className="overflow-hidden rounded-lg border bg-slate-50">
                <div className="h-1" style={{ backgroundColor: accent }} />
                <div className="p-3.5">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    {k.label}
                  </div>
                  <div className="mt-1 text-xl font-bold tabular-nums text-slate-900">{k.val}</div>
                  <div className="mt-0.5 text-[11px] text-slate-500">{k.sub}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Insights */}
          <div className="rounded-lg border bg-slate-50 p-4">
            <h4
              className="text-[11px] font-bold uppercase tracking-wider"
              style={{ color: accent }}
            >
              Key Executive Takeaways
            </h4>
            <ul className="mt-2.5 space-y-1.5 text-sm text-slate-700">
              {summary.autoInsights.map((line, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: accent }}
                  />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Regional Table */}
          <div>
            <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-900">
              Regional / Segment Summary
            </h4>
            <table className="w-full overflow-hidden rounded-lg border text-left text-xs">
              <thead>
                <tr className="text-white" style={{ backgroundColor: accent }}>
                  <th className="px-3.5 py-2 font-semibold">Segment</th>
                  <th className="px-3.5 py-2 text-right font-semibold">Revenue</th>
                  <th className="px-3.5 py-2 text-right font-semibold">Spend</th>
                  <th className="px-3.5 py-2 text-right font-semibold">ROAS</th>
                  <th className="px-3.5 py-2 text-right font-semibold">Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {summary.byRegion.map((r, i) => (
                  <tr key={r.name} className={i % 2 === 1 ? 'bg-slate-50' : 'bg-white'}>
                    <td className="px-3.5 py-2 font-medium text-slate-800">{r.name}</td>
                    <td className="px-3.5 py-2 text-right tabular-nums">{formatCurrency(r.revenue, currency)}</td>
                    <td className="px-3.5 py-2 text-right tabular-nums text-slate-600">{formatCurrency(r.spend, currency)}</td>
                    <td className="px-3.5 py-2 text-right font-semibold tabular-nums" style={{ color: accent }}>
                      {r.roas}x
                    </td>
                    <td className="px-3.5 py-2 text-right tabular-nums text-slate-600">{r.sharePct}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Footer metadata */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-[11px] text-slate-500">
            <span>
              QC Mode: {excludeCritical ? `${summary.excludedCriticalRows} critical row(s) excluded` : 'All rows included'}
            </span>
            <span>
              {branding.clientName} • {branding.periodLabel} • Automated Deliverable Preview
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
