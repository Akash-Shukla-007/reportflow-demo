import { NextRequest, NextResponse } from 'next/server';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { ExportPayload } from '@/lib/types';
import { formatCompactCurrency, formatCurrency } from '@/lib/qc-engine';

export const runtime = 'nodejs';

function hexToRgb(hex: string): [number, number, number] {
  const raw = (hex || '').replace('#', '').trim();
  if (!/^[0-9A-Fa-f]{6}$/.test(raw)) return [79, 70, 229];
  return [
    parseInt(raw.slice(0, 2), 16),
    parseInt(raw.slice(2, 4), 16),
    parseInt(raw.slice(4, 6), 16),
  ];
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
    const { branding, summary, excludeCritical } = payload;
    const [ar, ag, ab] = hexToRgb(branding.accentColor);
    const currency = branding.currency || 'USD';

    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 14;

    // ─── PAGE 1: Executive Brief ─────────────────────────────────────────────
    // Branded Header Banner
    doc.setFillColor(15, 23, 42); // slate-900
    doc.rect(0, 0, pageWidth, 40, 'F');
    doc.setFillColor(ar, ag, ab);
    doc.rect(0, 38.5, pageWidth, 2.5, 'F');

    doc.setTextColor(203, 213, 225);
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.text((branding.clientName || 'CLIENT').toUpperCase(), margin, 13);

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.text(branding.reportTitle || 'Executive Performance Brief', margin, 23);

    doc.setTextColor(148, 163, 184);
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'normal');
    doc.text(
      `Period: ${branding.periodLabel}   •   Prepared by: ${branding.preparedBy || 'ReportFlow'}`,
      margin,
      32
    );

    // KPI Cards Row
    const cardW = (pageWidth - margin * 2 - 9) / 4;
    const kpiData = [
      { label: 'TOTAL REVENUE', value: formatCompactCurrency(summary.totalRevenue, currency), sub: formatCurrency(summary.totalRevenue, currency) },
      { label: 'TOTAL SPEND', value: formatCompactCurrency(summary.totalSpend, currency), sub: `Profit: ${formatCompactCurrency(summary.netProfit, currency)}` },
      { label: 'BLENDED ROAS', value: `${summary.roas}x`, sub: `ROI: ${summary.roiPct}%` },
      { label: 'DATA HEALTH', value: `${summary.dataHealthScore}%`, sub: `${summary.criticalCount} crit / ${summary.warningCount} warn` },
    ];

    kpiData.forEach((k, i) => {
      const x = margin + i * (cardW + 3);
      const y = 48;
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(x, y, cardW, 24, 1.5, 1.5, 'FD');

      doc.setFillColor(ar, ag, ab);
      doc.rect(x, y, cardW, 1.5, 'F');

      doc.setTextColor(100, 116, 139);
      doc.setFontSize(7);
      doc.setFont('helvetica', 'bold');
      doc.text(k.label, x + 3, y + 6.5);

      doc.setTextColor(15, 23, 42);
      doc.setFontSize(14);
      doc.text(k.value, x + 3, y + 14.5);

      doc.setTextColor(71, 85, 105);
      doc.setFontSize(7);
      doc.setFont('helvetica', 'normal');
      doc.text(k.sub, x + 3, y + 20.5);
    });

    // Executive Takeaways Box
    let yPos = 80;
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    const insightHeight = 14 + summary.autoInsights.length * 7.5;
    doc.roundedRect(margin, yPos, pageWidth - margin * 2, insightHeight, 1.5, 1.5, 'FD');

    doc.setTextColor(ar, ag, ab);
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.text('KEY EXECUTIVE TAKEAWAYS', margin + 4, yPos + 7);

    doc.setTextColor(30, 41, 59);
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'normal');
    summary.autoInsights.forEach((line, idx) => {
      const wrapped = doc.splitTextToSize(`•  ${line}`, pageWidth - margin * 2 - 10);
      doc.text(wrapped[0], margin + 4, yPos + 14 + idx * 7);
    });

    yPos += insightHeight + 9;

    // Regional Breakdown Table
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('Regional / Segment Performance', margin, yPos);

    autoTable(doc, {
      startY: yPos + 3,
      margin: { left: margin, right: margin },
      head: [['Region / Segment', 'Revenue', 'Spend', 'Net Profit', 'ROAS', 'Share']],
      body: summary.byRegion.map((r) => [
        r.name,
        formatCurrency(r.revenue, currency),
        formatCurrency(r.spend, currency),
        formatCurrency(r.profit, currency),
        `${r.roas}x`,
        `${r.sharePct}%`,
      ]),
      headStyles: { fillColor: [ar, ag, ab], textColor: 255, fontSize: 8.5, fontStyle: 'bold' },
      bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59] },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      columnStyles: {
        1: { halign: 'right' },
        2: { halign: 'right' },
        3: { halign: 'right' },
        4: { halign: 'right', fontStyle: 'bold' },
        5: { halign: 'right' },
      },
    });

    // @ts-expect-error jspdf-autotable attaches lastAutoTable
    yPos = (doc.lastAutoTable?.finalY ?? yPos + 45) + 10;

    // Channel Performance Table
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('Channel / Tier Efficiency', margin, yPos);

    autoTable(doc, {
      startY: yPos + 3,
      margin: { left: margin, right: margin },
      head: [['Channel / Tier', 'Revenue', 'Spend', 'ROAS', 'Leads', 'Conv. Rate']],
      body: summary.byChannel.map((c) => [
        c.name,
        formatCurrency(c.revenue, currency),
        formatCurrency(c.spend, currency),
        `${c.roas}x`,
        c.leads.toLocaleString(),
        `${c.conversionRate}%`,
      ]),
      headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 8.5, fontStyle: 'bold' },
      bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59] },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      columnStyles: {
        1: { halign: 'right' },
        2: { halign: 'right' },
        3: { halign: 'right', fontStyle: 'bold' },
        4: { halign: 'right' },
        5: { halign: 'right' },
      },
    });

    // ─── PAGE 2: Monthly Trend + QC Audit ────────────────────────────────────
    doc.addPage();
    doc.setFillColor(ar, ag, ab);
    doc.rect(0, 0, pageWidth, 2.5, 'F');

    doc.setTextColor(ar, ag, ab);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.text('APPENDIX & VALIDATION', margin, 14);

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(15);
    doc.text('Monthly Trend & Quality Control Audit', margin, 22);

    autoTable(doc, {
      startY: 28,
      margin: { left: margin, right: margin },
      head: [['Month', 'Revenue', 'Spend', 'Profit', 'ROAS', 'Leads', 'Conv.']],
      body: summary.byMonth.map((m) => [
        m.label,
        formatCurrency(m.revenue, currency),
        formatCurrency(m.spend, currency),
        formatCurrency(m.profit, currency),
        `${m.roas}x`,
        m.leads.toLocaleString(),
        m.conversions.toLocaleString(),
      ]),
      headStyles: { fillColor: [ar, ag, ab], textColor: 255, fontSize: 8.5, fontStyle: 'bold' },
      bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59] },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      columnStyles: {
        1: { halign: 'right' },
        2: { halign: 'right' },
        3: { halign: 'right' },
        4: { halign: 'right', fontStyle: 'bold' },
        5: { halign: 'right' },
        6: { halign: 'right' },
      },
    });

    // @ts-expect-error jspdf-autotable attaches lastAutoTable
    let y2 = (doc.lastAutoTable?.finalY ?? 85) + 12;

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text(
      `Automated Data QC Log (${summary.criticalCount} Critical, ${summary.warningCount} Warnings)`,
      margin,
      y2
    );

    doc.setTextColor(71, 85, 105);
    doc.setFontSize(8.2);
    doc.setFont('helvetica', 'normal');
    doc.text(
      excludeCritical
        ? `Mode: Critical anomaly rows (${summary.excludedCriticalRows}) are EXCLUDED from all KPIs and charts above.`
        : `Mode: All ${summary.totalRows} rows are INCLUDED in calculations above.`,
      margin,
      y2 + 5.5
    );

    autoTable(doc, {
      startY: y2 + 9,
      margin: { left: margin, right: margin },
      head: [['Row', 'ID', 'Severity', 'Issue Detected', 'Suggested Action']],
      body:
        summary.issues.length > 0
          ? summary.issues.map((iss) => [
              `#${iss.rowNumber}`,
              iss.recordId,
              iss.severity.toUpperCase(),
              iss.message,
              iss.suggestion,
            ])
          : [['-', '-', 'PASS', 'All validation rules passed with zero anomalies.', 'Ready to distribute']],
      headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 8, fontStyle: 'bold' },
      bodyStyles: { fontSize: 7.8, textColor: [30, 41, 59] },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      columnStyles: {
        0: { cellWidth: 11, halign: 'center' },
        1: { cellWidth: 22, fontStyle: 'bold' },
        2: { cellWidth: 19, halign: 'center', fontStyle: 'bold' },
      },
      didParseCell: (data) => {
        if (data.section === 'body' && data.column.index === 2) {
          const val = String(data.cell.raw);
          if (val === 'CRITICAL') data.cell.styles.textColor = [220, 38, 38];
          else if (val === 'WARNING') data.cell.styles.textColor = [180, 83, 9];
          else data.cell.styles.textColor = [5, 150, 105];
        }
      },
    });

    // Footer on all pages
    const pageCount = doc.getNumberOfPages();
    for (let p = 1; p <= pageCount; p++) {
      doc.setPage(p);
      doc.setDrawColor(226, 232, 240);
      doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12);
      doc.setTextColor(100, 116, 139);
      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'normal');
      doc.text(`${branding.clientName}  •  ${branding.periodLabel}  •  Automated ReportFlow Brief`, margin, pageHeight - 7);
      doc.text(`Page ${p} of ${pageCount}`, pageWidth - margin, pageHeight - 7, { align: 'right' });
    }

    const pdfArrayBuffer = doc.output('arraybuffer');
    const filename = `${safeSlug(branding.clientName)}-${safeSlug(branding.periodLabel)}.pdf`;

    return new NextResponse(new Uint8Array(pdfArrayBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (err) {
    console.error('PDF export error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to generate PDF.' },
      { status: 500 }
    );
  }
}
