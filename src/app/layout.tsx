import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'ReportFlow — Automated Reporting & KPI Dashboard Studio',
  description:
    'Turn raw CSV and Excel files into validated KPI dashboards and one-click branded PowerPoint (.pptx), PDF, and Excel (.xlsx) reports.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 font-sans text-slate-900">
        {children}
      </body>
    </html>
  );
}
