'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  api,
  type TeacherPerformanceDashboard as TeacherPerformanceData,
} from '../lib/api';
import { formatReadableDate } from '../lib/format';
import { DateInput, TeacherCard } from './teacher-performance/teacher-performance-components';
import {
  filterTeacherPerformanceItems,
  getDefaultTeacherPerformanceRange,
  getQuickRangeDates,
  teacherPerformancePageSize,
  type QuickRange,
  type RiskFilter,
} from './teacher-performance/teacher-performance-utils';
import { MetricCard } from './ui/metric-card';
import { Button } from './ui/button';
import { EmptyState } from './ui/empty-state';
import { SurfaceCard } from './ui/card';
import { SearchInput } from './ui/search';
import { PrincipalSupervisionPanel } from './principal-supervision-panel';

type LoadState = 'idle' | 'loading' | 'success' | 'error';

export function TeacherPerformanceDashboard({ enableSupervision = false }: { enableSupervision?: boolean }) {
  const defaultRange = getDefaultTeacherPerformanceRange();
  const [from, setFrom] = useState(defaultRange.from);
  const [to, setTo] = useState(defaultRange.to);
  const [quickRange, setQuickRange] = useState<QuickRange>('month');
  const [riskFilter, setRiskFilter] = useState<RiskFilter>('all');
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [dashboard, setDashboard] = useState<TeacherPerformanceData | null>(null);
  const [loadState, setLoadState] = useState<LoadState>('idle');

  async function loadDashboard() {
    setLoadState('loading');

    try {
      const response = await api.getTeacherPerformance(from, to);
      setDashboard(response.data);
      setCurrentPage(1);
      setLoadState('success');
    } catch {
      setLoadState('error');
    }
  }

  useEffect(() => {
    void loadDashboard();
  }, []);

  const filteredTeachers = useMemo(() => {
    return filterTeacherPerformanceItems({
      riskFilter,
      search,
      teachers: dashboard?.teachers ?? [],
    });
  }, [dashboard?.teachers, riskFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredTeachers.length / teacherPerformancePageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const pageStart = (safeCurrentPage - 1) * teacherPerformancePageSize;
  const visibleTeachers = filteredTeachers.slice(pageStart, pageStart + teacherPerformancePageSize);
  const riskSummary = useMemo(() => {
    const teachers = dashboard?.teachers ?? [];
    return {
      all: teachers.length,
      attention: filterTeacherPerformanceItems({ riskFilter: 'attention', search: '', teachers }).length,
      note: filterTeacherPerformanceItems({ riskFilter: 'note', search: '', teachers }).length,
      safe: filterTeacherPerformanceItems({ riskFilter: 'safe', search: '', teachers }).length,
    };
  }, [dashboard?.teachers]);

  function applyQuickRange(range: QuickRange) {
    setQuickRange(range);
    if (range === 'custom') return;

    const dates = getQuickRangeDates(range);

    setFrom(dates.from);
    setTo(dates.to);
  }

  return (
    <section className="mt-8 space-y-5">
      <SurfaceCard>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-black tracking-[0.12em] text-brand-600 uppercase">
              Monitoring Guru
            </p>
            <h2 className="mt-1 text-xl font-black text-slate-900 dark:text-slate-100 sm:text-2xl">
              Performa Guru Mengajar
            </h2>
            <p className="mt-1 text-sm leading-6 text-muted">
              Fokus pada guru yang perlu tindak lanjut, bukan leaderboard.
            </p>
          </div>
          <Button
            onClick={() => void loadDashboard()}
            variant="outline"
          >
            Refresh
          </Button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {[
            ['month', 'Bulan Ini'],
            ['week', '7 Hari'],
            ['custom', 'Custom'],
          ].map(([value, label]) => (
            <button
              className={`rounded-full border px-3 py-2 text-xs font-black ${
                quickRange === value
                  ? 'border-brand-600 bg-brand-600 text-white'
                  : 'border-blue-100 bg-white text-brand-700 dark:border-blue-400/20 dark:bg-slate-950 dark:text-blue-100'
              }`}
              key={value}
              onClick={() => applyQuickRange(value as QuickRange)}
              type="button"
            >
              {label}
            </button>
          ))}
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <DateInput label="Dari" onChange={(value) => { setQuickRange('custom'); setFrom(value); }} value={from} />
          <DateInput label="Sampai" onChange={(value) => { setQuickRange('custom'); setTo(value); }} value={to} />
          <Button
            className="sm:self-end"
            disabled={loadState === 'loading'}
            onClick={() => void loadDashboard()}
          >
            {loadState === 'loading' ? 'Memuat...' : 'Terapkan'}
          </Button>
        </div>
      </SurfaceCard>

      {loadState === 'error' ? (
        <div className="rounded-[2rem] border border-rose-100 bg-rose-50 p-5 text-sm text-rose-700 dark:border-rose-400/20 dark:bg-rose-500/15 dark:text-rose-100">
          Data performa guru belum bisa dimuat. Pastikan backend berjalan.
        </div>
      ) : null}

      {dashboard ? (
        <>
          <SurfaceCard>
            <p className="text-xs font-bold tracking-[0.12em] text-brand-600 uppercase">
              Periode
            </p>
            <h3 className="mt-1 text-xl font-bold">
              {formatReadableDate(dashboard.from)} -{' '}
              {formatReadableDate(dashboard.to)}
            </h3>
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <MetricCard label="Total Guru" value={dashboard.totalTeachers} />
              <MetricCard label="Sesi Mengajar" value={dashboard.totalSessions} />
              <MetricCard
                label="Terlambat Submit"
                tone="warning"
                value={dashboard.totalLateSubmissions}
              />
              <MetricCard
                label="Kelas Kosong"
                tone="danger"
                value={dashboard.totalEmptyClasses}
              />
            </div>
          </SurfaceCard>

          <SurfaceCard>
            <div className="grid gap-4 xl:grid-cols-[minmax(0,1.25fr)_minmax(20rem,0.75fr)]">
              <div className="min-w-0">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-black uppercase tracking-[0.12em] text-brand-600">
                      Cari Guru
                    </p>
                    <h3 className="mt-1 text-lg font-black text-slate-900 dark:text-slate-100">
                      Temukan guru yang perlu ditindaklanjuti
                    </h3>
                    <p className="mt-1 text-sm text-muted">
                      Menampilkan {filteredTeachers.length} dari {dashboard.teachers.length} guru pada periode ini.
                    </p>
                  </div>
                  <span className="rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-black text-brand-700 dark:border-blue-400/20 dark:bg-blue-500/15 dark:text-blue-100">
                    {riskFilter === 'all' ? 'Semua kategori' : getRiskFilterLabel(riskFilter)}
                  </span>
                </div>

                <div className="mt-4">
                  <SearchInput
                    onChange={(event) => {
                      setSearch(event.target.value);
                      setCurrentPage(1);
                    }}
                    onClear={() => {
                      setSearch('');
                      setCurrentPage(1);
                    }}
                    placeholder="Ketik nama guru"
                    value={search}
                  />
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[
                    ['all', 'Semua', riskSummary.all],
                    ['attention', 'Perlu perhatian', riskSummary.attention],
                    ['note', 'Ada catatan', riskSummary.note],
                    ['safe', 'Aman', riskSummary.safe],
                  ].map(([value, label, count]) => (
                    <button
                      className={`grid min-h-16 rounded-xl border p-2.5 text-left transition hover:-translate-y-0.5 sm:rounded-2xl sm:p-3 ${
                        riskFilter === value
                          ? 'border-brand-600 bg-brand-600 text-white shadow-sm'
                          : 'border-blue-100 bg-white text-brand-700 dark:border-blue-400/20 dark:bg-slate-950 dark:text-blue-100'
                      }`}
                      key={value}
                      onClick={() => {
                        setRiskFilter(value as RiskFilter);
                        setCurrentPage(1);
                      }}
                      type="button"
                    >
                      <span className="block min-h-7 text-[0.66rem] font-black leading-3.5 sm:min-h-8 sm:text-[0.68rem] sm:leading-4">{label}</span>
                      <span className="mt-1 block self-end text-lg font-black leading-none sm:text-xl">{count}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900">
                <p className="text-xs font-black uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                  Fokus Bacaan KS
                </p>
                <div className="mt-3 space-y-2 text-sm">
                  <InsightRow label="Perlu keputusan" value={`${riskSummary.attention} guru`} />
                  <InsightRow label="Ada catatan" value={`${riskSummary.note} guru`} />
                  <InsightRow label="Kondisi aman" value={`${riskSummary.safe} guru`} />
                </div>
                <div className="mt-3 space-y-1.5 text-xs leading-5 text-muted">
                  <p><strong className="text-slate-700 dark:text-slate-200">Perlu perhatian:</strong> ada kelas kosong atau sedikitnya 5 submit terlambat.</p>
                  <p><strong className="text-slate-700 dark:text-slate-200">Ada catatan:</strong> ada minimal satu submit terlambat atau sesi yang belum disubmit.</p>
                  <p><strong className="text-slate-700 dark:text-slate-200">Aman:</strong> tidak ada kelas kosong, submit terlambat, maupun sesi yang belum disubmit.</p>
                </div>
              </div>
            </div>

            <div className="mt-4 grid gap-3 xl:grid-cols-2">
              {visibleTeachers.length ? (
                visibleTeachers.map((teacher) => (
                  <TeacherCard key={teacher.teacherId} teacher={teacher} />
                ))
              ) : (
                <EmptyState className="xl:col-span-2" title="Tidak ada guru yang sesuai filter pada periode ini." />
              )}
            </div>

            {filteredTeachers.length > teacherPerformancePageSize ? (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-700">
                <p className="text-xs font-semibold text-muted" aria-live="polite">
                  Halaman {safeCurrentPage} dari {totalPages} · Menampilkan {pageStart + 1}-{Math.min(pageStart + teacherPerformancePageSize, filteredTeachers.length)} dari {filteredTeachers.length} guru
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    disabled={safeCurrentPage <= 1}
                    onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                    size="sm"
                    variant="outline"
                  >
                    Sebelumnya
                  </Button>
                  <Button
                    disabled={safeCurrentPage >= totalPages}
                    onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                    size="sm"
                    variant="outline"
                  >
                    Berikutnya
                  </Button>
                </div>
              </div>
            ) : null}
          </SurfaceCard>
          {enableSupervision ? <PrincipalSupervisionPanel /> : null}
        </>
      ) : null}
    </section>
  );
}

function getRiskFilterLabel(filter: RiskFilter) {
  return {
    all: 'Semua kategori',
    attention: 'Perlu perhatian',
    note: 'Ada catatan',
    safe: 'Aman',
  }[filter];
}

function InsightRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl bg-white px-3 py-2 dark:bg-slate-950">
      <span className="min-w-0 truncate font-bold text-slate-700 dark:text-slate-200">{label}</span>
      <strong className="shrink-0 text-slate-900 dark:text-slate-100">{value}</strong>
    </div>
  );
}
