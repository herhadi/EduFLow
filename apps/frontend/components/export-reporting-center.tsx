'use client';

import { useEffect, useMemo, useState } from 'react';
import { request, requestBlob } from '../lib/api-client';
import { type ReportFormat, type ReportType } from '../lib/api';
import { Button } from './ui/button';
import { PrintPreview, type PrintPaperSize } from './print/print-preview';
import { SurfaceCard } from './ui/card';
import { fieldClass, FormField } from './ui/form';
import { getSchoolDateKey } from '../lib/school-time';

type Period = 'daily' | 'monthly' | 'range' | 'semester';
type SchoolYear = { id: string; name: string };
type Semester = { id: string; type: string; startsAt: string; endsAt: string };
type ReportRow = Record<string, string | number | null>;
type ReportData = { data: ReportRow[]; total: number; reportName: string };
type AcademicOptions = { data: { schoolYears: SchoolYear[]; semesters: Semester[]; selectedSchoolYearId: string | null; selectedSemesterId: string | null } };

const reports: Array<{ type: ReportType; title: string; description: string }> = [
  { type: 'attendance-summary', title: 'Rekap Kehadiran', description: 'Ringkasan hadir, sakit, izin, dan alpha per kelas/mapel.' },
  { type: 'teacher-teaching', title: 'Rekap Guru Mengajar', description: 'Daftar guru mengajar, kelas, mapel, dan status submit.' },
  { type: 'empty-classes', title: 'Kelas Kosong', description: 'Agenda kelas yang terdeteksi kosong.' },
  { type: 'student-attendance', title: 'Presensi Siswa', description: 'Rekap kehadiran per siswa selama periode laporan.' },
  { type: 'supervision-notes', title: 'Catatan Supervisi', description: 'Temuan, rekomendasi, penanggung jawab, dan tindak lanjut supervisi.' },
];

function timeToMinutes(value: unknown) {
  if (typeof value !== 'string') return null;
  const match = value.match(/^(\d{1,2}):(\d{2})/);
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

function formatClock(value: unknown) {
  if (typeof value !== 'string') return null;
  const match = value.match(/^(\d{1,2}):(\d{2})/);
  return match ? match[1].padStart(2, "0") + ":" + match[2] : null;
}

function groupReportRows(rows: ReportRow[], reportType: ReportType): Array<{ row: ReportRow; periods: number; jamMengajar: string | null }> {
  if (reportType !== 'attendance-summary' && reportType !== 'teacher-teaching') {
    return rows.map((row) => ({ row, periods: 1, jamMengajar: null }));
  }
  const groups: Array<{ row: ReportRow; periods: number; last: ReportRow }> = [];
  for (const row of rows) {
    const current = groups[groups.length - 1];
    const previous = current?.last;
    const sameGroup = previous
      && previous.tanggal === row.tanggal
      && previous.kelas === row.kelas
      && previous.mapel === row.mapel
      && previous.guru === row.guru;
    const previousPeriod = Number(previous?.effective_period_number);
    const currentPeriod = Number(row.effective_period_number);
    const consecutiveByPeriod = Number.isFinite(previousPeriod) && Number.isFinite(currentPeriod)
      && previousPeriod > 0 && currentPeriod === previousPeriod + 1;
    const previousEnd = timeToMinutes(previous?.effective_ends_at);
    const currentStart = timeToMinutes(row.effective_starts_at);
    const consecutiveByTime = previousEnd !== null && currentStart !== null && previousEnd === currentStart;
    const consecutive = previousPeriod > 0 && currentPeriod > 0 ? consecutiveByPeriod : consecutiveByTime;
    if (current && sameGroup && consecutive) {
      current.periods += 1;
      current.last = row;
      for (const key of ['hadir', 'sakit', 'izin', 'alpha']) {
        if (typeof row[key] === 'number') current.row[key] = Number(current.row[key] ?? 0) + Number(row[key]);
      }
    } else {
      groups.push({ row: { ...row }, periods: 1, last: row });
    }
  }
  return groups.map(({ row, periods, last }) => {
    const start = formatClock(row.effective_starts_at);
    const end = formatClock(last.effective_ends_at);
    return { row, periods, jamMengajar: start && end ? start + ' - ' + end : '—' };
  });
}

export function ExportReportingCenter() {
  const [date, setDate] = useState(getSchoolDateKey());
  const [period, setPeriod] = useState<Period>('daily');
  const [from, setFrom] = useState(getSchoolDateKey());
  const [to, setTo] = useState(getSchoolDateKey());
  const [reportRows, setReportRows] = useState<ReportRow[]>([]);
  const [reportLoading, setReportLoading] = useState(true);
  const [reportError, setReportError] = useState<string | null>(null);
  const [showPrintPreview, setShowPrintPreview] = useState(false);
  const [schoolYears, setSchoolYears] = useState<SchoolYear[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [schoolYearId, setSchoolYearId] = useState('');
  const [semesterId, setSemesterId] = useState('');
  const [optionsLoading, setOptionsLoading] = useState(false);
  const [month, setMonth] = useState(getSchoolDateKey().slice(0, 7));
  const [reportType, setReportType] = useState<ReportType>('attendance-summary');
  const selectedReport = reports.find((report) => report.type === reportType) ?? reports[0];
  const compactFieldClass = fieldClass + ' !h-9 !min-h-9 rounded-lg px-2.5 py-1 text-xs';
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
  const reportPath = '/reporting/exports/' + reportType + '/data?' + periodQuery;

  useEffect(() => {
    let active = true;
    setReportLoading(true);
    setReportError(null);
    request<ReportData>(reportPath)
      .then((result) => {
        if (!active) return;
        setReportRows(result.data ?? []);
      })
      .catch((error: unknown) => {
        if (active) {
          setReportRows([]);
          setReportError(error instanceof Error ? error.message : 'Data laporan gagal dimuat.');
        }
      })
      .finally(() => { if (active) setReportLoading(false); });
    return () => { active = false; };
  }, [reportPath]);

  const groupedRows = useMemo(() => groupReportRows(reportRows, reportType), [reportRows, reportType]);
  const columns = useMemo(() => {
    const keys = Object.keys(reportRows[0] ?? {}).filter((column) =>
      !['effective_period_number', 'effective_starts_at', 'effective_ends_at'].includes(column)
      && !(period === 'daily' && column === 'tanggal'));
    if (period === 'daily' && (reportType === 'attendance-summary' || reportType === 'teacher-teaching')) {
      return ['jam_mengajar', ...keys];
    }
    return keys;
  }, [reportRows, period, reportType]);
  const showPeriods = period !== 'monthly' && (reportType === 'attendance-summary' || reportType === 'teacher-teaching');
  const printPaperSize: PrintPaperSize = 'F4_LANDSCAPE';
  const reportTable = (
    <div className="w-full">
      <div className="mb-3 text-center">
        <h2 className="text-base font-black">{selectedReport.title}</h2>
        <p className="text-xs">Periode: {periodLabel}</p>
      </div>
      {reportRows.length ? (
        <table className="w-full border-collapse text-[10px] leading-tight">
          <thead>
            <tr>
              <th className="w-10 border border-slate-400 bg-slate-100 px-2 py-2 text-center">No.</th>
              {showPeriods ? <th className="border border-slate-400 bg-slate-100 px-2 py-2 text-center">Jml. JP</th> : null}
              {columns.map((column) => (
                <th className="border border-slate-400 bg-slate-100 px-2 py-2 text-left font-bold" key={column}>
                  {column.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {groupedRows.map(({ row, periods, jamMengajar }, index) => (
              <tr key={index}>
                <td className="border border-slate-300 px-2 py-1.5 text-center">{index + 1}</td>
                {showPeriods ? <td className="border border-slate-300 px-2 py-1.5 text-center">{periods}</td> : null}
                {columns.map((column) => (
                  <td className="break-words border border-slate-300 px-2 py-1.5 align-top" key={column}>
                    {column === 'jam_mengajar' ? (jamMengajar ?? '—') : row[column] === null || row[column] === '' ? '—' : String(row[column])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="border border-slate-300 px-4 py-8 text-center text-sm">Tidak ada data pada periode ini.</p>
      )}
      <p className="mt-3 text-right text-[9px] text-slate-500">Jumlah data: {reportRows.length}</p>
    </div>
  );
  async function download(format: ReportFormat) {
    if (period === 'range' && (!from || !to || from > to)) { window.alert('Rentang tanggal tidak valid.'); return; }
    if (period === 'semester' && !selectedSemester) { window.alert('Pilih semester terlebih dahulu.'); return; }
    const path = '/reporting/exports/' + reportType + '?format=' + format + '&' + periodQuery;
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
    <section className="mt-3 space-y-3">
      <SurfaceCard className="space-y-3 p-3">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
          <FormField label="Jenis Laporan">
            <select className={compactFieldClass} onChange={(event) => setReportType(event.target.value as ReportType)} value={reportType}>
              {reports.map((report) => <option key={report.type} value={report.type}>{report.title}</option>)}
            </select>
          </FormField>
          <FormField label="Periode">
            <select className={compactFieldClass} onChange={(event) => setPeriod(event.target.value as Period)} value={period}>
              <option value="daily">Harian</option><option value="monthly">Bulanan</option>
              <option value="range">Rentang tanggal</option><option value="semester">Semester</option>
            </select>
          </FormField>
          {period === 'daily' || period === 'monthly' ? (
            <FormField label={period === 'monthly' ? 'Bulan' : 'Tanggal'}>
              {period === 'monthly'
                ? <input className={compactFieldClass} onChange={(event) => setMonth(event.target.value)} type="month" value={month} />
                : <input className={compactFieldClass} onChange={(event) => setDate(event.target.value)} type="date" value={date} />}
            </FormField>
          ) : period === 'range' ? (
            <>
              <FormField label="Dari tanggal"><input className={compactFieldClass} onChange={(event) => setFrom(event.target.value)} type="date" value={from} /></FormField>
              <FormField label="Sampai tanggal"><input className={compactFieldClass} onChange={(event) => setTo(event.target.value)} type="date" value={to} min={from} /></FormField>
            </>
          ) : (
            <>
              <FormField label="Tahun Ajaran">
                <select className={compactFieldClass} disabled={optionsLoading} onChange={(event) => { setSchoolYearId(event.target.value); setSemesterId(''); }} value={schoolYearId}>
                  {schoolYears.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
              </FormField>
              <FormField label="Semester">
                <select className={compactFieldClass} disabled={optionsLoading || !semesters.length} onChange={(event) => setSemesterId(event.target.value)} value={semesterId}>
                  {semesters.map((item) => <option key={item.id} value={item.id}>{item.type === 'ODD' ? 'Ganjil' : 'Genap'} ({item.startsAt.slice(0, 10)} – {item.endsAt.slice(0, 10)})</option>)}
                </select>
              </FormField>
            </>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2">
          <p className="text-xs text-muted">{selectedReport.description}</p>
          <div className="flex flex-wrap gap-2">
            <Button disabled={reportLoading || Boolean(reportError)} onClick={() => setShowPrintPreview(true)} size="sm">Preview & Cetak</Button>
          </div>
        </div>
      </SurfaceCard>

      <SurfaceCard className="overflow-hidden p-0">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2">
          <div>
            <h2 className="font-bold">{selectedReport.title}</h2>
            <p className="text-xs text-muted">Periode: {periodLabel} · {reportRows.length} data</p>
          </div>
          {reportLoading ? <span className="text-xs text-muted">Memuat data…</span> : null}
        </div>
        {reportError ? (
          <p className="p-5 text-sm text-rose-600">{reportError}</p>
        ) : reportLoading ? (
          <p className="p-5 text-sm text-muted">Menyiapkan data laporan…</p>
        ) : reportRows.length ? (
          <div className="max-h-[65vh] overflow-auto">
            <table className="w-full min-w-[760px] border-collapse text-xs">
              <thead className="sticky top-0 z-[1] bg-slate-100 dark:bg-slate-800">
                <tr>
                  <th className="w-12 border-b border-border px-3 py-2 text-center">No.</th>
                  {showPeriods ? <th className="border-b border-border px-3 py-2 text-center">Jml. JP</th> : null}
                  {columns.map((column) => (
                    <th className="border-b border-border px-3 py-2 text-left font-bold" key={column}>
                      {column.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {groupedRows.map(({ row, periods, jamMengajar }, index) => (
                  <tr className="border-b border-border last:border-0" key={index}>
                    <td className="px-3 py-2 text-center text-muted">{index + 1}</td>
                    {showPeriods ? <td className="px-3 py-2 text-center">{periods}</td> : null}
                    {columns.map((column) => (
                      <td className="max-w-[360px] whitespace-normal px-3 py-2 align-top" key={column}>
                        {column === 'jam_mengajar' ? (jamMengajar ?? '—') : row[column] === null || row[column] === '' ? '—' : String(row[column])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="p-8 text-center text-sm text-muted">Tidak ada data pada periode ini.</p>
        )}
      </SurfaceCard>
      {showPrintPreview ? (
        <PrintPreview
          title={selectedReport.title}
          pages={[reportTable]}
          paperSize={printPaperSize}
          paperId="principal-report-print-preview"
          contentFlows
          onClose={() => setShowPrintPreview(false)}
          onDownloadExcel={() => void download('excel')}
        />
      ) : null}
    </section>
  );
}
