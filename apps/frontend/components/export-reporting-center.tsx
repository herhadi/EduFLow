'use client';

import { useEffect, useState } from 'react';
import { requestBlob } from '../lib/api-client';
import { type ReportFormat, type ReportType } from '../lib/api';
import { Button } from './ui/button';
import { SurfaceCard } from './ui/card';
import { fieldClass, FormField } from './ui/form';
import { getSchoolDateKey } from '../lib/school-time';

const reports: Array<{ type: ReportType; title: string; description: string }> = [
  { type: 'attendance-summary', title: 'Rekap Kehadiran', description: 'Ringkasan hadir, sakit, izin, dan alpha per kelas/mapel.' },
  { type: 'teacher-teaching', title: 'Rekap Guru Mengajar', description: 'Daftar guru mengajar, kelas, mapel, dan status submit.' },
  { type: 'empty-classes', title: 'Kelas Kosong', description: 'Agenda kelas yang terdeteksi kosong.' },
  { type: 'student-attendance', title: 'Presensi Siswa', description: 'Detail presensi per siswa dan mata pelajaran.' },
];

export function ExportReportingCenter() {
  const [date, setDate] = useState(getSchoolDateKey());
  const [reportType, setReportType] = useState<ReportType>('attendance-summary');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(true);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const selectedReport = reports.find((report) => report.type === reportType) ?? reports[0];
  const reportPath = '/reporting/exports/' + reportType + '?format=pdf&date=' + encodeURIComponent(date);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    setPreviewLoading(true);
    setPreviewError(null);
    setPreviewUrl(null);

    requestBlob(reportPath)
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setPreviewUrl(objectUrl);
      })
      .catch((error: unknown) => {
        if (active) setPreviewError(error instanceof Error ? error.message : 'Preview laporan gagal dimuat.');
      })
      .finally(() => {
        if (active) setPreviewLoading(false);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [reportPath]);

  async function download(format: ReportFormat) {
    const path = '/reporting/exports/' + reportType + '?format=' + format + '&date=' + encodeURIComponent(date);
    try {
      const blob = await requestBlob(path);
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = reportType + '-' + date + (format === 'pdf' ? '.pdf' : '.xlsx');
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'Unduhan laporan gagal.');
    }
  }

  return (
    <section className="mt-6 space-y-5">
      <SurfaceCard className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_220px] sm:items-end">
          <FormField label="Jenis Laporan">
            <select className={fieldClass} onChange={(event) => setReportType(event.target.value as ReportType)} value={reportType}>
              {reports.map((report) => <option key={report.type} value={report.type}>{report.title}</option>)}
            </select>
          </FormField>
          <FormField label="Tanggal Laporan">
            <input className={fieldClass} onChange={(event) => setDate(event.target.value)} type="date" value={date} />
          </FormField>
        </div>
        <div className="flex flex-col gap-1">
          <h2 className="text-base font-bold">{selectedReport.title}</h2>
          <p className="text-sm leading-6 text-muted">{selectedReport.description}</p>
        </div>
      </SurfaceCard>

      <SurfaceCard className="overflow-hidden p-0">
        <div className="flex flex-col gap-3 border-b border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-bold">Preview Laporan</h2>
            <p className="text-xs text-muted">Periksa isi laporan sebelum dicetak atau diunduh.</p>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <Button onClick={() => void download('pdf')} size="sm" variant="outline">Unduh PDF</Button>
            <Button onClick={() => void download('excel')} size="sm">Unduh Excel</Button>
          </div>
        </div>
        <div className="bg-slate-100 p-2 dark:bg-slate-900 sm:p-4">
          {previewLoading ? (
            <div className="flex min-h-[520px] items-center justify-center rounded-lg bg-white text-sm text-muted">Menyiapkan preview laporan...</div>
          ) : previewError ? (
            <div className="flex min-h-[260px] flex-col items-center justify-center gap-2 rounded-lg bg-white px-4 text-center">
              <p className="font-semibold text-red-600">Preview tidak dapat dimuat</p>
              <p className="text-sm text-muted">{previewError}</p>
            </div>
          ) : previewUrl ? (
            <iframe className="h-[70vh] min-h-[520px] w-full rounded-lg border border-border bg-white" src={previewUrl} title={'Preview ' + selectedReport.title} />
          ) : null}
        </div>
      </SurfaceCard>
    </section>
  );
}
