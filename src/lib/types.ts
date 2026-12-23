export type Severity = 'critical' | 'warning';

export type QCIssueType =
  | 'missing_value'
  | 'duplicate_id'
  | 'negative_value'
  | 'impossible_ratio'
  | 'outlier'
  | 'formatting';

export interface DataRecord {
  rowNumber: number;
  id: string;
  month: string; // e.g. "2026-07"
  region: string;
  channel: string;
  campaign: string;
  spend: number | null;
  revenue: number | null;
  leads: number | null;
  conversions: number | null;
}

export interface QCIssue {
  id: string;
  rowNumber: number;
  recordId: string;
  severity: Severity;
  type: QCIssueType;
  field: string;
  value: string;
  message: string;
  suggestion: string;
  autoFixable: boolean;
}

export interface BrandingConfig {
  reportTitle: string;
  clientName: string;
  periodLabel: string;
  preparedBy: string;
  accentColor: string; // hex e.g. "#4F46E5"
  currency: 'USD' | 'INR' | 'EUR' | 'GBP';
}

export interface GroupMetric {
  name: string;
  revenue: number;
  spend: number;
  profit: number;
  roas: number;
  leads: number;
  conversions: number;
  conversionRate: number;
  sharePct: number;
  count: number;
}

export interface MonthMetric {
  monthKey: string;
  label: string;
  revenue: number;
  spend: number;
  profit: number;
  roas: number;
  leads: number;
  conversions: number;
}

export interface ReportSummary {
  totalRows: number;
  activeRows: number;
  excludedCriticalRows: number;
  totalRevenue: number;
  totalSpend: number;
  netProfit: number;
  roas: number;
  roiPct: number;
  totalLeads: number;
  totalConversions: number;
  conversionRate: number;
  avgCostPerLead: number;
  dataHealthScore: number; // 0-100
  criticalCount: number;
  warningCount: number;
  autoFixableCount: number;
  criticalRowNumbers: number[];
  issues: QCIssue[];
  byRegion: GroupMetric[];
  byChannel: GroupMetric[];
  byMonth: MonthMetric[];
  topCampaigns: DataRecord[];
  autoInsights: string[];
}

export interface ExportPayload {
  branding: BrandingConfig;
  records: DataRecord[];
  summary: ReportSummary;
  excludeCritical: boolean;
  datasetName: string;
}

export const BRAND_SWATCHES = [
  { name: 'Indigo', hex: '#4F46E5' },
  { name: 'Emerald', hex: '#059669' },
  { name: 'Royal Blue', hex: '#2563EB' },
  { name: 'Crimson', hex: '#DC2626' },
  { name: 'Amber', hex: '#D97706' },
  { name: 'Slate', hex: '#0F172A' },
];
