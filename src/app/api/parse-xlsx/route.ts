import { NextRequest, NextResponse } from 'next/server';
import ExcelJS from 'exceljs';
import { mapRowsToRecords } from '@/lib/csv-parser';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file');
    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: 'No Excel file uploaded.' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(arrayBuffer);

    const sheet = workbook.worksheets[0];
    if (!sheet || sheet.rowCount < 2) {
      return NextResponse.json({ error: 'Worksheet appears empty.' }, { status: 400 });
    }

    const headerRow = sheet.getRow(1);
    const headers: string[] = [];
    headerRow.eachCell((cell, colNumber) => {
      headers[colNumber] = String(cell.value ?? `col_${colNumber}`).trim();
    });

    const rawRows: Record<string, unknown>[] = [];
    for (let r = 2; r <= sheet.rowCount; r++) {
      const row = sheet.getRow(r);
      const obj: Record<string, unknown> = {};
      let hasData = false;
      headers.forEach((h, colNumber) => {
        if (!h) return;
        const val = row.getCell(colNumber).value;
        const resolved =
          val && typeof val === 'object' && 'result' in val
            ? (val as { result: unknown }).result
            : val && typeof val === 'object' && 'text' in val
            ? (val as { text: unknown }).text
            : val;
        if (resolved !== null && resolved !== undefined && String(resolved).trim() !== '') {
          hasData = true;
        }
        obj[h] = resolved ?? '';
      });
      if (hasData) rawRows.push(obj);
    }

    const records = mapRowsToRecords(rawRows);
    return NextResponse.json({ records, rowCount: records.length, sheetName: sheet.name });
  } catch (err) {
    console.error('XLSX parse error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Could not parse Excel workbook.' },
      { status: 500 }
    );
  }
}
