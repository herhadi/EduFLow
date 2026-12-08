'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import {
  api,
  type DailyAgenda,
  type TeacherDashboardSummary as TeacherDashboardSummaryData,
} from '../../lib/api';
import { UserAvatar } from '../ui/user-avatar';
import { getRoleGreeting, type CurrentUser } from './dashboard-types';
import { formatSchoolDate, getSchoolDateKey } from '../../lib/school-time';
import { groupConsecutiveClassAgendas } from '../teacher-attendance/teacher-attendance-utils';
import { TeacherWeeklySchedule } from './teacher-weekly-schedule';

export function TeacherHome({
  currentUser,
  isHomeroom,
  photoUrl,
}: {
  currentUser: CurrentUser | null;
  isHomeroom: boolean;
  photoUrl?: string | null;
}) {
  const displayName = currentUser?.name ?? currentUser?.username ?? 'Guru';

  return (
    <>
      <section className="page-hero relative w-full overflow-hidden rounded-2xl border border-blue-100/70 px-4 py-3 shadow-sm sm:px-5 sm:py-4">
        <div className="flex items-center gap-4 sm:gap-5">
          <UserAvatar
            className="size-14 sm:size-16"
            name={displayName}
            photoUrl={photoUrl}
          />
          <div className="min-w-0">
            <p className="text-xs font-bold tracking-[0.12em] text-brand-600 uppercase">
              {isHomeroom ? 'Guru & Wali Kelas' : 'Guru'}
            </p>
            <h1 className="mt-0.5 text-xl font-black tracking-tight sm:text-2xl">
              Halo, {displayName}
              {getRoleGreeting(currentUser?.roles)}
            </h1>
            <p className="mt-1 text-xs leading-5 text-muted">
              Pantau agenda harian, presensi yang belum selesai, perangkat
              ajar, dan nilai harian dari satu beranda.
            </p>
          </div>
        </div>
      </section>

      <TeacherDashboardSummary isHomeroom={isHomeroom} />

    </>
  );
}

function TeacherDashboardSummary({ isHomeroom }: { isHomeroom: boolean }) {
  const [summary, setSummary] = useState<TeacherDashboardSummaryData | null>(
    null
  );
  const [todayAgendas, setTodayAgendas] = useState<DailyAgenda[]>([]);
  const [agendaListState, setAgendaListState] = useState<
    'loading' | 'success' | 'error'
  >('loading');
  const [state, setState] = useState<'loading' | 'success' | 'error'>(
    'loading'
  );
  const today = useMemo(() => getLocalDateOnly(), []);

  useEffect(() => {
    let ignore = false;

    async function loadTeacherDashboard() {
      setState('loading');

      try {
        const response = await api.getMyDashboard();
        void api
          .getMyAgendas(today)
          .then((agendaResponse) => {
            if (!ignore) {
              setTodayAgendas(
                agendaResponse.data.sort((a, b) =>
                  (
                    a.schedule?.startsAt ??
                    a.effectiveStartsAt ??
                    ''
                  ).localeCompare(
                    b.schedule?.startsAt ?? b.effectiveStartsAt ?? ''
                  )
                )
              );
              setAgendaListState('success');
            }
          })
          .catch(() => {
            if (!ignore) setAgendaListState('error');
          });

        if (ignore) {
          return;
        }

        setSummary(response.data);
        setState('success');
      } catch {
        if (!ignore) {
          setState('error');
        }
      }
    }

    void loadTeacherDashboard();

    return () => {
      ignore = true;
    };
  }, [today]);

  const agendaSummary = summary?.agenda ?? {
    total: 0,
    submitted: 0,
    pending: 0,
    next: null,
  };
  const scheduleSummary = summary?.schedule ?? { today: 0 };
  const teachingPlanSummary = summary?.teachingPlan ?? {
    revision: 0,
    waiting: 0,
    approved: 0,
  };
  const assessmentSummary = summary?.assessment ?? { draft: 0 };
  const urgentActions = [
    {
      href: '/teacher/extracurricular',
      label: 'Presensi ekstrakurikuler',
      value: 'Ekskul Saya',
    },
    agendaSummary.pending > 0
      ? {
          href: '/teacher/attendance',
          label: 'Selesaikan presensi',
          value: `${agendaSummary.pending} agenda`,
        }
      : null,
    teachingPlanSummary.revision > 0
      ? {
          href: '/teacher/teaching-plans',
          label: 'Perbaiki perangkat ajar',
          value: `${teachingPlanSummary.revision} revisi`,
        }
      : null,
    assessmentSummary.draft > 0
      ? {
          href: '/teacher/assessments',
          label: 'Lanjutkan nilai harian',
          value: `${assessmentSummary.draft} draft`,
        }
      : null,
    isHomeroom
      ? {
          href: '/homeroom/students',
          label: 'Pantau kelas binaan',
          value: 'Wali kelas',
        }
      : null,
  ].filter((item): item is { href: string; label: string; value: string } =>
    Boolean(item)
  );

  return (
    <section className="mt-4">
      <div className="surface-card rounded-2xl p-3 sm:p-4">
        <div className="grid gap-3 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:items-center">
          <div className="min-w-0">
            <p className="text-xs font-black uppercase tracking-[0.12em] text-brand-700">
              Ringkasan Hari Ini
            </p>
            <h2 className="mt-1 text-lg font-black tracking-tight text-slate-900 sm:text-xl">
              {state === 'loading'
                ? 'Memuat ringkasan mengajar...'
                : `${agendaSummary.total} agenda harian`}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {formatReadableDate(today)} · {scheduleSummary.today} sesi jadwal rutin.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            <TeacherMiniStat
              label="Agenda harian"
              value={agendaSummary.total}
              tone="primary"
            />
            <TeacherMiniStat
              label="Jadwal rutin"
              value={scheduleSummary.today}
              tone="neutral"
            />
            <TeacherMiniStat
              label="Sudah submit"
              value={agendaSummary.submitted}
              tone="success"
            />
            <TeacherMiniStat
              label="Belum submit"
              value={agendaSummary.pending}
              tone={agendaSummary.pending ? 'warning' : 'neutral'}
            />
          </div>
        </div>

        {state === 'error' ? (
          <p className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-sm font-bold text-amber-800">
            Ringkasan guru belum bisa dimuat. Menu tetap bisa dibuka dari
            pintasan di bawah.
          </p>
        ) : null}

        <TeacherWeeklySchedule />

        <div className="mt-4 border-t border-slate-100 pt-3 dark:border-[var(--border)]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-[var(--text)]">
                Agenda Harian
              </h3>
              <p className="mt-1 text-sm text-muted">
                Agenda yang sudah digenerate untuk presensi. Jadwal rutin mingguan ditampilkan terpisah sebagai acuan.
              </p>
            </div>
            <Link
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-700 transition hover:border-brand-300 dark:border-[var(--border)] dark:bg-[var(--surface-solid)] dark:text-[var(--text)]"
              href="/teacher/schedules"
            >
              Jadwal lengkap
            </Link>
          </div>
          {agendaListState === 'loading' ? (
            <p className="mt-3 rounded-xl bg-slate-50 p-3 text-sm text-muted dark:bg-[var(--surface-soft)]">
              Memuat agenda hari ini…
            </p>
          ) : null}
          {agendaListState === 'error' ? (
            <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-100">
              Agenda hari ini belum bisa dimuat. Silakan coba muat ulang
              halaman.
            </p>
          ) : null}
          {agendaListState === 'success' && todayAgendas.length === 0 ? (
            <p className="mt-3 rounded-xl bg-slate-50 p-3 text-sm font-semibold text-muted dark:bg-[var(--surface-soft)]">
              Belum ada agenda harian yang digenerate untuk hari ini. Jadwal rutin mingguan tidak otomatis membuat agenda atau presensi.
            </p>
          ) : null}
          {agendaListState === 'success' && todayAgendas.length > 0 ? (
            <div className="mt-2 grid gap-2 sm:grid-cols-2 2xl:grid-cols-3">
              {groupConsecutiveClassAgendas(todayAgendas).map((group) => {
                const item = group[0];
                const firstPeriod = item.effectivePeriodNumber;
                const lastPeriod = group[group.length - 1].effectivePeriodNumber;
                const subjects = [...new Set(group.map((agenda) => agenda.subject.name))].join(', ');
                return (
                <article
                  className="flex min-w-0 flex-col justify-between gap-2 rounded-xl border border-slate-200 p-2.5 dark:border-[var(--border)]"
                  key={item.id}
                >
                  <div className="flex items-start gap-3">
                    <div className="shrink-0 rounded-xl bg-blue-50 px-2.5 py-2 text-center dark:bg-blue-400/10">
                      <p className="text-xs font-black text-brand-700 dark:text-blue-100">
                        {(
                          item.effectiveStartsAt ??
                          item.schedule?.startsAt ??
                          '--:--'
                        ).slice(0, 5)}
                      </p>
                      <p className="text-[10px] font-semibold text-muted">
                        {(
                          item.effectiveEndsAt ??
                          item.schedule?.endsAt ??
                          '--:--'
                        ).slice(0, 5)}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <h4 className="truncate text-sm font-black text-slate-900 dark:text-[var(--text)]">
                        {subjects}
                      </h4>
                      <p className="mt-1 text-sm text-muted">
                        {item.class.name}
                        {item.schedule &&
                        'room' in item.schedule &&
                        typeof item.schedule.room === 'string' &&
                        item.schedule.room
                          ? ' · Ruang ' + item.schedule.room
                          : ''}
                      </p>
                      {firstPeriod ? (
                        <p className="mt-1 text-xs text-muted">
                          Jam ke-{firstPeriod}{lastPeriod && lastPeriod > firstPeriod ? '-' + lastPeriod : ''}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  <Link
                    className="inline-flex min-h-9 items-center justify-center rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-brand-700"
                    href="/teacher/attendance"
                  >
                    Buka Presensi{' '}
                    <span aria-hidden="true" className="ml-2">
                      →
                    </span>
                  </Link>
                </article>
                );
              })}
            </div>
          ) : null}
        </div>

        <div className="mt-3 grid gap-2.5 lg:grid-cols-[minmax(0,1fr)_minmax(220px,0.85fr)]">
          <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-2.5 dark:border-blue-400/20 dark:bg-blue-400/10">
            <p className="text-xs font-black text-brand-700">
              Prioritas berikutnya
            </p>
            {agendaSummary.next ? (
              <div className="mt-2 min-w-0">
                <h3 className="truncate text-base font-black text-slate-900 dark:text-[var(--text)]">
                  {agendaSummary.next.subjectName}
                </h3>
                <p className="mt-1 text-sm font-semibold text-muted">
                  {agendaSummary.next.className} ·{' '}
                  {agendaSummary.next.startsAt ?? '--:--'}-
                  {agendaSummary.next.endsAt ?? '--:--'}
                </p>
                <p className="mt-2 text-xs font-black text-slate-600">
                  {getAgendaLabel(agendaSummary.next.state)}
                </p>
              </div>
            ) : (
              <p className="mt-2 text-sm font-semibold text-muted">
                Belum ada agenda harian hari ini.
              </p>
            )}
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 dark:border-[var(--border)] dark:bg-[var(--surface-soft)]">
            <p className="text-xs font-black text-slate-600 dark:text-[var(--text-soft)]">
              Aksi cepat
            </p>
            <div className="mt-2 space-y-1.5">
              {urgentActions.slice(0, 3).map((action) => (
                <Link
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-black text-slate-900 transition hover:border-brand-300 hover:text-brand-700 dark:border-[var(--border)] dark:bg-[var(--surface-solid)] dark:text-[var(--text)]"
                  href={action.href}
                  key={action.href}
                >
                  <span className="min-w-0 truncate">{action.label}</span>
                  <span className="shrink-0 text-xs text-muted">
                    {action.value}
                  </span>
                </Link>
              ))}
              {urgentActions.length === 0 ? (
                <p className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-muted dark:border-[var(--border)] dark:bg-[var(--surface-solid)]">
                  Tidak ada tugas mendesak.
                </p>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 border-t border-slate-100 pt-4 dark:border-[var(--border)]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.12em] text-brand-700">
              Tugas Akademik
            </p>
            <h2 className="mt-1 text-lg font-black text-slate-900 dark:text-[var(--text)]">
              Yang perlu dipantau
            </h2>
          </div>
          {isHomeroom ? (
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-black text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-100">
              Wali kelas
            </span>
          ) : null}
        </div>

        <div className="mt-3 grid grid-cols-2 gap-1.5">
          <TeacherMiniStat
            href="/teacher/teaching-plans?status=REVISION_REQUESTED"
            label="Revisi ajar"
            value={teachingPlanSummary.revision}
            tone={teachingPlanSummary.revision ? 'warning' : 'neutral'}
          />
          <TeacherMiniStat
            href="/teacher/teaching-plans?status=APPROVED"
            label="Disetujui"
            value={teachingPlanSummary.approved}
            tone="success"
          />
          <TeacherMiniStat
            href="/teacher/teaching-plans?status=SUBMITTED"
            label="Menunggu KS"
            value={teachingPlanSummary.waiting}
            tone={teachingPlanSummary.waiting ? 'primary' : 'neutral'}
          />
          <TeacherMiniStat
            href="/teacher/assessments?status=DRAFT,REVISION_REQUESTED"
            label="Draft nilai"
            value={assessmentSummary.draft}
            tone={assessmentSummary.draft ? 'warning' : 'neutral'}
          />
        </div>
      </div>
    </section>
  );
}

function TeacherMiniStat({
  href,
  label,
  tone,
  value,
}: {
  href?: string;
  label: string;
  tone: 'neutral' | 'primary' | 'success' | 'warning';
  value: number;
}) {
  const toneClass = {
    neutral:
      'border-slate-200 bg-slate-50 text-slate-700 dark:border-[var(--border)] dark:bg-[var(--surface-soft)] dark:text-[var(--text)]',
    primary:
      'border-blue-100 bg-blue-50 text-brand-700 dark:border-blue-400/20 dark:bg-blue-400/10 dark:text-blue-100',
    success:
      'border-emerald-100 bg-emerald-50 text-emerald-700 dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-100',
    warning:
      'border-amber-100 bg-amber-50 text-amber-700 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-100',
  }[tone];

  const content = (
    <>
      <p className="text-lg font-black leading-none">{value}</p>
      <p className="mt-0.5 text-[10px] font-black leading-tight">{label}</p>
    </>
  );

  return href ? (
    <Link
      aria-label={`${label}: ${value}. Buka daftar terkait`}
      className={`group rounded-xl border px-2.5 py-1.5 transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 ${toneClass}`}
      href={href}
    >
      {content}
    </Link>
  ) : (
    <div className={`rounded-xl border px-2.5 py-1.5 ${toneClass}`}>
      {content}
    </div>
  );
}

function getLocalDateOnly() {
  return getSchoolDateKey();
}

function formatReadableDate(value: string) {
  return formatSchoolDate(value);
}

function getAgendaLabel(state?: string | null) {
  if (state === 'SUBMITTED') return 'Presensi sudah dikirim';
  if (state === 'APPROVED') return 'Presensi disetujui';
  if (state === 'CORRECTED') return 'Presensi sudah dikoreksi';
  if (state === 'LOCKED') return 'Presensi dikunci';
  if (state) return 'Presensi sedang dikerjakan';

  return 'Belum buka presensi';
}
