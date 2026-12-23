import { NextRequest, NextResponse } from 'next/server';
import ExcelJS from 'exceljs';
import { ExportPayload } from '@/lib/types';

export const runtime = 'nodejs';

function argb(hex: string, fallback = 'FF4F46E5'): string {
  const raw = (hex || '').replace('#', '').trim();
  return /^[0-9A-Fa-f]{6}$/.test(raw) ? `FF${raw.toUpperCase()}` : fallback;
}

function currencyFmt(currency: string): string {
  if (currency === 'INR') return '₹#,##0';
  if (currency === 'EUR') return '€#,##0';
  if (currency === 'GBP') return '£#,##0';
  return '$#,##0';
}

function safeSlug(text: string): string {
  return (text || 'report')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48) || 'report';
}

export async function POST(req: NextRequest) {
  try {
    const payload = (await req.json()) as ExportPayload;
    const { branding, records, summary, excludeCritical } = payload;
    const accentArgb = argb(branding.accentColor);
    const numFmt = currencyFmt(branding.currency || 'USD');

    const wb = new ExcelJS.Workbook();
    wb.creator = branding.preparedBy || 'ReportFlow Automation';
    wb.created = new Date();

    // ─── SHEET 1: Executive Summary ──────────────────────────────────────────
    const ws1 = wb.addWorksheet('Executive Summary', {
      views: [{ showGridLines: true }],
    });

    ws1.columns = [
      { width: 26 },
      { width: 18 },
      { width: 18 },
      { width: 16 },
      { width: 16 },
      { width: 16 },
    ];

    // Title Banner
    ws1.mergeCells('A1:F1');
    const titleCell = ws1.getCell('A1');
    titleCell.value = `${branding.clientName} — ${branding.reportTitle}`;
    titleCell.font = { size: 16, bold: true, color: { argb: 'FFFFFFFF' }, name: 'Calibri' };
    titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: accentArgb } };
    titleCell.alignment = { vertical: 'middle', indent: 1 };
    ws1.getRow(1).height = 34;

    ws1.mergeCells('A2:F2');
    const subCell = ws1.getCell('A2');
    subCell.value = `Period: ${branding.periodLabel}   |   Data Health: ${summary.dataHealthScore}%   |   Active Rows: ${summary.activeRows}/${summary.totalRows}   |   Critical Excluded: ${excludeCritical ? 'Yes' : 'No'}`;
    subCell.font = { size: 10, italic: true, color: { argb: 'FF475569' }, name: 'Calibri' };
    subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
    subCell.alignment = { vertical: 'middle', indent: 1 };
    ws1.getRow(2).height = 22;

    // Headline KPIs Table
    ws1.addRow([]);
    const kpiTitle = ws1.addRow(['HEADLINE KPIS']);
    kpiTitle.font = { bold: true, size: 11, color: { argb: accentArgb } };

    const kpiHeader = ws1.addRow(['Metric', 'Value', 'Notes']);
    kpiHeader.eachCell((cell) => {
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
      cell.alignment = { vertical: 'middle' };
    });

    const kpiRows: Array<[string, number, string, string]> = [
      ['Total Revenue', summary.totalRevenue, numFmt, 'Sum of active records'],
      ['Total Spend', summary.totalSpend, numFmt, 'Marketing / acquisition cost'],
      ['Net Profit', summary.netProfit, numFmt, 'Revenue minus spend'],
      ['Blended ROAS', summary.roas, '0.00"x"', 'Revenue / Spend'],
      ['Conversion Rate', summary.conversionRate / 100, '0.0%', `${summary.totalConversions.toLocaleString()} conversions from ${summary.totalLeads.toLocaleString()} leads`],
      ['Data Health Score', summary.dataHealthScore / 100, '0%', `${summary.criticalCount} critical, ${summary.warningCount} warning flags`],
    ];

    kpiRows.forEach(([label, val, fmt, note], idx) => {
      const r = ws1.addRow([label, val, note]);
      r.getCell(2).numFmt = fmt;
      r.getCell(2).font = { bold: true };
      if (idx % 2 === 1) {
        r.eachCell((c) => {
          c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
        });
      }
    });

    // Regional Breakdown
    ws1.addRow([]);
    const regTitle = ws1.addRow(['REGIONAL / SEGMENT BREAKDOWN']);
    regTitle.font = { bold: true, size: 11, color: { argb: accentArgb } };

    const regHdr = ws1.addRow(['Region / Segment', 'Revenue', 'Spend', 'Profit', 'ROAS', 'Share %']);
    regHdr.eachCell((cell, colNum) => {
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: accentArgb } };
      cell.alignment = { horizontal: colNum === 1 ? 'left' : 'right', vertical: 'middle' };
    });

    summary.byRegion.forEach((rg, idx) => {
      const r = ws1.addRow([rg.name, rg.revenue, rg.spend, rg.profit, rg.roas, rg.sharePct / 100]);
      r.getCell(2).numFmt = numFmt;
      r.getCell(3).numFmt = numFmt;
      r.getCell(4).numFmt = numFmt;
      r.getCell(5).numFmt = '0.00"x"';
      r.getCell(6).numFmt = '0.0%';
      if (idx % 2 === 1) {
        r.eachCell((c) => {
          c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
        });
      }
    });

    // Channel Breakdown
    ws1.addRow([]);
    const chTitle = ws1.addRow(['CHANNEL / TIER PERFORMANCE']);
    chTitle.font = { bold: true, size: 11, color: { argb: accentArgb } };

    const chHdr = ws1.addRow(['Channel / Tier', 'Revenue', 'Spend', 'ROAS', 'Leads', 'Conv. Rate']);
    chHdr.eachCell((cell, colNum) => {
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
      cell.alignment = { horizontal: colNum === 1 ? 'left' : 'right', vertical: 'middle' };
    });

    summary.byChannel.forEach((ch, idx) => {
      const r = ws1.addRow([ch.name, ch.revenue, ch.spend, ch.roas, ch.leads, ch.conversionRate / 100]);
      r.getCell(2).numFmt = numFmt;
      r.getCell(3).numFmt = numFmt;
      r.getCell(4).numFmt = '0.00"x"';
      r.getCell(5).numFmt = '#,##0';
      r.getCell(6).numFmt = '0.0%';
      if (idx % 2 === 1) {
        r.eachCell((c) => {
          c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
        });
      }
    });

    // ─── SHEET 2: Cleaned Data ───────────────────────────────────────────────
    const ws2 = wb.addWorksheet('Cleaned Data', {
      views: [{ state: 'frozen', ySplit: 1 }],
    });

    ws2.columns = [
      { header: 'Row #', key: 'rowNumber', width: 9 },
      { header: 'ID', key: 'id', width: 14 },
      { header: 'Month', key: 'month', width: 12 },
      { header: 'Region / Segment', key: 'region', width: 18 },
      { header: 'Channel / Tier', key: 'channel', width: 16 },
      { header: 'Campaign', key: 'campaign', width: 30 },
      { header: 'Spend', key: 'spend', width: 14 },
      { header: 'Revenue', key: 'revenue', width: 15 },
      { header: 'Leads', key: 'leads', width: 11 },
      { header: 'Conversions', key: 'conversions', width: 13 },
      { header: 'QC Status', key: 'status', width: 16 },
    ];

    ws2.getRow(1).eachCell((cell) => {
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: accentArgb } };
      cell.alignment = { vertical: 'middle' };
    });
    ws2.getRow(1).height = 24;

    const critSet = new Set(summary.criticalRowNumbers);
    const activeData = excludeCritical
      ? records.filter((r) => !critSet.has(r.rowNumber))
      : records;

    activeData.forEach((rec, idx) => {
      const hasCrit = critSet.has(rec.rowNumber);
      const row = ws2.addRow({
        rowNumber: rec.rowNumber,
        id: rec.id,
        month: rec.month,
        region: rec.region,
        channel: rec.channel,
        campaign: rec.campaign,
        spend: rec.spend,
        revenue: rec.revenue,
        leads: rec.leads,
        conversions: rec.conversions,
        status: hasCrit ? 'CRITICAL FLAG' : 'VALID',
      });
      row.getCell('spend').numFmt = numFmt;
      row.getCell('revenue').numFmt = numFmt;
      row.getCell('leads').numFmt = '#,##0';
      row.getCell('conversions').numFmt = '#,##0';
      if (hasCrit) {
        row.getCell('status').font = { bold: true, color: { argb: 'FFDC2626' } };
      } else {
        row.getCell('status').font = { bold: true, color: { argb: 'FF059669' } };
      }
      if (idx % 2 === 1) {
        row.eachCell((c) => {
          c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
        });
      }
    });

    // Live Excel formula totals row
    const lastDataRow = activeData.length + 1;
    if (activeData.length > 0) {
      const totalRow = ws2.addRow({
        id: 'TOTAL',
        spend: { formula: `SUM(G2:G${lastDataRow})` },
        revenue: { formula: `SUM(H2:H${lastDataRow})` },
        leads: { formula: `SUM(I2:I${lastDataRow})` },
        conversions: { formula: `SUM(J2:J${lastDataRow})` },
      });
      totalRow.font = { bold: true };
      totalRow.getCell('spend').numFmt = numFmt;
      totalRow.getCell('revenue').numFmt = numFmt;
      totalRow.getCell('leads').numFmt = '#,##0';
      totalRow.getCell('conversions').numFmt = '#,##0';
      totalRow.eachCell((c) => {
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
      });
    }

    // ─── SHEET 3: QC Audit Log ───────────────────────────────────────────────
    const ws3 = wb.addWorksheet('QC Audit Log', {
      views: [{ state: 'frozen', ySplit: 1 }],
    });

    ws3.columns = [
      { header: 'Row #', width: 9 },
      { header: 'Record ID', width: 14 },
      { header: 'Severity', width: 12 },
      { header: 'Field', width: 18 },
      { header: 'Detected Value', width: 18 },
      { header: 'Issue Description', width: 42 },
      { header: 'Suggested Fix', width: 40 },
    ];

    ws3.getRow(1).eachCell((cell) => {
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
      cell.alignment = { vertical: 'middle' };
    });
    ws3.getRow(1).height = 24;

    if (summary.issues.length === 0) {
      const ok = ws3.addRow(['-', '-', 'PASS', '-', '-', 'No anomalies detected. Dataset passed all QC checks.', '-']);
      ok.getCell(3).font = { bold: true, color: { argb: 'FF059669' } };
    } else {
      summary.issues.forEach((iss) => {
        const row = ws3.addRow([
          iss.rowNumber,
          iss.recordId,
          iss.severity.toUpperCase(),
          iss.field,
          iss.value,
          iss.message,
          iss.suggestion,
        ]);
        const sevCell = row.getCell(3);
        if (iss.severity === 'critical') {
          sevCell.font = { bold: true, color: { argb: 'FFDC2626' } };
          sevCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } };
        } else {
          sevCell.font = { bold: true, color: { argb: 'FFB45309' } };
          sevCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
        }
      });
    }

    const buffer = (await wb.xlsx.writeBuffer()) as ArrayBuffer;
    const filename = `${safeSlug(branding.clientName)}-${safeSlug(branding.periodLabel)}.xlsx`;

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (err) {
    console.error('XLSX export error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to generate Excel workbook.' },
      { status: 500 }
    );
  }
}
