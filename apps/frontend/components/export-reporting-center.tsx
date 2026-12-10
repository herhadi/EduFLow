'use client';

import { useEffect, useState } from 'react';
import { request, requestBlob } from '../lib/api-client';
import { type ReportFormat, type ReportType } from '../lib/api';
import { Button } from './ui/button';
import { SurfaceCard } from './ui/card';
import { fieldClass, FormField } from './ui/form';
import { getSchoolDateKey } from '../lib/school-time';

type Period = 'daily' | 'monthly' | 'range' | 'semester';
type SchoolYear = { id: string; name: string };
type Semester = { id: string; type: string; startsAt: string; endsAt: string };
type AcademicOptions = { data: { schoolYears: SchoolYear[]; semesters: Semester[]; selectedSchoolYearId: string | null; selectedSemesterId: string | null } };

const reports: Array<{ type: ReportType; title: string; description: string }> = [
  { type: 'attendance-summary', title: 'Rekap Kehadiran', description: 'Ringkasan hadir, sakit, izin, dan alpha per kelas/mapel.' },
  { type: 'teacher-teaching', title: 'Rekap Guru Mengajar', description: 'Daftar guru mengajar, kelas, mapel, dan status submit.' },
  { type: 'empty-classes', title: 'Kelas Kosong', description: 'Agenda kelas yang terdeteksi kosong.' },
  { type: 'student-attendance', title: 'Presensi Siswa', description: 'Rekap kehadiran per siswa selama periode laporan.' },
  { type: 'supervision-notes', title: 'Catatan Supervisi', description: 'Temuan, rekomendasi, penanggung jawab, dan tindak lanjut supervisi.' },
];

export function ExportReportingCenter() {
  const [date, setDate] = useState(getSchoolDateKey());
  const [period, setPeriod] = useState<Period>('daily');
  const [from, setFrom] = useState(getSchoolDateKey());
  const [to, setTo] = useState(getSchoolDateKey());
  const [paper, setPaper] = useState<'A4' | 'F4' | 'A3' | 'Letter'>('A4');
  const [orientation, setOrientation] = useState<'landscape' | 'portrait'>('landscape');
  const [schoolYears, setSchoolYears] = useState<SchoolYear[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [schoolYearId, setSchoolYearId] = useState('');
  const [semesterId, setSemesterId] = useState('');
  const [optionsLoading, setOptionsLoading] = useState(false);
  const [month, setMonth] = useState(getSchoolDateKey().slice(0, 7));
  const [reportType, setReportType] = useState<ReportType>('attendance-summary');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(true);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const selectedReport = reports.find((report) => report.type === reportType) ?? reports[0];
  useEffect(() => {
    let active = true;
    setOptionsLoading(true);
    request<AcademicOptions>('/reporting/report-period-options' + (schoolYearId ? '?schoolYearId=' + encodeURIComponent(schoolYearId) : ''))
      .then((result) => {
        if (!active) return;
        setSchoolYears(result.data.schoolYears ?? []);
        setSemesters(result.data.semesters ?? []);
        if (!schoolYearId && result.data.selectedSchoolYearId) setSchoolYearId(result.data.selectedSchoolYearId);
        if (result.data.selectedSemesterId && !semesterId) setSemesterId(result.data.selectedSemesterId);
        if (semesterId && !result.data.semesters.some((item) => item.id === semesterId)) setSemesterId(result.data.selectedSemesterId ?? '');
      })
      .catch(() => { if (active) { setSchoolYears([]); setSemesters([]); } })
      .finally(() => { if (active) setOptionsLoading(false); });
    return () => { active = false; };
  }, [schoolYearId]);

  const selectedSemester = semesters.find((item) => item.id === semesterId);
  const periodQuery = period === 'monthly'
    ? 'month=' + encodeURIComponent(month)
    : period === 'range'
      ? 'from=' + encodeURIComponent(from) + '&to=' + encodeURIComponent(to)
      : period === 'semester' && selectedSemester
        ? 'from=' + encodeURIComponent(selectedSemester.startsAt.slice(0, 10)) + '&to=' + encodeURIComponent(selectedSemester.endsAt.slice(0, 10))
        : 'date=' + encodeURIComponent(date);
  const periodLabel = period === 'monthly' ? month : period === 'range' ? from + '_' + to : period === 'semester' ? (selectedSemester?.type ?? 'semester') : date;
  const layoutQuery = '&paper=' + paper + '&orientation=' + orientation;
  const reportPath = '/reporting/exports/' + reportType + '?format=pdf&inline=true&' + periodQuery + layoutQuery;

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
    if (period === 'range' && (!from || !to || from > to)) { window.alert('Rentang tanggal tidak valid.'); return; }
    if (period === 'semester' && !selectedSemester) { window.alert('Pilih semester terlebih dahulu.'); return; }
    const path = '/reporting/exports/' + reportType + '?format=' + format + '&' + periodQuery + (format === 'pdf' ? layoutQuery : '');
    try {
      const blob = await requestBlob(path);
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = reportType + '-' + periodLabel + (format === 'pdf' ? '.pdf' : '.xlsx');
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
          <FormField label="Periode">
            <select className={fieldClass} onChange={(event) => setPeriod(event.target.value as Period)} value={period}>
              <option value="daily">Harian</option><option value="monthly">Bulanan</option>
              <option value="range">Rentang tanggal</option><option value="semester">Semester</option>
            </select>
          </FormField>
        </div>
        {period === 'daily' || period === 'monthly' ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label={period === 'monthly' ? 'Bulan Laporan' : 'Tanggal Laporan'}>
              {period === 'monthly'
                ? <input className={fieldClass} onChange={(event) => setMonth(event.target.value)} type="month" value={month} />
                : <input className={fieldClass} onChange={(event) => setDate(event.target.value)} type="date" value={date} />}
            </FormField>
          </div>
        ) : period === 'range' ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Dari tanggal"><input className={fieldClass} onChange={(event) => setFrom(event.target.value)} type="date" value={from} /></FormField>
            <FormField label="Sampai tanggal"><input className={fieldClass} onChange={(event) => setTo(event.target.value)} type="date" value={to} min={from} /></FormField>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Tahun Ajaran">
              <select className={fieldClass} disabled={optionsLoading} onChange={(event) => { setSchoolYearId(event.target.value); setSemesterId(''); }} value={schoolYearId}>
                {schoolYears.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </FormField>
            <FormField label="Semester">
              <select className={fieldClass} disabled={optionsLoading || !semesters.length} onChange={(event) => setSemesterId(event.target.value)} value={semesterId}>
                {semesters.map((item) => <option key={item.id} value={item.id}>{item.type} ({item.startsAt.slice(0, 10)} – {item.endsAt.slice(0, 10)})</option>)}
              </select>
            </FormField>
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Ukuran Kertas">
            <select className={fieldClass} onChange={(event) => setPaper(event.target.value as typeof paper)} value={paper}>
              <option value="A4">A4</option><option value="F4">F4</option><option value="A3">A3</option><option value="Letter">Letter</option>
            </select>
          </FormField>
          <FormField label="Orientasi">
            <select className={fieldClass} onChange={(event) => setOrientation(event.target.value as typeof orientation)} value={orientation}>
              <option value="landscape">Landscape</option><option value="portrait">Portrait</option>
            </select>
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
            <p className="text-xs text-muted">Periode: {periodLabel}. Kertas {paper}, {orientation === 'landscape' ? 'Landscape' : 'Portrait'}. Data disajikan dalam tabel.</p>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex">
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
