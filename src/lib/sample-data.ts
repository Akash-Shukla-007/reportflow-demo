import { DataRecord } from './types';

export interface SampleDataset {
  id: string;
  name: string;
  defaultClient: string;
  defaultTitle: string;
  defaultPeriod: string;
  description: string;
  records: DataRecord[];
}

const REGIONS = ['North America', 'Europe', 'APAC', 'LATAM'];
const CHANNELS = ['Paid Search', 'LinkedIn Ads', 'Organic SEO', 'Email', 'Partner'];
const MONTHS = ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'];

function buildMarketingDataset(): DataRecord[] {
  const rows: DataRecord[] = [];
  let idx = 1;

  // Deterministic pseudo-random helper so SSR & client always match
  const seed = (n: number) => {
    const x = Math.sin(n * 9301 + 49297) * 233280;
    return x - Math.floor(x);
  };

  for (let m = 0; m < MONTHS.length; m++) {
    for (let r = 0; r < REGIONS.length; r++) {
      for (let c = 0; c < 2; c++) {
        const chIndex = (m + r + c * 2) % CHANNELS.length;
        const region = REGIONS[r];
        const channel = CHANNELS[chIndex];
        const month = MONTHS[m];

        const regionScale = [1.45, 1.15, 0.95, 0.62][r];
        const monthTrend = 1 + m * 0.085;
        const roasBase = channel === 'Email' ? 5.6 : channel === 'Organic SEO' ? 6.2 : channel === 'Partner' ? 4.3 : channel === 'LinkedIn Ads' ? 2.9 : 3.4;

        const spend = Math.round((4200 + seed(idx * 3) * 4800) * regionScale * monthTrend);
        const roas = roasBase + (seed(idx * 7) - 0.35) * 1.1;
        const revenue = Math.round(spend * Math.max(1.4, roas));
        const leads = Math.max(20, Math.round(spend / (24 + seed(idx * 11) * 32)));
        const convRate = 0.09 + seed(idx * 13) * 0.14;
        const conversions = Math.max(3, Math.round(leads * convRate));

        rows.push({
          rowNumber: idx + 1,
          id: `CMP-${1000 + idx}`,
          month,
          region,
          channel,
          campaign: `${region.split(' ')[0]} ${channel} Wave ${m + 1}`,
          spend,
          revenue,
          leads,
          conversions,
        });
        idx++;
      }
    }
  }

  // Inject realistic data quality defects so automated QC shines immediately
  // 1. Whitespace + lowercase formatting issues (auto-fixable)
  rows[2].region = '  apac ';
  rows[7].channel = 'paid search  ';
  rows[14].region = 'europe';

  // 2. Duplicate Campaign ID (auto-fixable exact duplicate)
  rows.splice(18, 0, {
    ...rows[17],
    rowNumber: rows.length + 2,
  });

  // 3. Critical negative spend (data entry error)
  rows[11].spend = -3450;

  // 4. Critical impossible ratio (conversions > leads)
  rows[24].leads = 42;
  rows[24].conversions = 68;

  // 5. Critical missing revenue
  rows[31].revenue = null;

  // 6. Warning missing spend on organic campaign
  rows[36].channel = 'Organic SEO';
  rows[36].spend = null;

  // 7. Warning revenue outlier (likely extra zero typo)
  rows[41].revenue = (rows[41].revenue ?? 25000) * 5.2;

  // Re-index rowNumber cleanly like a real CSV/Excel sheet (row 1 = header)
  return rows.map((r, i) => ({ ...r, rowNumber: i + 2 }));
}

function buildSaaSRetentionDataset(): DataRecord[] {
  const segments = ['Enterprise', 'Mid-Market', 'SMB', 'Startup'];
  const plans = ['Annual Pro', 'Growth', 'Scale', 'Starter'];
  const rows: DataRecord[] = [];
  let idx = 1;

  const seed = (n: number) => {
    const x = Math.sin(n * 4729 + 12913) * 192837;
    return x - Math.floor(x);
  };

  for (let m = 0; m < MONTHS.length; m++) {
    for (let s = 0; s < segments.length; s++) {
      const region = segments[s];
      const channel = plans[(m + s) % plans.length];
      const month = MONTHS[m];
      const base = [1.8, 1.25, 0.8, 0.5][s] * (1 + m * 0.06);

      const spend = Math.round((3000 + seed(idx * 5) * 3200) * base);
      const revenue = Math.round(spend * (3.1 + seed(idx * 9) * 2.4));
      const leads = Math.round(35 * base + seed(idx * 17) * 55);
      const conversions = Math.round(leads * (0.12 + seed(idx * 19) * 0.16));

      rows.push({
        rowNumber: idx + 1,
        id: `ACC-${2000 + idx}`,
        month,
        region,
        channel,
        campaign: `${region} ${channel} Cohort`,
        spend,
        revenue,
        leads,
        conversions,
      });
      idx++;
    }
  }

  // Realistic messy entries
  rows[3].region = 'mid-market ';
  rows[9].revenue = null;
  rows[13].spend = -1200;
  rows[16].leads = 15;
  rows[16].conversions = 29;
  rows.splice(20, 0, { ...rows[19] });

  return rows.map((r, i) => ({ ...r, rowNumber: i + 2 }));
}

export const SAMPLE_DATASETS: SampleDataset[] = [
  {
    id: 'marketing-q4',
    name: 'H2 Global Campaign Performance',
    defaultClient: 'Northstar Commerce Group',
    defaultTitle: 'H2 Marketing & Revenue Performance Brief',
    defaultPeriod: 'Jul – Dec 2026',
    description: '49 campaign rows across 4 regions & 5 channels with 8 realistic QC anomalies pre-injected.',
    records: buildMarketingDataset(),
  },
  {
    id: 'saas-cohorts',
    name: 'SaaS Segment Revenue Cohorts',
    defaultClient: 'CloudPulse Analytics Inc.',
    defaultTitle: 'Executive Segment & Pipeline Report',
    defaultPeriod: 'Jul – Dec 2026',
    description: '25 cohort rows across 4 customer segments & plan tiers with 5 realistic QC anomalies.',
    records: buildSaaSRetentionDataset(),
  },
];

export const TEMPLATE_CSV_CONTENT = `id,month,region,channel,campaign,spend,revenue,leads,conversions
CMP-3001,2026-10,North America,Paid Search,NA Search Launch,8500,32400,240,34
CMP-3002,2026-10,Europe,LinkedIn Ads,EU B2B ABM,6200,19800,118,16
CMP-3003,2026-11,APAC,Email,APAC Retention Blast,2100,14900,310,48
CMP-3004,2026-11,LATAM,Organic SEO,LATAM Guide Series,1800,11400,195,22
`;
