import { NextRequest, NextResponse } from 'next/server';
import PptxGenJS from 'pptxgenjs';
import { ExportPayload } from '@/lib/types';
import { formatCompactCurrency, formatCurrency } from '@/lib/qc-engine';

export const runtime = 'nodejs';

function cleanHex(hex: string, fallback = '4F46E5'): string {
  const raw = (hex || '').replace('#', '').trim();
  return /^[0-9A-Fa-f]{6}$/.test(raw) ? raw.toUpperCase() : fallback;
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
    const accent = cleanHex(branding.accentColor);
    const currency = branding.currency || 'USD';

    const pptx = new PptxGenJS();
    pptx.layout = 'LAYOUT_WIDE'; // 13.33 x 7.5 in
    pptx.author = branding.preparedBy || 'ReportFlow Studio';
    pptx.company = branding.clientName || 'Client';
    pptx.title = branding.reportTitle || 'Executive Performance Brief';

    const DARK = '0F172A';
    const SLATE = '334155';
    const MUTED = '64748B';
    const LIGHT_BG = 'F8FAFC';
    const BORDER = 'E2E8F0';
    const WHITE = 'FFFFFF';

    const addFooter = (slide: PptxGenJS.Slide, pageNum: number, totalPages: number) => {
      slide.addShape(pptx.ShapeType.line, {
        x: 0.6,
        y: 6.95,
        w: 12.13,
        h: 0,
        line: { color: BORDER, width: 0.75 },
      });
      slide.addText(
        `${branding.clientName}  •  ${branding.periodLabel}  •  Generated automatically via ReportFlow`,
        {
          x: 0.6,
          y: 7.02,
          w: 9.5,
          h: 0.3,
          fontSize: 9,
          color: MUTED,
          fontFace: 'Calibri',
        }
      );
      slide.addText(`Slide ${pageNum} of ${totalPages}`, {
        x: 10.8,
        y: 7.02,
        w: 1.9,
        h: 0.3,
        fontSize: 9,
        color: MUTED,
        align: 'right',
        fontFace: 'Calibri',
      });
    };

    const addSlideHeader = (slide: PptxGenJS.Slide, kicker: string, title: string) => {
      slide.background = { color: WHITE };
      slide.addShape(pptx.ShapeType.rect, {
        x: 0,
        y: 0,
        w: 13.33,
        h: 0.08,
        fill: { color: accent },
        line: { color: accent },
      });
      slide.addText(kicker.toUpperCase(), {
        x: 0.6,
        y: 0.35,
        w: 8,
        h: 0.28,
        fontSize: 10,
        bold: true,
        color: accent,
        fontFace: 'Calibri',
      });
      slide.addText(title, {
        x: 0.6,
        y: 0.6,
        w: 11.8,
        h: 0.52,
        fontSize: 24,
        bold: true,
        color: DARK,
        fontFace: 'Calibri',
      });
    };

    const TOTAL_SLIDES = 5;

    // SLIDE 1 — Cover Slide
    const s1 = pptx.addSlide();
    s1.background = { color: DARK };
    s1.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: 0,
      w: 0.28,
      h: 7.5,
      fill: { color: accent },
      line: { color: accent },
    });
    s1.addShape(pptx.ShapeType.rect, {
      x: 9.8,
      y: 0,
      w: 3.53,
      h: 7.5,
      fill: { color: '1E293B' },
      line: { color: '1E293B' },
    });
    s1.addShape(pptx.ShapeType.rect, {
      x: 0.9,
      y: 1.85,
      w: 1.25,
      h: 0.08,
      fill: { color: accent },
      line: { color: accent },
    });
    s1.addText(branding.clientName.toUpperCase(), {
      x: 0.9,
      y: 2.1,
      w: 8.4,
      h: 0.4,
      fontSize: 13,
      bold: true,
      color: 'CBD5E1',
      fontFace: 'Calibri',
    });
    s1.addText(branding.reportTitle, {
      x: 0.9,
      y: 2.55,
      w: 8.5,
      h: 1.5,
      fontSize: 38,
      bold: true,
      color: WHITE,
      fontFace: 'Calibri',
      valign: 'top',
    });
    s1.addText(`Reporting Period: ${branding.periodLabel}`, {
      x: 0.9,
      y: 4.3,
      w: 7,
      h: 0.45,
      fontSize: 15,
      color: '94A3B8',
      fontFace: 'Calibri',
    });
    s1.addText(`Prepared by ${branding.preparedBy || 'ReportFlow Automation'}`, {
      x: 0.9,
      y: 6.3,
      w: 7,
      h: 0.4,
      fontSize: 12,
      color: 'CBD5E1',
      fontFace: 'Calibri',
    });

    // Right cover summary callouts
    const coverStats = [
      { label: 'TOTAL REVENUE', val: formatCompactCurrency(summary.totalRevenue, currency) },
      { label: 'BLENDED ROAS', val: `${summary.roas}x` },
      { label: 'DATA HEALTH SCORE', val: `${summary.dataHealthScore}%` },
    ];
    coverStats.forEach((st, i) => {
      const y = 2.0 + i * 1.35;
      s1.addText(st.label, {
        x: 10.25,
        y,
        w: 2.7,
        h: 0.3,
        fontSize: 10,
        bold: true,
        color: '94A3B8',
        fontFace: 'Calibri',
      });
      s1.addText(st.val, {
        x: 10.25,
        y: y + 0.28,
        w: 2.7,
        h: 0.65,
        fontSize: 30,
        bold: true,
        color: WHITE,
        fontFace: 'Calibri',
      });
    });

    // SLIDE 2 — Executive Summary & KPIs
    const s2 = pptx.addSlide();
    addSlideHeader(s2, 'Executive Summary', 'Headline KPIs & Automated Takeaways');

    const kpis = [
      {
        label: 'Total Revenue',
        value: formatCompactCurrency(summary.totalRevenue, currency),
        sub: formatCurrency(summary.totalRevenue, currency),
      },
      {
        label: 'Total Spend',
        value: formatCompactCurrency(summary.totalSpend, currency),
        sub: `Net Profit: ${formatCompactCurrency(summary.netProfit, currency)}`,
      },
      {
        label: 'Blended ROAS',
        value: `${summary.roas}x`,
        sub: `ROI: ${summary.roiPct}%`,
      },
      {
        label: 'Conversions',
        value: summary.totalConversions.toLocaleString(),
        sub: `${summary.conversionRate}% conv. rate (${summary.totalLeads.toLocaleString()} leads)`,
      },
    ];

    kpis.forEach((kpi, idx) => {
      const x = 0.6 + idx * 3.1;
      s2.addShape(pptx.ShapeType.rect, {
        x,
        y: 1.4,
        w: 2.85,
        h: 1.65,
        fill: { color: LIGHT_BG },
        line: { color: BORDER, width: 1 },
      });
      s2.addShape(pptx.ShapeType.rect, {
        x,
        y: 1.4,
        w: 2.85,
        h: 0.08,
        fill: { color: accent },
        line: { color: accent },
      });
      s2.addText(kpi.label.toUpperCase(), {
        x: x + 0.2,
        y: 1.62,
        w: 2.45,
        h: 0.3,
        fontSize: 10,
        bold: true,
        color: MUTED,
        fontFace: 'Calibri',
      });
      s2.addText(kpi.value, {
        x: x + 0.2,
        y: 1.92,
        w: 2.45,
        h: 0.58,
        fontSize: 28,
        bold: true,
        color: DARK,
        fontFace: 'Calibri',
      });
      s2.addText(kpi.sub, {
        x: x + 0.2,
        y: 2.55,
        w: 2.45,
        h: 0.35,
        fontSize: 10,
        color: SLATE,
        fontFace: 'Calibri',
      });
    });

    // Automated insights box
    s2.addShape(pptx.ShapeType.rect, {
      x: 0.6,
      y: 3.4,
      w: 12.13,
      h: 3.1,
      fill: { color: LIGHT_BG },
      line: { color: BORDER, width: 1 },
    });
    s2.addText('KEY EXECUTIVE TAKEAWAYS', {
      x: 0.9,
      y: 3.65,
      w: 6,
      h: 0.35,
      fontSize: 11,
      bold: true,
      color: accent,
      fontFace: 'Calibri',
    });

    const insightBullets = summary.autoInsights.map((line) => ({
      text: line,
      options: {
        bullet: { code: '2022', color: accent },
        paraSpaceAfter: 12,
        fontSize: 14,
        color: DARK,
        fontFace: 'Calibri',
      },
    }));
    s2.addText(insightBullets, {
      x: 0.9,
      y: 4.15,
      w: 11.4,
      h: 2.0,
      valign: 'top',
    });

    addFooter(s2, 2, TOTAL_SLIDES);

    // SLIDE 3 — Regional Performance (Native Editable Bar Chart + Table)
    const s3 = pptx.addSlide();
    addSlideHeader(s3, 'Geographic / Segment View', 'Revenue vs. Spend by Region');

    const regLabels = summary.byRegion.map((r) => r.name);
    const regRev = summary.byRegion.map((r) => r.revenue);
    const regSpend = summary.byRegion.map((r) => r.spend);

    if (regLabels.length > 0) {
      s3.addChart(
        pptx.ChartType.bar,
        [
          { name: 'Revenue', labels: regLabels, values: regRev },
          { name: 'Spend', labels: regLabels, values: regSpend },
        ],
        {
          x: 0.6,
          y: 1.4,
          w: 6.7,
          h: 5.0,
          barDir: 'col',
          barGrouping: 'clustered',
          chartColors: [accent, '94A3B8'],
          showLegend: true,
          legendPos: 't',
          valGridLine: { color: BORDER, size: 0.5 },
          catAxisLabelFontSize: 10,
          valAxisLabelFontSize: 9,
          showValue: false,
        }
      );
    }

    const regTableRows: PptxGenJS.TableRow[] = [
      [
        { text: 'Region / Segment', options: { bold: true, color: WHITE, fill: { color: DARK } } },
        { text: 'Revenue', options: { bold: true, color: WHITE, fill: { color: DARK }, align: 'right' } },
        { text: 'Share', options: { bold: true, color: WHITE, fill: { color: DARK }, align: 'right' } },
        { text: 'ROAS', options: { bold: true, color: WHITE, fill: { color: DARK }, align: 'right' } },
      ],
      ...summary.byRegion.slice(0, 8).map((r, i) => {
        const bg = i % 2 === 1 ? LIGHT_BG : WHITE;
        return [
          { text: r.name, options: { fill: { color: bg }, color: DARK } },
          { text: formatCompactCurrency(r.revenue, currency), options: { fill: { color: bg }, color: DARK, align: 'right' as const } },
          { text: `${r.sharePct}%`, options: { fill: { color: bg }, color: SLATE, align: 'right' as const } },
          { text: `${r.roas}x`, options: { fill: { color: bg }, bold: true, color: accent, align: 'right' as const } },
        ];
      }),
    ];

    s3.addTable(regTableRows, {
      x: 7.55,
      y: 1.6,
      w: 5.18,
      colW: [1.98, 1.25, 0.95, 1.0],
      fontSize: 11,
      fontFace: 'Calibri',
      border: { type: 'solid', pt: 0.5, color: BORDER },
      margin: 0.08,
    });

    addFooter(s3, 3, TOTAL_SLIDES);

    // SLIDE 4 — Channel Efficiency & Monthly Revenue Trend
    const s4 = pptx.addSlide();
    addSlideHeader(s4, 'Trends & Attribution', 'Monthly Revenue Trajectory & Channel Mix');

    if (summary.byMonth.length > 0) {
      s4.addChart(
        pptx.ChartType.line,
        [
          {
            name: 'Revenue',
            labels: summary.byMonth.map((m) => m.label),
            values: summary.byMonth.map((m) => m.revenue),
          },
          {
            name: 'Spend',
            labels: summary.byMonth.map((m) => m.label),
            values: summary.byMonth.map((m) => m.spend),
          },
        ],
        {
          x: 0.6,
          y: 1.4,
          w: 12.13,
          h: 2.55,
          chartColors: [accent, '94A3B8'],
          lineSize: 3,
          lineDataSymbolSize: 6,
          showLegend: true,
          legendPos: 't',
          valGridLine: { color: BORDER, size: 0.5 },
        }
      );
    }

    const chTableRows: PptxGenJS.TableRow[] = [
      [
        { text: 'Channel / Tier', options: { bold: true, color: WHITE, fill: { color: accent } } },
        { text: 'Spend', options: { bold: true, color: WHITE, fill: { color: accent }, align: 'right' } },
        { text: 'Revenue', options: { bold: true, color: WHITE, fill: { color: accent }, align: 'right' } },
        { text: 'ROAS', options: { bold: true, color: WHITE, fill: { color: accent }, align: 'right' } },
        { text: 'Conv. Rate', options: { bold: true, color: WHITE, fill: { color: accent }, align: 'right' } },
      ],
      ...summary.byChannel.slice(0, 6).map((c, i) => {
        const bg = i % 2 === 1 ? LIGHT_BG : WHITE;
        return [
          { text: c.name, options: { fill: { color: bg }, color: DARK, bold: true } },
          { text: formatCompactCurrency(c.spend, currency), options: { fill: { color: bg }, color: SLATE, align: 'right' as const } },
          { text: formatCompactCurrency(c.revenue, currency), options: { fill: { color: bg }, color: DARK, align: 'right' as const } },
          { text: `${c.roas}x`, options: { fill: { color: bg }, color: accent, bold: true, align: 'right' as const } },
          { text: `${c.conversionRate}%`, options: { fill: { color: bg }, color: SLATE, align: 'right' as const } },
        ];
      }),
    ];

    s4.addTable(chTableRows, {
      x: 0.6,
      y: 4.2,
      w: 12.13,
      colW: [3.33, 2.2, 2.4, 2.0, 2.2],
      fontSize: 11,
      fontFace: 'Calibri',
      border: { type: 'solid', pt: 0.5, color: BORDER },
      margin: 0.08,
    });

    addFooter(s4, 4, TOTAL_SLIDES);

    // SLIDE 5 — Data Quality Control Audit
    const s5 = pptx.addSlide();
    addSlideHeader(s5, 'Automated Quality Control', 'Data Validation & Anomaly Audit');

    const qcCards = [
      { label: 'Data Health Score', value: `${summary.dataHealthScore}%`, color: summary.dataHealthScore >= 85 ? '059669' : 'D97706' },
      { label: 'Records Processed', value: `${summary.activeRows} / ${summary.totalRows}`, color: DARK },
      { label: 'Critical Flags', value: String(summary.criticalCount), color: summary.criticalCount > 0 ? 'DC2626' : '059669' },
      { label: 'Advisory Warnings', value: String(summary.warningCount), color: 'D97706' },
    ];

    qcCards.forEach((qc, idx) => {
      const x = 0.6 + idx * 3.1;
      s5.addShape(pptx.ShapeType.rect, {
        x,
        y: 1.4,
        w: 2.85,
        h: 1.15,
        fill: { color: LIGHT_BG },
        line: { color: BORDER, width: 1 },
      });
      s5.addText(qc.label.toUpperCase(), {
        x: x + 0.18,
        y: 1.56,
        w: 2.5,
        h: 0.25,
        fontSize: 9.5,
        bold: true,
        color: MUTED,
        fontFace: 'Calibri',
      });
      s5.addText(qc.value, {
        x: x + 0.18,
        y: 1.85,
        w: 2.5,
        h: 0.5,
        fontSize: 26,
        bold: true,
        color: qc.color,
        fontFace: 'Calibri',
      });
    });

    const qcNote = excludeCritical
      ? `Status: Critical anomaly rows (${summary.excludedCriticalRows}) are EXCLUDED from KPI totals in this deck.`
      : `Status: All rows are currently INCLUDED in KPI totals. Review flagged items below before board distribution.`;

    s5.addText(qcNote, {
      x: 0.6,
      y: 2.75,
      w: 12.1,
      h: 0.35,
      fontSize: 11,
      italic: true,
      color: SLATE,
      fontFace: 'Calibri',
    });

    const qcRows: PptxGenJS.TableRow[] = [
      [
        { text: 'Row', options: { bold: true, color: WHITE, fill: { color: DARK }, align: 'center' } },
        { text: 'Record ID', options: { bold: true, color: WHITE, fill: { color: DARK } } },
        { text: 'Severity', options: { bold: true, color: WHITE, fill: { color: DARK }, align: 'center' } },
        { text: 'Detected Issue', options: { bold: true, color: WHITE, fill: { color: DARK } } },
        { text: 'Recommended Action', options: { bold: true, color: WHITE, fill: { color: DARK } } },
      ],
      ...(summary.issues.length > 0
        ? summary.issues.slice(0, 7).map((iss, i) => {
            const bg = i % 2 === 1 ? LIGHT_BG : WHITE;
            return [
              { text: `#${iss.rowNumber}`, options: { fill: { color: bg }, align: 'center' as const, color: SLATE } },
              { text: iss.recordId, options: { fill: { color: bg }, color: DARK, bold: true } },
              {
                text: iss.severity.toUpperCase(),
                options: {
                  fill: { color: bg },
                  bold: true,
                  align: 'center' as const,
                  color: iss.severity === 'critical' ? 'DC2626' : 'D97706',
                },
              },
              { text: iss.message, options: { fill: { color: bg }, color: DARK } },
              { text: iss.suggestion, options: { fill: { color: bg }, color: SLATE } },
            ];
          })
        : [
            [
              {
                text: 'No quality control issues detected — all rows passed validation.',
                options: { colspan: 5, align: 'center' as const, color: '059669', bold: true, fill: { color: 'ECFDF5' } },
              },
            ],
          ]),
    ];

    s5.addTable(qcRows, {
      x: 0.6,
      y: 3.25,
      w: 12.13,
      colW: [0.85, 1.55, 1.35, 4.3, 4.08],
      fontSize: 10.5,
      fontFace: 'Calibri',
      border: { type: 'solid', pt: 0.5, color: BORDER },
      margin: 0.08,
    });

    addFooter(s5, 5, TOTAL_SLIDES);

    const buffer = (await pptx.write({ outputType: 'nodebuffer' })) as Buffer;
    const filename = `${safeSlug(branding.clientName)}-${safeSlug(branding.periodLabel)}.pptx`;

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (err) {
    console.error('PPTX export error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to generate PPTX.' },
      { status: 500 }
    );
  }
}
