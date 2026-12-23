# ReportFlow — Automated Reporting & KPI Dashboard Studio

A clean-room portfolio application showing how messy CSV/Excel operational data can be turned into validated, interactive KPI dashboards and **one-click branded PowerPoint (`.pptx`), PDF (`.pdf`), and Excel (`.xlsx`) reports** in seconds.

> **100% synthetic data.** No proprietary code or real client records are included.

## Key Features
- **CSV & Excel (`.xlsx`) Ingestion:** Pre-loaded with two realistic messy datasets (*H2 Global Campaign Performance* and *SaaS Segment Revenue Cohorts*), plus drag-and-drop file upload with flexible column mapping and a downloadable CSV template.
- **Automated Data QC Engine:** Flags duplicate IDs, whitespace/casing drift, missing values, negative spend/revenue, impossible conversion ratios, and statistical IQR outliers — with a live **Data Health Score**, one-click **Auto-Clean**, and a toggle to isolate critical anomalies from KPIs & exports.
- **Interactive KPI Dashboard:** Slice by region/segment and channel/tier with live Recharts visualizations and auto-generated executive takeaways.
- **White-Label Branding:** Customize client name, report title, reporting period, currency (`USD`, `INR`, `EUR`, `GBP`), and brand accent color — applied live to both the preview and every exported deliverable.
- **Real One-Click Exports:**
  - **PowerPoint (`.pptx`)** — 5-slide branded deck with native editable charts, KPI cards, takeaways, and QC audit slide (`pptxgenjs`)
  - **Excel (`.xlsx`)** — 3-sheet styled workbook with live `SUM` formulas, currency formatting, and color-coded QC audit log (`exceljs`)
  - **PDF Brief (`.pdf`)** — 2-page print-ready executive brief (`jspdf` + `jspdf-autotable`)

## Tech Stack
- Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS
- Recharts, Lucide Icons, PapaParse
- Node.js export routes: PptxGenJS, ExcelJS, jsPDF + AutoTable

## Quick Start
```bash
npm install
npm run dev
```
Open `http://localhost:3002`. *(API routes are built into Next.js on the same port — no separate backend port is required.)*

## Deployment
Ready for zero-config deployment on Vercel or Render (no external database or API keys required).
