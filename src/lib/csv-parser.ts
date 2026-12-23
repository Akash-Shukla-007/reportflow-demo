import Papa from 'papaparse';
import { DataRecord } from './types';

function toNumberOrNull(raw: unknown): number | null {
  if (raw === null || raw === undefined) return null;
  const cleaned = String(raw).replace(/[$,₹€£,\s%]/g, '').trim();
  if (!cleaned) return null;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

function findValue(row: Record<string, unknown>, candidates: string[]): unknown {
  const keys = Object.keys(row);
  for (const candidate of candidates) {
    const match = keys.find((k) => k.trim().toLowerCase() === candidate.toLowerCase());
    if (match !== undefined) return row[match];
  }
  for (const candidate of candidates) {
    const match = keys.find((k) => k.trim().toLowerCase().includes(candidate.toLowerCase()));
    if (match !== undefined) return row[match];
  }
  return undefined;
}

export function mapRowsToRecords(rawRows: Record<string, unknown>[]): DataRecord[] {
  return rawRows
    .filter((row) => Object.values(row).some((v) => v !== null && v !== undefined && String(v).trim() !== ''))
    .map((row, idx) => {
      const id = String(findValue(row, ['id', 'campaign_id', 'code', 'account_id', 'record_id']) ?? `ROW-${idx + 1}`);
      const month = String(findValue(row, ['month', 'period', 'date', 'quarter']) ?? '2026-12');
      const region = String(findValue(row, ['region', 'country', 'market', 'segment', 'territory']) ?? 'Global');
      const channel = String(findValue(row, ['channel', 'source', 'plan', 'medium', 'category']) ?? 'Direct');
      const campaign = String(findValue(row, ['campaign', 'name', 'title', 'initiative', 'cohort']) ?? `Record ${idx + 1}`);
      const spend = toNumberOrNull(findValue(row, ['spend', 'cost', 'budget', 'expense', 'ad_spend']));
      const revenue = toNumberOrNull(findValue(row, ['revenue', 'sales', 'mrr', 'income', 'amount', 'arr']));
      const leads = toNumberOrNull(findValue(row, ['leads', 'inquiries', 'clicks', 'signups', 'responses']));
      const conversions = toNumberOrNull(findValue(row, ['conversions', 'orders', 'deals', 'wins', 'customers']));

      return {
        rowNumber: idx + 2,
        id,
        month,
        region,
        channel,
        campaign,
        spend,
        revenue,
        leads,
        conversions,
      };
    });
}

export async function parseCsvFile(file: File): Promise<DataRecord[]> {
  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, unknown>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        if (!results.data || results.data.length === 0) {
          reject(new Error('No rows found in CSV file.'));
          return;
        }
        resolve(mapRowsToRecords(results.data));
      },
      error: (err) => reject(err),
    });
  });
}
