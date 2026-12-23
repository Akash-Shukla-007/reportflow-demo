'use client';

import { useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  FileSpreadsheet,
  FileText,
  Presentation,
  Upload,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
  DollarSign,
  Target,
  Loader2,
  CheckCircle2,
  SlidersHorizontal,
  Download,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  BRAND_SWATCHES,
  BrandingConfig,
  DataRecord,
} from '@/lib/types';
import { SAMPLE_DATASETS, TEMPLATE_CSV_CONTENT } from '@/lib/sample-data';
import {
  autoCleanRecords,
  buildReportSummary,
  formatCompactCurrency,
  formatCurrency,
  normalizeLabel,
} from '@/lib/qc-engine';
import { parseCsvFile } from '@/lib/csv-parser';
import { OverviewTab } from './OverviewTab';
import { QCTab } from './QCTab';
import { ReportPreviewTab } from './ReportPreviewTab';

type TabKey = 'overview' | 'qc' | 'preview';

export function ReportFlowApp() {
  const initialDataset = SAMPLE_DATASETS[0];

  const [datasetId, setDatasetId] = useState<string>(initialDataset.id);
  const [datasetName, setDatasetName] = useState<string>(initialDataset.name);
  const [records, setRecords] = useState<DataRecord[]>(initialDataset.records);
  const [rawBackup, setRawBackup] = useState<DataRecord[]>(initialDataset.records);

  const [branding, setBranding] = useState<BrandingConfig>({
    reportTitle: initialDataset.defaultTitle,
    clientName: initialDataset.defaultClient,
    periodLabel: initialDataset.defaultPeriod,
    preparedBy: 'ReportFlow Automation Studio',
    accentColor: BRAND_SWATCHES[0].hex,
    currency: 'USD',
  });

  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [excludeCritical, setExcludeCritical] = useState<boolean>(true);
  const [selectedRegion, setSelectedRegion] = useState<string>('ALL');
  const [selectedChannel, setSelectedChannel] = useState<string>('ALL');
  const [controlsOpen, setControlsOpen] = useState<boolean>(true);
  const [exporting, setExporting] = useState<'pptx' | 'pdf' | 'xlsx' | null>(null);
  const [uploading, setUploading] = useState<boolean>(false);
  const [toast, setToast] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const showToast = (text: string, tone: 'ok' | 'err' = 'ok') => {
    setToast({ text, tone });
    setTimeout(() => setToast(null), 3600);
  };

  // Distinct normalized regions & channels for filters
  const allRegions = useMemo(
    () => Array.from(new Set(records.map((r) => normalizeLabel(r.region)))).sort(),
    [records]
  );
  const allChannels = useMemo(
    () => Array.from(new Set(records.map((r) => normalizeLabel(r.channel)))).sort(),
    [records]
  );

  // Full QC summary (always reflects entire loaded dataset so QC tab & exports stay accurate)
  const fullSummary = useMemo(
    () => buildReportSummary(records, { excludeCritical, currency: branding.currency }),
    [records, excludeCritical, branding.currency]
  );

  // Filtered view summary for interactive dashboard slicing
  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      if (selectedRegion !== 'ALL' && normalizeLabel(r.region) !== selectedRegion) return false;
      if (selectedChannel !== 'ALL' && normalizeLabel(r.channel) !== selectedChannel) return false;
      return true;
    });
  }, [records, selectedRegion, selectedChannel]);

  const viewSummary = useMemo(
    () => buildReportSummary(filteredRecords, { excludeCritical, currency: branding.currency }),
    [filteredRecords, excludeCritical, branding.currency]
  );

  const handleSelectSample = (id: string) => {
    const found = SAMPLE_DATASETS.find((d) => d.id === id);
    if (!found) return;
    setDatasetId(found.id);
    setDatasetName(found.name);
    setRecords(found.records);
    setRawBackup(found.records);
    setSelectedRegion('ALL');
    setSelectedChannel('ALL');
    setBranding((prev) => ({
      ...prev,
      clientName: found.defaultClient,
      reportTitle: found.defaultTitle,
      periodLabel: found.defaultPeriod,
    }));
    showToast(`Loaded "${found.name}" (${found.records.length} rows)`);
  };

  const handleFileUpload = async (file: File) => {
    setUploading(true);
    try {
      const lower = file.name.toLowerCase();
      let parsed: DataRecord[] = [];

      if (lower.endsWith('.csv')) {
        parsed = await parseCsvFile(file);
      } else if (lower.endsWith('.xlsx')) {
        const fd = new FormData();
        fd.append('file', file);
        const res = await fetch('/api/parse-xlsx', { method: 'POST', body: fd });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Failed to parse Excel workbook.');
        parsed = json.records as DataRecord[];
      } else {
        throw new Error('Please upload a .csv or .xlsx file.');
      }

      if (parsed.length === 0) throw new Error('Uploaded file contains no valid data rows.');
      setDatasetId('custom');
      setDatasetName(file.name);
      setRecords(parsed);
      setRawBackup(parsed);
      setSelectedRegion('ALL');
      setSelectedChannel('ALL');
      showToast(`Imported ${parsed.length} rows from ${file.name}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed.', 'err');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDownloadTemplate = () => {
    const blob = new Blob([TEMPLATE_CSV_CONTENT], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'reportflow-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAutoClean = () => {
    const { cleaned, fixesApplied } = autoCleanRecords(records);
    setRecords(cleaned);
    showToast(
      fixesApplied > 0
        ? `Auto-cleaned ${fixesApplied} formatting/duplicate issue(s)`
        : 'Dataset already clean.'
    );
  };

  const handleResetDataset = () => {
    setRecords(rawBackup);
    showToast('Restored original uploaded/sample rows');
  };

  const handleExport = async (format: 'pptx' | 'pdf' | 'xlsx') => {
    setExporting(format);
    try {
      const res = await fetch(`/api/export/${format}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          branding,
          records,
          summary: fullSummary,
          excludeCritical,
          datasetName,
        }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({ error: 'Export failed.' }));
        throw new Error(errData.error || 'Export failed.');
      }

      const blob = await res.blob();
      const cd = res.headers.get('Content-Disposition') || '';
      const match = /filename="([^"]+)"/.exec(cd);
      const filename = match ? match[1] : `reportflow-export.${format}`;

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      showToast(`Exported ${filename}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Export failed.', 'err');
    } finally {
      setExporting(null);
    }
  };

  const accent = branding.accentColor;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 border-b bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div
              className="flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-sm"
              style={{ backgroundColor: accent }}
            >
              <BarChart3 className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-slate-900">ReportFlow</h1>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
                  Live Demo
                </span>
              </div>
              <p className="text-xs text-slate-500">
                CSV / Excel → QC Checks → Branded PPTX, PDF &amp; Excel in one click
              </p>
            </div>
          </div>

          {/* Primary One-Click Exports */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleExport('xlsx')}
              disabled={exporting !== null}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
            >
              {exporting === 'xlsx' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
              )}
              Excel (.xlsx)
            </button>
            <button
              type="button"
              onClick={() => handleExport('pdf')}
              disabled={exporting !== null}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
            >
              {exporting === 'pdf' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <FileText className="h-3.5 w-3.5 text-rose-600" />
              )}
              PDF Brief
            </button>
            <button
              type="button"
              onClick={() => handleExport('pptx')}
              disabled={exporting !== null}
              className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:opacity-90 disabled:opacity-50"
              style={{ backgroundColor: accent }}
            >
              {exporting === 'pptx' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Presentation className="h-3.5 w-3.5" />
              )}
              Export PPTX
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* Data Input & Brand Customizer Panel */}
        <section className="rounded-xl border bg-white shadow-card">
          <button
            type="button"
            onClick={() => setControlsOpen((o) => !o)}
            className="flex w-full items-center justify-between px-5 py-3.5 text-left"
          >
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-slate-500" />
              <span className="text-sm font-semibold text-slate-900">
                Data Source &amp; White-Label Branding
              </span>
              <span className="hidden rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-600 sm:inline">
                {datasetName} • {records.length} rows
              </span>
            </div>
            {controlsOpen ? (
              <ChevronUp className="h-4 w-4 text-slate-400" />
            ) : (
              <ChevronDown className="h-4 w-4 text-slate-400" />
            )}
          </button>

          {controlsOpen && (
            <div className="grid gap-6 border-t px-5 py-5 lg:grid-cols-12">
              {/* Left: Dataset Loader + Upload */}
              <div className="space-y-3 lg:col-span-5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  1. Choose Sample or Upload CSV / Excel
                </div>
                <div className="flex flex-wrap gap-2">
                  {SAMPLE_DATASETS.map((ds) => {
                    const active = datasetId === ds.id;
                    return (
                      <button
                        key={ds.id}
                        type="button"
                        onClick={() => handleSelectSample(ds.id)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                          active
                            ? 'border-transparent text-white shadow-sm'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                        }`}
                        style={active ? { backgroundColor: accent } : undefined}
                      >
                        {ds.name}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv,.xlsx"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleFileUpload(file);
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="inline-flex items-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-100"
                  >
                    {uploading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    Upload your .csv / .xlsx
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadTemplate}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 underline hover:text-slate-800"
                  >
                    <Download className="h-3 w-3" />
                    Sample CSV template
                  </button>
                </div>
              </div>

              {/* Right: Branding Inputs */}
              <div className="space-y-3 border-t pt-4 lg:col-span-7 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  2. Customize Client Branding (Applied Live to Dashboard &amp; Exports)
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-slate-600">
                      Client / Brand Name
                    </label>
                    <input
                      type="text"
                      value={branding.clientName}
                      onChange={(e) => setBranding((b) => ({ ...b, clientName: e.target.value }))}
                      className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-800 outline-none focus:border-slate-400"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-slate-600">
                      Report Title
                    </label>
                    <input
                      type="text"
                      value={branding.reportTitle}
                      onChange={(e) => setBranding((b) => ({ ...b, reportTitle: e.target.value }))}
                      className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-800 outline-none focus:border-slate-400"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-slate-600">
                      Period Label
                    </label>
                    <input
                      type="text"
                      value={branding.periodLabel}
                      onChange={(e) => setBranding((b) => ({ ...b, periodLabel: e.target.value }))}
                      className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-800 outline-none focus:border-slate-400"
                    />
                  </div>
                  <div className="flex items-end gap-3">
                    <div className="flex-1">
                      <label className="mb-1 block text-[11px] font-medium text-slate-600">
                        Currency
                      </label>
                      <select
                        value={branding.currency}
                        onChange={(e) =>
                          setBranding((b) => ({
                            ...b,
                            currency: e.target.value as BrandingConfig['currency'],
                          }))
                        }
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-800 outline-none focus:border-slate-400"
                      >
                        <option value="USD">USD ($)</option>
                        <option value="INR">INR (₹)</option>
                        <option value="EUR">EUR (€)</option>
                        <option value="GBP">GBP (£)</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-slate-600">
                        Accent Color
                      </label>
                      <div className="flex items-center gap-1.5 py-1">
                        {BRAND_SWATCHES.map((sw) => (
                          <button
                            key={sw.hex}
                            type="button"
                            title={sw.name}
                            onClick={() => setBranding((b) => ({ ...b, accentColor: sw.hex }))}
                            className={`h-6 w-6 rounded-full transition ${
                              branding.accentColor === sw.hex
                                ? 'ring-2 ring-slate-900 ring-offset-2'
                                : 'opacity-80 hover:opacity-100'
                            }`}
                            style={{ backgroundColor: sw.hex }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Executive KPI Cards */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative overflow-hidden rounded-xl border bg-white p-5 shadow-card">
            <div className="absolute inset-x-0 top-0 h-1" style={{ backgroundColor: accent }} />
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Total Revenue
              </span>
              <DollarSign className="h-4 w-4 text-slate-400" />
            </div>
            <div className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
              {formatCompactCurrency(viewSummary.totalRevenue, branding.currency)}
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {formatCurrency(viewSummary.totalRevenue, branding.currency)} gross
            </p>
          </div>

          <div className="relative overflow-hidden rounded-xl border bg-white p-5 shadow-card">
            <div className="absolute inset-x-0 top-0 h-1" style={{ backgroundColor: accent }} />
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Blended ROAS
              </span>
              <TrendingUp className="h-4 w-4 text-slate-400" />
            </div>
            <div className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
              {viewSummary.roas}x
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Spend: {formatCompactCurrency(viewSummary.totalSpend, branding.currency)} • ROI{' '}
              {viewSummary.roiPct}%
            </p>
          </div>

          <div className="relative overflow-hidden rounded-xl border bg-white p-5 shadow-card">
            <div className="absolute inset-x-0 top-0 h-1" style={{ backgroundColor: accent }} />
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Conversions
              </span>
              <Target className="h-4 w-4 text-slate-400" />
            </div>
            <div className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
              {viewSummary.totalConversions.toLocaleString()}
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {viewSummary.conversionRate}% conv. rate from{' '}
              {viewSummary.totalLeads.toLocaleString()} leads
            </p>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('qc')}
            className="relative overflow-hidden rounded-xl border bg-white p-5 text-left shadow-card transition hover:border-slate-300"
          >
            <div
              className="absolute inset-x-0 top-0 h-1"
              style={{
                backgroundColor:
                  fullSummary.criticalCount > 0 ? '#DC2626' : fullSummary.warningCount > 0 ? '#D97706' : '#059669',
              }}
            />
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Data Health Score
              </span>
              {fullSummary.criticalCount > 0 ? (
                <ShieldAlert className="h-4 w-4 text-rose-500" />
              ) : (
                <ShieldCheck className="h-4 w-4 text-emerald-500" />
              )}
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold tabular-nums text-slate-900">
                {fullSummary.dataHealthScore}%
              </span>
              {fullSummary.criticalCount > 0 && (
                <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                  {fullSummary.criticalCount} critical
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-500 underline decoration-slate-300 underline-offset-2">
              Inspect {fullSummary.issues.length} QC flag(s) →
            </p>
          </button>
        </section>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1 border-b border-slate-200">
          {(
            [
              { key: 'overview', label: 'Dashboard Overview' },
              {
                key: 'qc',
                label: `Data QC & Cleanup (${fullSummary.issues.length})`,
              },
              { key: 'preview', label: 'Executive Report Preview' },
            ] as const
          ).map((t) => {
            const active = activeTab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setActiveTab(t.key)}
                className={`relative px-4 py-3 text-sm font-semibold transition ${
                  active ? 'text-slate-900' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {t.label}
                {active && (
                  <span
                    className="absolute inset-x-0 bottom-0 h-0.5 rounded-t"
                    style={{ backgroundColor: accent }}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Tab Body */}
        {activeTab === 'overview' && (
          <OverviewTab
            summary={viewSummary}
            branding={branding}
            allRegions={allRegions}
            allChannels={allChannels}
            selectedRegion={selectedRegion}
            selectedChannel={selectedChannel}
            onRegionChange={setSelectedRegion}
            onChannelChange={setSelectedChannel}
          />
        )}

        {activeTab === 'qc' && (
          <QCTab
            summary={fullSummary}
            excludeCritical={excludeCritical}
            onToggleExcludeCritical={setExcludeCritical}
            onAutoClean={handleAutoClean}
            onResetDataset={handleResetDataset}
            accentColor={accent}
          />
        )}

        {activeTab === 'preview' && (
          <ReportPreviewTab
            branding={branding}
            summary={fullSummary}
            excludeCritical={excludeCritical}
            onExport={handleExport}
            exporting={exporting}
          />
        )}
      </main>

      {/* Subtle Portfolio Footer */}
      <footer className="mt-10 border-t bg-white py-6">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <span>
            <strong>ReportFlow</strong> — Built with Next.js, TypeScript, Tailwind, Recharts, PptxGenJS, ExcelJS &amp; jsPDF.
          </span>
          <span>100% synthetic demo dataset • No real client data stored</span>
        </div>
      </footer>

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-elevated animate-fade-in ${
            toast.tone === 'err' ? 'bg-rose-600' : 'bg-slate-900'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toast.text}</span>
        </div>
      )}
    </div>
  );
}
