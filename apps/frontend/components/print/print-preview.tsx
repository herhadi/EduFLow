'use client';

import { type ReactNode, useState } from 'react';

export type PrintPaperSize = 'F4' | 'F4_LANDSCAPE' | 'A4' | 'A4_LANDSCAPE' | 'A3_LANDSCAPE';

type PrintPreviewProps = {
  title: string;
  pages: ReactNode[];
  pagesForPaperSize?: (paperSize: PrintPaperSize) => ReactNode[];
  paperSize?: PrintPaperSize;
  paperId?: string;
  footerText?: string;
  onClose: () => void;
  onDownloadExcel?: () => void;
  contentFlows?: boolean;
};

const PAPER_DIMENSIONS: Record<PrintPaperSize, { width: string; height: string; label: string }> = {
  F4: { width: '210mm', height: '330mm', label: 'F4 Portrait (210 × 330 mm)' },
  F4_LANDSCAPE: { width: '330mm', height: '215mm', label: 'F4 Landscape (330 × 215 mm)' },
  A4: { width: '210mm', height: '297mm', label: 'A4 Portrait (210 × 297 mm)' },
  A4_LANDSCAPE: { width: '297mm', height: '210mm', label: 'A4 Landscape (297 × 210 mm)' },
  A3_LANDSCAPE: { width: '420mm', height: '297mm', label: 'A3 Landscape (420 × 297 mm)' },
};

async function copyDocumentStyles(target: Document) {
  const pending: Promise<void>[] = [];
  document.head.querySelectorAll('link[rel="stylesheet"], style').forEach((node) => {
    const clone = node.cloneNode(true) as HTMLElement;
    if (clone instanceof HTMLLinkElement) {
      pending.push(new Promise((resolve) => {
        clone.addEventListener('load', () => resolve(), { once: true });
        clone.addEventListener('error', () => resolve(), { once: true });
        if (clone.sheet) resolve();
      }));
    }
    target.head.appendChild(clone);
  });
  await Promise.all(pending);
  if (target.fonts?.ready) await target.fonts.ready;
}

export function PrintPreview({
  title,
  pages,
  pagesForPaperSize,
  paperSize = 'F4',
  paperId = 'jimpitan-print-paper',
  onClose,
  onDownloadExcel,
  contentFlows = false,
}: PrintPreviewProps) {
  const [selectedPaperSize, setSelectedPaperSize] = useState<PrintPaperSize>(paperSize);
  const activePages = pagesForPaperSize?.(selectedPaperSize) ?? pages;
  const pageCount = activePages.length;
  const dimensions = PAPER_DIMENSIONS[selectedPaperSize];
  const printedAt = new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }).format(new Date());

  async function printDocument() {
    const source = document.getElementById(paperId);
    if (!source || !pageCount) return;

    const iframe = document.createElement('iframe');
    iframe.setAttribute('aria-hidden', 'true');
    iframe.title = `Cetak ${title}`;
    iframe.style.position = 'fixed';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.border = '0';
    iframe.style.visibility = 'hidden';
    document.body.appendChild(iframe);

    const printDocument = iframe.contentDocument;
    const printWindow = iframe.contentWindow;
    if (!printDocument || !printWindow) {
      iframe.remove();
      return;
    }

    printDocument.open();
    printDocument.write('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body></body></html>');
    printDocument.close();
    await copyDocumentStyles(printDocument);

    const clonedDocument = source.cloneNode(true) as HTMLElement;
    clonedDocument.id = paperId;
    clonedDocument.removeAttribute('data-current-page');
    printDocument.body.appendChild(clonedDocument);

    const printStyles = printDocument.createElement('style');
    printStyles.textContent = `
      @page { size: ${dimensions.width} ${dimensions.height}; margin: 0; }
      html, body { margin: 0 !important; padding: 0 !important; width: ${dimensions.width} !important; min-width: ${dimensions.width} !important; background: #fff !important; }
      #${paperId} {
        display: block !important; width: ${dimensions.width} !important; min-width: ${dimensions.width} !important;
        max-width: none !important; min-height: ${dimensions.height} !important; margin: 0 !important;
        padding: 0 !important; zoom: 1 !important; transform: none !important; overflow: visible !important;
        background: #fff !important; box-shadow: none !important;
      }
      #${paperId} .print-preview-page {
        display: block !important; position: relative !important; box-sizing: border-box !important;
        width: ${dimensions.width} !important; min-width: ${dimensions.width} !important;
        min-height: ${dimensions.height} !important; height: auto !important; margin: 0 !important;
        padding: 12mm 13mm 22mm !important; zoom: 1 !important; transform: none !important;
        display: block !important; flex-direction: column !important; overflow: visible !important; break-after: page; page-break-after: always;
      }
      #${paperId} .print-preview-page:last-child { break-after: auto; page-break-after: auto; }
      .print-preview-page, .print-preview-page * { color: #111827 !important; color-scheme: light !important; }
      .print-preview-page * { background-color: transparent !important; }
      .print-preview-page--flow { break-after: auto !important; page-break-after: auto !important; box-decoration-break: clone; -webkit-box-decoration-break: clone; }
      .print-preview-page--flow > div, .print-preview-page--flow .letter-document { break-inside: auto !important; }
      .print-preview-page--flow p, .print-preview-page--flow header, .print-preview-page--flow .letter-signature { break-inside: avoid; orphans: 3; widows: 3; }
      #${paperId} .print-preview-page, #${paperId} .print-preview-page * { visibility: visible !important; }
      #${paperId} .print-preview-page > * { break-inside: avoid; }
      #${paperId} .print-preview-footer { display: block !important; position: absolute !important; left: 13mm !important; bottom: 7mm !important; margin: 0 !important; padding: 0 !important; border: 0 !important; color: #64748b !important; font: 8pt Arial, sans-serif !important; }
      #${paperId} .print-preview-page table tr { break-inside: avoid; page-break-inside: avoid; }
      #${paperId} .print-preview-page thead { display: table-header-group; }
      #${paperId} .print-preview-page tfoot { display: table-footer-group; }
      @media print { html, body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
    `;
    printDocument.head.appendChild(printStyles);

    const cleanup = () => iframe.remove();
    printWindow.addEventListener('afterprint', cleanup, { once: true });
    printWindow.focus();
    printWindow.print();
    window.setTimeout(cleanup, 120000);
  }

  return (
    <section aria-label={`Pratinjau cetak ${title}`} aria-modal="true" className="fixed inset-0 z-[9999] flex flex-col bg-slate-200 text-slate-900" role="dialog">
      <header className="z-10 flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-300 bg-white px-4 py-3 shadow-sm sm:px-6">
        <div className="min-w-0">
          <h2 className="truncate text-base font-black">{title}</h2>
          <p className="text-xs text-slate-500">{dimensions.label} · {contentFlows ? 'Jumlah halaman mengikuti panjang isi' : 'Halaman ' + pageCount}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700">
            <span className="whitespace-nowrap font-semibold">Ukuran kertas</span>
            <select
              aria-label="Pilih ukuran kertas"
              className="max-w-[150px] bg-transparent font-bold outline-none"
              onChange={(event) => setSelectedPaperSize(event.target.value as PrintPaperSize)}
              value={selectedPaperSize}
            >
              <option value="F4">F4 (Folio) · Portrait</option>
              <option value="F4_LANDSCAPE">F4 (Folio) · Landscape</option>
              <option value="A4">A4 · Portrait</option>
              <option value="A4_LANDSCAPE">A4 · Landscape</option>
              <option value="A3_LANDSCAPE">A3 · Landscape</option>
            </select>
          </label>
          <button className="rounded-xl border border-emerald-600 bg-emerald-600 px-3 py-2 text-sm font-bold text-white transition hover:border-emerald-700 hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40" disabled={!pageCount || !onDownloadExcel} onClick={onDownloadExcel} type="button">Download Excel</button>
          <button className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-brand-700 disabled:opacity-40" disabled={!pageCount} onClick={printDocument} type="button">Cetak</button>
          <button aria-label="Tutup pratinjau" className="rounded-xl border border-rose-600 bg-rose-600 px-3 py-2 text-sm font-bold text-white transition hover:border-rose-700 hover:bg-rose-700" onClick={onClose} type="button">Tutup</button>
        </div>
      </header>

      <div className="print-preview-scroll min-h-0 flex-1 overflow-auto px-2 py-5 sm:px-6 sm:py-8">
        <div
          className="print-preview-paper mx-auto flex w-fit flex-col gap-5 bg-white text-slate-900"
          id={paperId}
          style={{ width: dimensions.width, colorScheme: 'light', backgroundColor: '#fff', color: '#111827' }}
        >
          {activePages.map((page, index) => (
            <article
              className={"print-preview-page relative box-border flex flex-col bg-white px-[13mm] py-[12mm] text-slate-900 shadow-xl " + (contentFlows ? "print-preview-page--flow" : "")}
              key={index}
              style={{ width: dimensions.width, minHeight: dimensions.height, backgroundColor: '#fff', color: '#111827', colorScheme: 'light' }}
            >
              <div className="min-h-0 flex-1">{page}</div>
              <footer className="print-preview-footer absolute bottom-[7mm] left-[13mm] text-[8pt] text-slate-500">EduFlow · Dicetak {printedAt}</footer>
            </article>
          ))}
        </div>
      </div>

      <style jsx global>{`
        .print-preview-page, .print-preview-page * { color: #111827 !important; color-scheme: light !important; }
        .print-preview-page * { background-color: transparent !important; }
        .print-preview-page--flow { display: block; }
        .print-preview-page--flow > div { min-height: 0; }
        .print-preview-paper { zoom: 1; }
        @media (max-width: 480px) { .print-preview-paper { zoom: .46; } }
        @media (min-width: 481px) and (max-width: 600px) { .print-preview-paper { zoom: .56; } }
        @media (min-width: 601px) and (max-width: 900px) { .print-preview-paper { zoom: .72; } }
        @media (min-width: 901px) { .print-preview-paper { zoom: 1; } }
        .print-preview-page table tr { break-inside: avoid; page-break-inside: avoid; }
      `}</style>
    </section>
  );
}
