'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  api,
  type AttendanceStatus,
  type SchoolClass,
  type SchoolYear,
  type Semester,
  type StudentReportDashboard as StudentReportData,
  type StudentReportItem,
} from '../lib/api';
import { formatReadableDate } from '../lib/format';
import { StudentReportRow } from './student-report-dashboard/student-report-row';
import { CompactSummaryStat, ReportFilterStat } from './student-report-dashboard/student-report-stats';
import {
  getMonthRange,
  studentReportPageSize,
  summarizeStudents,
  type StudentDetailPanel,
} from './student-report-dashboard/student-report-utils';
import { EmptyState } from './ui/empty-state';
import { LoadingState } from './ui/loading';
import { Pagination } from './ui/pagination';
import { SearchInput } from './ui/search';

export function StudentReportDashboard() {
  const defaultRange = useMemo(() => getMonthRange(), []);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [schoolYear, setSchoolYear] = useState<SchoolYear | null>(null);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [semesterId, setSemesterId] = useState('');
  const [classId, setClassId] = useState('');
  const [from, setFrom] = useState(defaultRange.from);
  const [to, setTo] = useState(defaultRange.to);
  const [status, setStatus] = useState<AttendanceStatus | ''>('');
  const [risk, setRisk] = useState<StudentReportItem['riskLevel'] | ''>('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [report, setReport] = useState<StudentReportData | null>(null);
  const [activeDetail, setActiveDetail] = useState<{
    panel: StudentDetailPanel;
    studentId: string;
  } | null>(null);
  const [loadState, setLoadState] = useState<'loading' | 'success' | 'error'>('loading');
  const [filtersReady, setFiltersReady] = useState(false);
  const requestSequence = useRef(0);

  useEffect(() => {
    let active = true;
    async function loadInitialData() {
      try {
        const yearResponse = await api.getSchoolYears();
        const today = new Date();
        const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
        const orderedYears = [...yearResponse.data].sort((left, right) =>
          right.startsAt.localeCompare(left.startsAt),
        );
        const currentYear = orderedYears.find((year) => {
          return todayKey >= year.startsAt.slice(0, 10) && todayKey <= year.endsAt.slice(0, 10);
        }) ?? orderedYears.find((year) => year.startsAt.slice(0, 10) <= todayKey)
          ?? orderedYears[orderedYears.length - 1] ?? null;
        if (!active) return;
        setSchoolYear(currentYear);

        if (!currentYear) {
          setClasses([]);
          setSemesters([]);
          setFiltersReady(true);
          setLoadState('success');
          return;
        }

        const [semesterResponse, classResponse] = await Promise.all([
          api.getSemesters(currentYear.id),
          api.getClasses(currentYear.id),
        ]);
        if (!active) return;
        const currentSemester = semesterResponse.data.find((semester) => {
          return todayKey >= semester.startsAt.slice(0, 10) && todayKey <= semester.endsAt.slice(0, 10);
        }) ?? semesterResponse.data[semesterResponse.data.length - 1] ?? null;
        setSemesters(semesterResponse.data);
        setClasses(classResponse.data);
        if (currentSemester) {
          setSemesterId(currentSemester.id);
          const nextFrom = currentSemester.startsAt.slice(0, 10);
          const nextTo = currentSemester.endsAt.slice(0, 10);
          setFrom(nextFrom);
          setTo(nextTo);
        }
        setFiltersReady(true);
        setLoadState('success');
      } catch {
        if (active) setLoadState('error');
      }
    }

    void loadInitialData();
    return () => { active = false; };
  }, []);

  function handleSemesterChange(nextSemesterId: string) {
    const semester = semesters.find((item) => item.id === nextSemesterId);
    if (!semester) return;
    setSemesterId(nextSemesterId);
    setClassId('');
    setFrom(semester.startsAt.slice(0, 10));
    setTo(semester.endsAt.slice(0, 10));
  }

  useEffect(() => {
    if (!filtersReady) return;
    const requestId = ++requestSequence.current;
    const timeout = window.setTimeout(async () => {
      setLoadState('loading');
      try {
        const response = await api.getStudentReport({ classId, from, status, to });
        if (requestId !== requestSequence.current) return;
        setReport(response.data);
        setLoadState('success');
      } catch {
        if (requestId === requestSequence.current) setLoadState('error');
      }
    }, 250);
    return () => {
      window.clearTimeout(timeout);
      requestSequence.current += 1;
    };
  }, [classId, filtersReady, from, status, to]);

  const filteredStudents = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    if (!report) {
      return [];
    }

    return report.students.filter((student) => {
      const matchesRisk = risk ? student.riskLevel === risk : true;
      const matchesSearch = normalizedSearch
        ? [student.studentName, student.nis, student.nisn, student.className]
            .filter(Boolean)
            .some((value) => String(value).toLowerCase().includes(normalizedSearch))
        : true;

      return matchesRisk && matchesSearch;
    });
  }, [report, risk, search]);
  const paginatedStudents = useMemo(
    () => filteredStudents.slice((page - 1) * studentReportPageSize, page * studentReportPageSize),
    [filteredStudents, page],
  );
  const filteredSummary = useMemo(() => summarizeStudents(filteredStudents), [filteredStudents]);

  useEffect(() => {
    setPage(1);
    setActiveDetail(null);
  }, [classId, from, risk, search, status, to]);

  useEffect(() => {
    const totalPages = Math.max(Math.ceil(filteredStudents.length / studentReportPageSize), 1);

    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [filteredStudents.length, page]);

  return (
    <section className="mt-8 space-y-5">
      <div className="rounded-[2rem] border border-blue-100 bg-white p-5 shadow-sm dark:border-[var(--border)] dark:bg-[var(--surface-solid)] dark:shadow-none">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-black tracking-[0.12em] text-brand-600 uppercase">
              Report Siswa
            </p>
            <h2 className="mt-1 text-2xl font-black text-slate-900 dark:text-[var(--text)]">
              Presensi dan Risiko Siswa
            </h2>
            <p className="mt-1 text-sm text-muted">
              {schoolYear ? `Tahun Ajaran ${schoolYear.name}` : 'Memuat tahun ajaran...'} · Nilai harian tampil pada detail siswa.
            </p>
          </div>
          <label className="grid min-w-44 gap-1.5 text-xs font-black text-slate-700 dark:text-[var(--text-soft)] sm:ml-auto">
            Semester
            <select
              className="min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold outline-none focus:border-brand-600 dark:border-[var(--border)] dark:bg-[var(--surface-soft)] dark:text-[var(--text)]"
              disabled={!semesters.length}
              onChange={(event) => void handleSemesterChange(event.target.value)}
              value={semesterId}
            >
              {semesters.map((semester) => (
                <option key={semester.id} value={semester.id}>{semester.type === 'ODD' ? 'Ganjil' : 'Genap'}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-5 grid gap-3 md:grid-cols-[minmax(7rem,0.8fr)_repeat(4,minmax(0,1fr))]">
          <label className="grid gap-2 text-xs font-black text-slate-700 dark:text-[var(--text-soft)]">
            Kelas
            <select
              className="min-w-0 rounded-2xl border border-slate-200 px-3 py-3 text-sm font-semibold outline-none focus:border-brand-600 dark:border-[var(--border)] dark:bg-[var(--surface-soft)] dark:text-[var(--text)]"
              onChange={(event) => setClassId(event.target.value)}
              value={classId}
            >
              <option value="">Semua kelas</option>
              {classes.map((schoolClass) => (
                <option key={schoolClass.id} value={schoolClass.id}>
                  {schoolClass.name}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-2 text-xs font-black text-slate-700 dark:text-[var(--text-soft)]">
            Dari
            <input
              className="min-w-0 rounded-2xl border border-slate-200 px-3 py-3 text-sm font-semibold outline-none focus:border-brand-600 dark:border-[var(--border)] dark:bg-[var(--surface-soft)] dark:text-[var(--text)]"
              onChange={(event) => setFrom(event.target.value)}
              type="date"
              value={from}
            />
          </label>
          <label className="grid gap-2 text-xs font-black text-slate-700 dark:text-[var(--text-soft)]">
            Sampai
            <input
              className="min-w-0 rounded-2xl border border-slate-200 px-3 py-3 text-sm font-semibold outline-none focus:border-brand-600 dark:border-[var(--border)] dark:bg-[var(--surface-soft)] dark:text-[var(--text)]"
              onChange={(event) => setTo(event.target.value)}
              type="date"
              value={to}
            />
          </label>
          <label className="grid gap-2 text-xs font-black text-slate-700 dark:text-[var(--text-soft)]">
            Status
            <select
              className="min-w-0 rounded-2xl border border-slate-200 px-3 py-3 text-sm font-semibold outline-none focus:border-brand-600 dark:border-[var(--border)] dark:bg-[var(--surface-soft)] dark:text-[var(--text)]"
              onChange={(event) => setStatus(event.target.value as AttendanceStatus | '')}
              value={status}
            >
              <option value="">Semua</option>
              <option value="PRESENT">Hadir</option>
              <option value="SICK">Sakit</option>
              <option value="EXCUSED">Izin</option>
              <option value="ABSENT">Alpha</option>
            </select>
          </label>
          <label className="grid gap-2 text-xs font-black text-slate-700 dark:text-[var(--text-soft)]">
            Risiko
            <select
              className="min-w-0 rounded-2xl border border-slate-200 px-3 py-3 text-sm font-semibold outline-none focus:border-brand-600 dark:border-[var(--border)] dark:bg-[var(--surface-soft)] dark:text-[var(--text)]"
              onChange={(event) => setRisk(event.target.value as StudentReportItem['riskLevel'] | '')}
              value={risk}
            >
              <option value="">Semua</option>
              <option value="HIGH">Tinggi</option>
              <option value="MEDIUM">Sedang</option>
              <option value="LOW">Rendah</option>
            </select>
          </label>
          <p className="col-span-full text-xs font-medium text-muted md:text-right">
            Filter diterapkan otomatis saat pilihan diubah.
          </p>
        </div>
      </div>

      {loadState === 'error' ? (
        <div className="rounded-[2rem] border border-red-100 bg-red-50 p-5 text-sm font-semibold text-red-700 dark:border-red-400/20 dark:bg-red-400/10 dark:text-red-100">
          Report siswa belum dapat dimuat.
        </div>
      ) : null}

      {loadState === 'loading' && !report ? (
        <LoadingState label="Memuat report siswa..." />
      ) : null}

      {report ? (
        <>
          <div className="grid grid-cols-4 gap-2 lg:grid-cols-7">
            <CompactSummaryStat label="Total Presensi" shortLabel="Presensi" value={report.summary.total} />
            <CompactSummaryStat label="Hadir" tone="good" value={report.summary.present} />
            <CompactSummaryStat label="Sakit" tone="warning" value={report.summary.sick} />
            <CompactSummaryStat label="Izin" value={report.summary.excused} />
            <CompactSummaryStat label="Alpha" tone="danger" value={report.summary.absent} />
            <CompactSummaryStat label="Risiko Tinggi" shortLabel="R. Tinggi" tone="danger" value={report.summary.highRisk} />
            <CompactSummaryStat label="Risiko Sedang" shortLabel="R. Sedang" tone="warning" value={report.summary.mediumRisk} />
          </div>

          <div className="rounded-[2rem] border border-blue-100 bg-white p-4 shadow-sm dark:border-[var(--border)] dark:bg-[var(--surface-solid)] dark:shadow-none sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-lg font-black text-slate-900 dark:text-[var(--text)]">Daftar Siswa</h3>
                <p className="mt-1 text-sm text-muted">
                  {formatReadableDate(report.from)} - {formatReadableDate(report.to)} · {filteredStudents.length} siswa sesuai filter
                </p>
              </div>
              <SearchInput
                className="sm:w-72"
                onClear={() => setSearch('')}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari nama/NIS/kelas"
                value={search}
              />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 lg:grid-cols-5">
              <ReportFilterStat label="Siswa" value={filteredSummary.students} />
              <ReportFilterStat label="Hadir" tone="good" value={filteredSummary.present} />
              <ReportFilterStat label="Sakit/Izin" tone="warning" value={filteredSummary.sick + filteredSummary.excused} />
              <ReportFilterStat label="Alpha" tone="danger" value={filteredSummary.absent} />
              <ReportFilterStat label="Risiko tinggi" tone="danger" value={filteredSummary.highRisk} />
            </div>

            <div className="mt-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2.5 text-xs leading-5 text-muted dark:border-[var(--border)] dark:bg-[var(--surface-soft)]">
              <span className="font-black text-slate-800 dark:text-[var(--text)]">Arti tingkat risiko:</span>{' '}
              <span className="font-bold text-red-700">Tinggi</span> = alpha 3 kali atau lebih.{' '}
              <span className="font-bold text-amber-700">Sedang</span> = alpha 1–2 kali atau sakit/izin minimal 4 kali.{' '}
              <span className="font-bold text-emerald-700">Rendah</span> = belum memenuhi kriteria tersebut. Penilaian dihitung dari seluruh catatan presensi pada rentang tanggal, bukan hanya status yang sedang difilter.
            </div>

            {loadState === 'loading' ? <p className="mb-2 text-xs font-semibold text-muted">Memperbarui data sesuai filter…</p> : null}
            <div className="mt-4 space-y-2">
              {paginatedStudents.map((student) => (
                <StudentReportRow
                  activePanel={
                    activeDetail?.studentId === student.studentId ? activeDetail.panel : null
                  }
                  key={student.studentId}
                  onSelectPanel={(panel) =>
                    setActiveDetail((current) =>
                      current?.studentId === student.studentId && current.panel === panel
                        ? null
                        : { panel, studentId: student.studentId },
                    )
                  }
                  student={student}
                />
              ))}
              {!filteredStudents.length ? (
                <EmptyState
                  description="Ubah kata kunci, kelas, status, atau rentang tanggal untuk melihat data lain."
                  title="Tidak ada data siswa sesuai filter."
                />
              ) : null}
            </div>
            <Pagination
              onPageChange={setPage}
              page={page}
              pageSize={studentReportPageSize}
              totalItems={filteredStudents.length}
            />
          </div>
        </>
      ) : null}
    </section>
  );
}
