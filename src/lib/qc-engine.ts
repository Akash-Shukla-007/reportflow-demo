import {
  DataRecord,
  GroupMetric,
  MonthMetric,
  QCIssue,
  ReportSummary,
} from './types';

const CANONICAL_LABELS: Record<string, string> = {
  'north america': 'North America',
  europe: 'Europe',
  apac: 'APAC',
  latam: 'LATAM',
  mea: 'MEA',
  'paid search': 'Paid Search',
  'linkedin ads': 'LinkedIn Ads',
  'organic seo': 'Organic SEO',
  email: 'Email',
  partner: 'Partner',
  events: 'Events',
  enterprise: 'Enterprise',
  'mid-market': 'Mid-Market',
  smb: 'SMB',
  startup: 'Startup',
};

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatMonthLabel(monthKey: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey.trim());
  if (!match) return monthKey;
  const year = match[1].slice(2);
  const idx = parseInt(match[2], 10) - 1;
  if (idx < 0 || idx > 11) return monthKey;
  return `${MONTH_NAMES[idx]} '${year}`;
}

export function normalizeLabel(value: string): string {
  const trimmed = value.trim().replace(/\s+/g, ' ');
  const mapped = CANONICAL_LABELS[trimmed.toLowerCase()];
  if (mapped) return mapped;
  return trimmed;
}

export function formatCurrency(value: number, currency: 'USD' | 'INR' | 'EUR' | 'GBP' = 'USD'): string {
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);
}

export function formatCompactCurrency(value: number, currency: 'USD' | 'INR' | 'EUR' | 'GBP' = 'USD'): string {
  const sym = currency === 'INR' ? '₹' : currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : '$';
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (currency === 'INR') {
    if (abs >= 1e7) return `${sign}${sym}${(abs / 1e7).toFixed(2)}Cr`;
    if (abs >= 1e5) return `${sign}${sym}${(abs / 1e5).toFixed(1)}L`;
  }
  if (abs >= 1e6) return `${sign}${sym}${(abs / 1e6).toFixed(2)}M`;
  if (abs >= 1e3) return `${sign}${sym}${(abs / 1e3).toFixed(1)}K`;
  return `${sign}${sym}${Math.round(abs)}`;
}

export function runQCChecks(records: DataRecord[]): QCIssue[] {
  const issues: QCIssue[] = [];
  const seenIds = new Map<string, number>();

  // Calculate median & IQR-ish threshold for revenue outlier detection
  const validRevenues = records
    .map((r) => r.revenue)
    .filter((v): v is number => v !== null && Number.isFinite(v) && v > 0)
    .sort((a, b) => a - b);

  let outlierThreshold = Infinity;
  if (validRevenues.length >= 6) {
    const q1 = validRevenues[Math.floor(validRevenues.length * 0.25)];
    const q3 = validRevenues[Math.floor(validRevenues.length * 0.75)];
    const iqr = q3 - q1;
    outlierThreshold = q3 + iqr * 2.5;
  }

  for (const r of records) {
    // 1. Duplicate ID check
    const normalizedId = r.id.trim().toUpperCase();
    if (normalizedId) {
      const prevRow = seenIds.get(normalizedId);
      if (prevRow !== undefined) {
        issues.push({
          id: `dup-${r.rowNumber}`,
          rowNumber: r.rowNumber,
          recordId: r.id,
          severity: 'critical',
          type: 'duplicate_id',
          field: 'id',
          value: r.id,
          message: `Duplicate ID "${r.id}" (already appears on row ${prevRow})`,
          suggestion: 'Remove duplicate row before calculating KPIs',
          autoFixable: true,
        });
      } else {
        seenIds.set(normalizedId, r.rowNumber);
      }
    }

    // 2. Formatting checks (leading/trailing spaces or inconsistent casing)
    if (r.region !== normalizeLabel(r.region)) {
      issues.push({
        id: `fmt-reg-${r.rowNumber}`,
        rowNumber: r.rowNumber,
        recordId: r.id,
        severity: 'warning',
        type: 'formatting',
        field: 'region',
        value: `"${r.region}"`,
        message: `Inconsistent region formatting "${r.region}"`,
        suggestion: `Normalize to "${normalizeLabel(r.region)}"`,
        autoFixable: true,
      });
    }

    if (r.channel !== normalizeLabel(r.channel)) {
      issues.push({
        id: `fmt-ch-${r.rowNumber}`,
        rowNumber: r.rowNumber,
        recordId: r.id,
        severity: 'warning',
        type: 'formatting',
        field: 'channel',
        value: `"${r.channel}"`,
        message: `Inconsistent channel formatting "${r.channel}"`,
        suggestion: `Normalize to "${normalizeLabel(r.channel)}"`,
        autoFixable: true,
      });
    }

    // 3. Missing values
    if (r.revenue === null || !Number.isFinite(r.revenue)) {
      issues.push({
        id: `miss-rev-${r.rowNumber}`,
        rowNumber: r.rowNumber,
        recordId: r.id,
        severity: 'critical',
        type: 'missing_value',
        field: 'revenue',
        value: 'NULL / empty',
        message: 'Missing revenue value',
        suggestion: 'Exclude row or confirm actual revenue with source owner',
        autoFixable: false,
      });
    }

    if (r.spend === null || !Number.isFinite(r.spend)) {
      issues.push({
        id: `miss-spd-${r.rowNumber}`,
        rowNumber: r.rowNumber,
        recordId: r.id,
        severity: 'warning',
        type: 'missing_value',
        field: 'spend',
        value: 'NULL / empty',
        message: 'Missing spend value (may skew ROAS)',
        suggestion: 'Verify whether zero cost or missing export',
        autoFixable: false,
      });
    }

    // 4. Negative values
    if (r.spend !== null && r.spend < 0) {
      issues.push({
        id: `neg-spd-${r.rowNumber}`,
        rowNumber: r.rowNumber,
        recordId: r.id,
        severity: 'critical',
        type: 'negative_value',
        field: 'spend',
        value: String(r.spend),
        message: `Negative spend detected (${r.spend})`,
        suggestion: 'Check for refund/sign-flip error in billing export',
        autoFixable: false,
      });
    }

    if (r.revenue !== null && r.revenue < 0) {
      issues.push({
        id: `neg-rev-${r.rowNumber}`,
        rowNumber: r.rowNumber,
        recordId: r.id,
        severity: 'critical',
        type: 'negative_value',
        field: 'revenue',
        value: String(r.revenue),
        message: `Negative revenue detected (${r.revenue})`,
        suggestion: 'Verify chargeback or sign inversion',
        autoFixable: false,
      });
    }

    // 5. Impossible ratio (conversions > leads)
    if (r.leads !== null && r.conversions !== null && r.conversions > r.leads) {
      issues.push({
        id: `ratio-${r.rowNumber}`,
        rowNumber: r.rowNumber,
        recordId: r.id,
        severity: 'critical',
        type: 'impossible_ratio',
        field: 'conversions / leads',
        value: `${r.conversions} > ${r.leads}`,
        message: `Conversions (${r.conversions}) exceed total leads (${r.leads})`,
        suggestion: 'Audit tracking attribution or column swap',
        autoFixable: false,
      });
    }

    // 6. Statistical revenue outlier
    if (r.revenue !== null && r.revenue > outlierThreshold) {
      issues.push({
        id: `out-rev-${r.rowNumber}`,
        rowNumber: r.rowNumber,
        recordId: r.id,
        severity: 'warning',
        type: 'outlier',
        field: 'revenue',
        value: String(Math.round(r.revenue)),
        message: `Extreme revenue outlier (above ${Math.round(outlierThreshold).toLocaleString()} IQR threshold)`,
        suggestion: 'Double-check decimal point or extra zero typo',
        autoFixable: false,
      });
    }
  }

  // Sort critical first, then by row number
  return issues.sort((a, b) => {
    if (a.severity !== b.severity) return a.severity === 'critical' ? -1 : 1;
    return a.rowNumber - b.rowNumber;
  });
}

export function autoCleanRecords(records: DataRecord[]): {
  cleaned: DataRecord[];
  fixesApplied: number;
} {
  const seenIds = new Set<string>();
  const cleaned: DataRecord[] = [];
  let fixesApplied = 0;

  for (const r of records) {
    const idKey = r.id.trim().toUpperCase();
    if (idKey && seenIds.has(idKey)) {
      fixesApplied++;
      continue; // drop duplicate row
    }
    if (idKey) seenIds.add(idKey);

    const newRegion = normalizeLabel(r.region);
    const newChannel = normalizeLabel(r.channel);
    if (newRegion !== r.region) fixesApplied++;
    if (newChannel !== r.channel) fixesApplied++;

    cleaned.push({
      ...r,
      id: r.id.trim(),
      month: r.month.trim(),
      region: newRegion,
      channel: newChannel,
      campaign: r.campaign.trim(),
    });
  }

  return {
    cleaned: cleaned.map((r, i) => ({ ...r, rowNumber: i + 2 })),
    fixesApplied,
  };
}

function groupMetrics(
  records: DataRecord[],
  keyFn: (r: DataRecord) => string,
  totalRevenue: number
): GroupMetric[] {
  const map = new Map<
    string,
    { revenue: number; spend: number; leads: number; conversions: number; count: number }
  >();

  for (const r of records) {
    const key = keyFn(r) || 'Unassigned';
    const curr = map.get(key) ?? { revenue: 0, spend: 0, leads: 0, conversions: 0, count: 0 };
    curr.revenue += r.revenue ?? 0;
    curr.spend += r.spend ?? 0;
    curr.leads += r.leads ?? 0;
    curr.conversions += r.conversions ?? 0;
    curr.count += 1;
    map.set(key, curr);
  }

  return Array.from(map.entries())
    .map(([name, m]) => ({
      name,
      revenue: Math.round(m.revenue),
      spend: Math.round(m.spend),
      profit: Math.round(m.revenue - m.spend),
      roas: m.spend > 0 ? Number((m.revenue / m.spend).toFixed(2)) : 0,
      leads: m.leads,
      conversions: m.conversions,
      conversionRate: m.leads > 0 ? Number(((m.conversions / m.leads) * 100).toFixed(1)) : 0,
      sharePct: totalRevenue > 0 ? Number(((m.revenue / totalRevenue) * 100).toFixed(1)) : 0,
      count: m.count,
    }))
    .sort((a, b) => b.revenue - a.revenue);
}

export function buildReportSummary(
  records: DataRecord[],
  options: { excludeCritical: boolean; currency: 'USD' | 'INR' | 'EUR' | 'GBP' }
): ReportSummary {
  const issues = runQCChecks(records);
  const criticalRowSet = new Set(
    issues.filter((i) => i.severity === 'critical').map((i) => i.rowNumber)
  );
  const criticalRowNumbers = Array.from(criticalRowSet).sort((a, b) => a - b);

  const activeRecords = options.excludeCritical
    ? records.filter((r) => !criticalRowSet.has(r.rowNumber))
    : records;

  let totalRevenue = 0;
  let totalSpend = 0;
  let totalLeads = 0;
  let totalConversions = 0;

  for (const r of activeRecords) {
    totalRevenue += r.revenue ?? 0;
    totalSpend += r.spend ?? 0;
    totalLeads += r.leads ?? 0;
    totalConversions += r.conversions ?? 0;
  }

  const netProfit = totalRevenue - totalSpend;
  const roas = totalSpend > 0 ? Number((totalRevenue / totalSpend).toFixed(2)) : 0;
  const roiPct = totalSpend > 0 ? Number((((totalRevenue - totalSpend) / totalSpend) * 100).toFixed(1)) : 0;
  const conversionRate = totalLeads > 0 ? Number(((totalConversions / totalLeads) * 100).toFixed(1)) : 0;
  const avgCostPerLead = totalLeads > 0 ? Math.round(totalSpend / totalLeads) : 0;

  const criticalCount = issues.filter((i) => i.severity === 'critical').length;
  const warningCount = issues.filter((i) => i.severity === 'warning').length;
  const autoFixableCount = issues.filter((i) => i.autoFixable).length;

  // Health score: penalized more for critical defects than warnings
  const penalty = criticalCount * 6 + warningCount * 2;
  const rawScore = records.length === 0 ? 100 : Math.max(25, Math.min(100, Math.round(100 - (penalty / Math.max(records.length, 1)) * 45)));

  const byRegion = groupMetrics(activeRecords, (r) => normalizeLabel(r.region), totalRevenue);
  const byChannel = groupMetrics(activeRecords, (r) => normalizeLabel(r.channel), totalRevenue);

  const monthMap = new Map<
    string,
    { revenue: number; spend: number; leads: number; conversions: number }
  >();
  for (const r of activeRecords) {
    const key = r.month || 'Unknown';
    const curr = monthMap.get(key) ?? { revenue: 0, spend: 0, leads: 0, conversions: 0 };
    curr.revenue += r.revenue ?? 0;
    curr.spend += r.spend ?? 0;
    curr.leads += r.leads ?? 0;
    curr.conversions += r.conversions ?? 0;
    monthMap.set(key, curr);
  }
  const byMonth: MonthMetric[] = Array.from(monthMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([monthKey, m]) => ({
      monthKey,
      label: formatMonthLabel(monthKey),
      revenue: Math.round(m.revenue),
      spend: Math.round(m.spend),
      profit: Math.round(m.revenue - m.spend),
      roas: m.spend > 0 ? Number((m.revenue / m.spend).toFixed(2)) : 0,
      leads: m.leads,
      conversions: m.conversions,
    }));

  const topCampaigns = [...activeRecords]
    .sort((a, b) => (b.revenue ?? 0) - (a.revenue ?? 0))
    .slice(0, 10);

  // Executive auto-insights computed dynamically from live data
  const autoInsights: string[] = [];
  if (byRegion.length > 0) {
    const topR = byRegion[0];
    autoInsights.push(
      `${topR.name} led total revenue at ${formatCompactCurrency(topR.revenue, options.currency)} (${topR.sharePct}% share) with a ${topR.roas}x ROAS.`
    );
  }
  if (byChannel.length > 0) {
    const topEfficiency = [...byChannel].filter((c) => c.spend > 0).sort((a, b) => b.roas - a.roas)[0];
    if (topEfficiency) {
      autoInsights.push(
        `${topEfficiency.name} delivered the highest efficiency at ${topEfficiency.roas}x ROAS and a ${topEfficiency.conversionRate}% lead-to-conversion rate.`
      );
    }
  }
  if (byMonth.length >= 2) {
    const first = byMonth[0];
    const last = byMonth[byMonth.length - 1];
    if (first.revenue > 0) {
      const growth = ((last.revenue - first.revenue) / first.revenue) * 100;
      const dir = growth >= 0 ? 'grew' : 'declined';
      autoInsights.push(
        `Monthly revenue ${dir} ${Math.abs(growth).toFixed(1)}% from ${first.label} (${formatCompactCurrency(first.revenue, options.currency)}) to ${last.label} (${formatCompactCurrency(last.revenue, options.currency)}).`
      );
    }
  }
  if (criticalCount > 0) {
    autoInsights.push(
      options.excludeCritical
        ? `Automated QC isolated ${criticalRowNumbers.length} critical row(s) from KPI totals (${criticalCount} critical, ${warningCount} warning flags logged).`
        : `Heads up: ${criticalCount} critical anomaly flag(s) are currently included in KPI totals — toggle exclusion in Data QC for verified figures.`
    );
  } else {
    autoInsights.push(
      `All ${records.length} rows passed critical QC validation checks with ${warningCount} advisory warning(s).`
    );
  }

  return {
    totalRows: records.length,
    activeRows: activeRecords.length,
    excludedCriticalRows: options.excludeCritical ? criticalRowNumbers.length : 0,
    totalRevenue: Math.round(totalRevenue),
    totalSpend: Math.round(totalSpend),
    netProfit: Math.round(netProfit),
    roas,
    roiPct,
    totalLeads,
    totalConversions,
    conversionRate,
    avgCostPerLead,
    dataHealthScore: rawScore,
    criticalCount,
    warningCount,
    autoFixableCount,
    criticalRowNumbers,
    issues,
    byRegion,
    byChannel,
    byMonth,
    topCampaigns,
    autoInsights,
  };
}
