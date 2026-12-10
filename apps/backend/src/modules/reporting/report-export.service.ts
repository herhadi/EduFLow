import { Injectable } from '@nestjs/common';
import * as XLSX from 'xlsx';

export type ReportRow = Record<string, string | number | null>;
export type ExcelSheet = { name: string; rows: ReportRow[] };

@Injectable()
export class ReportExportService {
  toExcel(reportName: string, rows: ReportRow[]) {
    return this.toExcelWorkbook([{ name: reportName, rows }]);
  }

  toExcelWorkbook(sheets: ExcelSheet[]) {
    const workbook = XLSX.utils.book_new();
    for (const [index, sheet] of sheets.entries()) {
      const sourceRows = sheet.rows.length ? sheet.rows : [{ Informasi: 'Tidak ada data' }];
      const rows = sourceRows.map((row, rowIndex) => Object.fromEntries([
        ['No.', rowIndex + 1],
        ...Object.entries(row).map(([key, value]) => [key.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()), value]),
      ]));
      const worksheet = XLSX.utils.json_to_sheet(rows);
      worksheet['!cols'] = this.getColumnWidths(rows);
      worksheet['!autofilter'] = { ref: worksheet['!ref'] ?? 'A1:A1' };
      XLSX.utils.book_append_sheet(workbook, worksheet, this.toSheetName(sheet.name, index));
    }
    return XLSX.write(workbook, { bookType: 'xlsx', type: 'buffer' }) as Buffer;
  }

  async toPdf(reportName: string, rows: ReportRow[], options: { paper?: string | [number, number]; orientation?: 'landscape' | 'portrait' } = {}) {
    const PDFDocumentModule = await import('pdfkit');
    const PDFDocument = PDFDocumentModule.default ?? PDFDocumentModule;
    const document = new PDFDocument({ margin: 32, size: options.paper ?? 'A4', layout: options.orientation ?? 'landscape', bufferPages: true });
    const chunks: Buffer[] = [];
    document.on('data', (chunk: Buffer) => chunks.push(chunk));

    const pageWidth = document.page.width - document.page.margins.left - document.page.margins.right;
    const sourceColumns = Object.keys(rows[0] ?? { Informasi: '' });
    const columns = ['No.', ...sourceColumns];
    rows = rows.map((row, index) => ({ 'No.': index + 1, ...row }));
    const widths = this.getPdfColumnWidths(columns, rows, pageWidth);
    const cellPadding = 4;
    const headerHeight = 23;
    const footerReserve = 34;
    const rowMaxHeight = 96;
    const pageBodyBottom = () => document.page.height - document.page.margins.bottom - footerReserve;
    let y = 0;

    const drawHeader = () => {
      document.font('Helvetica-Bold').fontSize(15).fillColor('#0f172a').text(reportName, document.page.margins.left, 28, { width: pageWidth });
      y = 49;
      let x = document.page.margins.left;
      document.font('Helvetica-Bold').fontSize(8).fillColor('#f1f5f9');
      for (let i = 0; i < columns.length; i++) {
        document.rect(x, y, widths[i], headerHeight).fill('#e2e8f0').stroke('#94a3b8');
        document.fillColor('#0f172a').text(columns[i].replace(/_/g, ' '), x + cellPadding, y + 7, {
          width: widths[i] - cellPadding * 2, height: headerHeight - 10, ellipsis: true,
        });
        x += widths[i];
      }
      y += headerHeight;
    };

    drawHeader();
    if (!rows.length) {
      document.font('Helvetica').fontSize(10).fillColor('#475569').text('Tidak ada data pada periode ini.', document.page.margins.left, y + 12);
    } else {
      for (const row of rows) {
        const values = columns.map((column) => String(row[column] ?? '-'));
        document.font('Helvetica').fontSize(7.5);
        const heights = values.map((value, index) =>
          document.heightOfString(value, { width: Math.max(24, widths[index] - cellPadding * 2), lineBreak: true }),
        );
        const availableHeight = pageBodyBottom() - y;
        const naturalHeight = Math.max(20, ...heights.map((height) => height + cellPadding * 2));
        const rowHeight = Math.min(rowMaxHeight, naturalHeight);
        if (rowHeight > availableHeight || naturalHeight > availableHeight) {
          document.addPage();
          drawHeader();
        }
        let x = document.page.margins.left;
        for (let i = 0; i < columns.length; i++) {
          document.rect(x, y, widths[i], rowHeight).fillAndStroke('#ffffff', '#cbd5e1');
          document.font('Helvetica').fontSize(7.5).fillColor('#0f172a')
            .text(values[i], x + cellPadding, y + cellPadding, {
              width: widths[i] - cellPadding * 2,
              height: rowHeight - cellPadding * 2,
              lineBreak: true,
              ellipsis: true,
            });
          x += widths[i];
        }
        y += rowHeight;
      }
    }

    const printedAt = 'Dicetak pada: ' + new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' });
    const pageRange = document.bufferedPageRange();
    for (let page = pageRange.start; page < pageRange.start + pageRange.count; page++) {
      document.switchToPage(page);
      const footerY = document.page.height - 23;
      document.font('Helvetica').fontSize(7).fillColor('#64748b')
        .text(printedAt, document.page.margins.left, footerY, { lineBreak: false });
      document.text('Halaman ' + (page + 1) + ' dari ' + pageRange.count, document.page.margins.left, footerY, {
        width: pageWidth, align: 'right', lineBreak: false,
      });
    }
    document.end();
    return new Promise<Buffer>((resolve, reject) => {
      document.on('end', () => resolve(Buffer.concat(chunks)));
      document.on('error', reject);
    });
  }

  private getPdfColumnWidths(columns: string[], rows: ReportRow[], totalWidth: number) {
    const weights = columns.map((column) => {
      const maxLength = Math.max(column.length, ...rows.slice(0, 100).map((row) => String(row[column] ?? '').length));
      return Math.max(1, Math.min(3.5, Math.sqrt(maxLength)));
    });
    const total = weights.reduce((sum, value) => sum + value, 0) || 1;
    return weights.map((weight) => Math.max(36, (weight / total) * totalWidth));
  }

  private getColumnWidths(rows: ReportRow[]) {
    const sample = rows.slice(0, 25);
    return Object.keys(rows[0] ?? {}).map((key) => ({
      wch: Math.max(10, Math.min(42, [key, ...sample.map((row) => row[key])]
        .map((value) => String(value ?? '').length)
        .reduce((max, length) => Math.max(max, length), 0) + 2)),
    }));
  }

  private toSheetName(reportName: string, index = 0) {
    const suffix = index ? ` ${index + 1}` : '';
    return `${reportName}${suffix}`.replace(/[\\\\/?*[\\]:]/g, '').slice(0, 31) || 'Report';
  }
}
