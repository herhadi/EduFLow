'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import {
  api,
  type DailyAgenda,
  type Schedule,
  type TeachingJournalAgenda,
  type TeacherDashboardSummary as TeacherDashboardSummaryData,
} from '../../lib/api';
import { UserAvatar } from '../ui/user-avatar';
import { getRoleGreeting, type CurrentUser } from './dashboard-types';
import { formatSchoolDate, getSchoolDateKey } from '../../lib/school-time';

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
              Pantau agenda mengajar, presensi yang belum selesai, perangkat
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
  const [weeklySchedules, setWeeklySchedules] = useState<Schedule[]>([]);
  const [todayJournals, setTodayJournals] = useState<TeachingJournalAgenda[]>([]);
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
        const [response, agendas, schedules, journals] = await Promise.all([
          api.getMyDashboard(), api.getMyAgendas(today), api.getMySchedules(),
          api.getMyTeachingJournals(today),
        ]);
        if (ignore) return;
        setSummary(response.data);
        setTodayAgendas(agendas.data.sort((a, b) =>
          (a.effectiveStartsAt ?? a.schedule?.startsAt ?? '').localeCompare(
            b.effectiveStartsAt ?? b.schedule?.startsAt ?? ''
          )
        ));
        setWeeklySchedules(schedules.data);
        setTodayJournals(journals.data);
        setAgendaListState('success');
        setState('success');
      } catch {
        if (!ignore) {
          setAgendaListState('error');
          setState('error');
        }
      }
    }

    void loadTeacherDashboard();

    return (
    <>
      <section className="mt-4 grid items-start gap-3 xl:grid-cols-[minmax(0,1.35fr)_minmax(300px,0.8fr)]">
        <div className="surface-card rounded-2xl p-3 sm:p-4">
          <div className="grid gap-3 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:items-center">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.12em] text-brand-700">Agenda Hari Ini</p>
              <h2 className="mt-1 text-lg font-black text-slate-900 dark:text-[var(--text)]">{state === 'loading' ? 'Memuat agenda...' : agendaSummary.total + ' agenda mengajar'}</h2>
              <p className="mt-1 text-xs text-muted">{formatReadableDate(today)} - {scheduleSummary.today} sesi pada jadwal mingguan.</p>
            </div>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              <TeacherMiniStat label="Total agenda" value={agendaSummary.total} tone="primary" />
              <TeacherMiniStat label="Jadwal hari ini" value={scheduleSummary.today} tone="neutral" />
              <TeacherMiniStat label="Sudah submit" value={agendaSummary.submitted} tone="success" />
              <TeacherMiniStat label="Belum submit" value={agendaSummary.pending} tone={agendaSummary.pending ? 'warning' : 'neutral'} />
            </div>
          </div>
          {state === 'error' ? <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-bold text-amber-800">Ringkasan guru belum bisa dimuat. Silakan muat ulang halaman.</p> : null}
          <div className="mt-3 border-t border-slate-100 pt-3 dark:border-[var(--border)]">
            <div className="flex items-center justify-between gap-2"><div><h3 className="text-sm font-black text-slate-900 dark:text-[var(--text)]">Daftar Agenda</h3><p className="mt-0.5 text-xs text-muted">Buka presensi atau jurnal sesuai kegiatan mengajar.</p></div><Link href="/teacher/schedules" className="text-xs font-bold text-brand-700">Jadwal lengkap</Link></div>
            {agendaListState === 'loading' ? <p className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-muted dark:bg-[var(--surface-soft)]">Memuat agenda hari ini...</p> : null}
            {agendaListState === 'error' ? <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">Agenda hari ini belum bisa dimuat.</p> : null}
            {agendaListState === 'success' && todayAgendas.length === 0 ? <p className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-muted dark:bg-[var(--surface-soft)]">Belum ada agenda mengajar hari ini.</p> : null}
            <div className="mt-2 grid gap-2 sm:grid-cols-2 2xl:grid-cols-3">
              {todayAgendas.map((item) => {
                const journal = todayJournals.find((entry) => entry.id === item.id);
                const journalDone = journal?.journalStatus === 'SUBMITTED' || journal?.journalStatus === 'LOCKED';
                const attendanceDone = ['SUBMITTED', 'APPROVED', 'CORRECTED', 'LOCKED'].includes(item.attendance?.state ?? '');
                return (
                  <article key={item.id} className="flex min-w-0 flex-col justify-between gap-2 rounded-xl border border-slate-200 p-2.5 dark:border-[var(--border)]">
                    <div className="flex items-start gap-2.5">
                      <div className="shrink-0 rounded-lg bg-blue-50 px-2 py-1.5 text-center dark:bg-blue-400/10"><p className="text-xs font-black text-brand-700 dark:text-blue-100">{(item.effectiveStartsAt ?? item.schedule?.startsAt ?? '--:--').slice(0,5)}</p><p className="text-[10px] text-muted">{(item.effectiveEndsAt ?? item.schedule?.endsAt ?? '--:--').slice(0,5)}</p></div>
                      <div className="min-w-0"><h4 className="truncate text-sm font-black text-slate-900 dark:text-[var(--text)]">{item.subject.name}</h4><p className="mt-0.5 text-xs text-muted">{item.class.name} - Jam ke-{item.effectivePeriodNumber ?? '-'}</p>
                        <div className="mt-1 flex flex-wrap gap-1">
                          <span className={attendanceDone ? 'rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-200' : 'rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-400/10 dark:text-amber-200'}>Presensi {attendanceDone ? 'selesai' : 'belum'}</span>
                          <span className={journalDone ? 'rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-200' : 'rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-400/10 dark:text-amber-200'}>Jurnal {journalDone ? 'selesai' : journal?.journalStatus === 'DRAFT' ? 'draft' : 'belum'}</span>
                        </div>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5"><Link href="/teacher/attendance" className="rounded-lg bg-brand-600 px-2 py-2 text-center text-[11px] font-bold text-white">Presensi</Link><Link href="/teacher/journals" className="rounded-lg border border-slate-200 px-2 py-2 text-center text-[11px] font-bold text-slate-700 dark:border-[var(--border)] dark:text-[var(--text)]">Jurnal</Link></div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
        <div className="grid gap-3">
          <div className="surface-card rounded-2xl p-3 sm:p-4">
            <div className="flex items-center justify-between gap-2"><div><p className="text-xs font-black uppercase tracking-[0.12em] text-brand-700">Tugas Saya</p><h2 className="mt-0.5 text-base font-black text-slate-900 dark:text-[var(--text)]">Yang perlu diselesaikan</h2></div><span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-black text-amber-700 dark:bg-amber-400/10 dark:text-amber-200">{pendingTaskCount} item</span></div>
            <div className="mt-3 space-y-1.5">
              {pendingTasks.map((task) => <Link key={task.label} href={task.href} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-800 hover:border-brand-300 hover:text-brand-700 dark:border-[var(--border)] dark:text-[var(--text)]"><span>{task.label}</span><span className="shrink-0 rounded-md bg-amber-50 px-2 py-1 text-amber-700 dark:bg-amber-400/10 dark:text-amber-200">{task.value} {task.unit}</span></Link>)}
              {state === 'loading' ? <p className="rounded-lg bg-slate-50 px-3 py-3 text-xs text-muted dark:bg-[var(--surface-soft)]">Memuat daftar tugas...</p> : null}
              {state === 'success' && pendingTasks.length === 0 ? <p className="rounded-lg bg-emerald-50 px-3 py-3 text-xs font-semibold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-200">Tidak ada tugas tertunda.</p> : null}
            </div>
          </div>
          <div className="surface-card rounded-2xl p-3 sm:p-4">
            <div className="flex items-center justify-between gap-2"><div><p className="text-xs font-black uppercase tracking-[0.12em] text-brand-700">Jadwal Berikutnya</p><h2 className="mt-0.5 text-base font-black text-slate-900 dark:text-[var(--text)]">Agenda mengajar mendatang</h2></div><Link href="/teacher/schedules" className="text-xs font-bold text-brand-700">Semua jadwal</Link></div>
            <div className="mt-3 space-y-2">
              {upcomingSchedules.map((item) => <div key={item.id} className="flex items-center gap-3 rounded-lg border border-slate-200 px-3 py-2 dark:border-[var(--border)]"><div className="min-w-12 rounded-lg bg-blue-50 px-2 py-1 text-center dark:bg-blue-400/10"><p className="text-[10px] font-bold text-brand-700 dark:text-blue-100">{weekdayNames[item.dayOfWeek] ?? 'Hari'}</p><p className="text-xs font-black text-slate-800 dark:text-[var(--text)]">{item.startsAt.slice(0,5)}</p></div><div className="min-w-0 flex-1"><p className="truncate text-xs font-black text-slate-900 dark:text-[var(--text)]">{item.subject.name}</p><p className="truncate text-[11px] text-muted">{item.class.name} - {item.startsAt.slice(0,5)} sampai {item.endsAt.slice(0,5)}</p></div></div>)}
              {upcomingSchedules.length === 0 ? <p className="rounded-lg bg-slate-50 px-3 py-3 text-xs text-muted dark:bg-[var(--surface-soft)]">Belum ada jadwal mengajar berikutnya.</p> : null}
            </div>
          </div>
        </div>
      </section>
      <section className="surface-card mt-3 rounded-2xl p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-xs font-black uppercase tracking-[0.12em] text-brand-700">Ringkasan Mingguan</p><h2 className="mt-0.5 text-base font-black text-slate-900 dark:text-[var(--text)]">Beban mengajar minggu ini</h2></div><Link href="/teacher/schedules" className="text-xs font-bold text-brand-700">Lihat jadwal lengkap</Link></div>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <TeacherMiniStat label="Total sesi per minggu" value={weeklySchedules.length} tone="primary" />
          <TeacherMiniStat label="Kelas diampu" value={weeklyClassCount} tone="neutral" />
          <TeacherMiniStat label="Mata pelajaran" value={weeklySubjectCount} tone="success" />
          <TeacherMiniStat label="Hari mengajar" value={weeklyDayCount} tone="warning" />
        </div>
      </section>
      {isHomeroom ? <section className="surface-card mt-3 rounded-2xl p-3 sm:p-4"><div className="flex items-center justify-between gap-2"><div><p className="text-xs font-black uppercase tracking-[0.12em] text-brand-700">Wali Kelas</p><h2 className="mt-0.5 text-base font-black text-slate-900 dark:text-[var(--text)]">Tugas kelas binaan</h2></div><div className="flex gap-3"><Link href="/homeroom/students" className="text-xs font-bold text-brand-700">Data siswa</Link><Link href="/homeroom/leave-requests" className="text-xs font-bold text-brand-700">Izin/sakit</Link></div></div></section> : null}
  </>
  );
}

function TeacherMiniStat({
  label,
  tone,
  value,
}: {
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

  return (
    <div className={`rounded-xl border px-2.5 py-1.5 ${toneClass}`}>
      <p className="text-lg font-black leading-none">{value}</p>
      <p className="mt-0.5 text-[10px] font-black leading-tight">{label}</p>
    </div>
  );
}

function getLocalDateOnly() {
  return getSchoolDateKey();
}

function formatReadableDate(value: string) {
  return formatSchoolDate(value);
}
