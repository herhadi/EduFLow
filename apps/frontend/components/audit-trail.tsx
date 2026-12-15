'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, type ActivityTrailItem, type LoginAuditItem } from '../lib/api';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { EmptyState } from './ui/empty-state';
import { LoadingState } from './ui/loading';
import { SearchInput } from './ui/search';
import { SurfaceCard } from './ui/card';
import {
  formatSchoolDate,
  formatSchoolDateTime,
  getSchoolDateKey,
} from '../lib/school-time';

type LoadState = 'idle' | 'loading' | 'success' | 'error';
type CalendarDay = {
  date: string;
  count: number;
  auditCount: number;
  loginCount: number;
  notificationCount: number;
};

const weekdays = ['Ahd', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const monthLabel = (value: Date) =>
  new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(value);
const dateKey = (value: Date) => getSchoolDateKey(value);

export function AuditTrail() {
  const [activities, setActivities] = useState<ActivityTrailItem[]>([]);
  const [loginAudits, setLoginAudits] = useState<LoginAuditItem[]>([]);
  const [calendarDays, setCalendarDays] = useState<CalendarDay[]>([]);
  const [loadState, setLoadState] = useState<LoadState>('idle');
  const [calendarLoading, setCalendarLoading] = useState(false);
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const [year, month] = getSchoolDateKey().split('-').map(Number);
    return new Date(Date.UTC(year, month - 1, 1, 12));
  });
  const [selectedDate, setSelectedDate] = useState(() => dateKey(new Date()));
  const [query, setQuery] = useState('');

  const monthKey =
    visibleMonth.getUTCFullYear() +
    '-' +
    String(visibleMonth.getUTCMonth() + 1).padStart(2, '0');

  const loadCalendar = useCallback(async () => {
    setCalendarLoading(true);
    try {
      const response = await api.getAuditCalendar(monthKey);
      setCalendarDays(response.data);
      const currentSelection = selectedDate.slice(0, 7) === monthKey;
      if (!currentSelection && response.data.length) {
        setSelectedDate(response.data[response.data.length - 1].date);
      } else if (!currentSelection) {
        setSelectedDate(`${monthKey}-01`);
      }
    } catch {
      setCalendarDays([]);
    } finally {
      setCalendarLoading(false);
    }
  }, [monthKey, selectedDate]);

  const loadDetails = useCallback(async () => {
    if (!selectedDate) return;
    setLoadState('loading');
    try {
      const [activityResponse, loginResponse] = await Promise.all([
        api.getActivityTrail(selectedDate),
        api.getLoginAudit(selectedDate),
      ]);
      setActivities(activityResponse.data);
      setLoginAudits(loginResponse.data);
      setLoadState('success');
    } catch {
      setLoadState('error');
    }
  }, [selectedDate]);

  useEffect(() => {
    void loadCalendar();
  }, [loadCalendar]);
  useEffect(() => {
    void loadDetails();
  }, [loadDetails]);

  const filteredActivities = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return activities.filter(
      (activity) =>
        !normalizedQuery ||
        [
          activity.action,
          activity.description,
          activity.entityType,
          activity.entityId,
          activity.source,
          activity.actor,
          activity.notification?.channel,
          activity.notification?.status,
          activity.notification?.recipient,
          activity.notification?.recipientName,
          activity.notification?.subject,
          activity.notification?.message,
          activity.notification?.templateKey,
          activity.notification?.lastError,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(normalizedQuery)
    );
  }, [activities, query]);

  const auditLogs = filteredActivities.filter(
    (activity) => activity.source !== 'notification'
  );
  const notificationLogs = filteredActivities.filter(
    (activity) => activity.source === 'notification'
  );

  const daysInMonth = new Date(
    Date.UTC(
      visibleMonth.getUTCFullYear(),
      visibleMonth.getUTCMonth() + 1,
      0,
      12
    )
  ).getUTCDate();
  const leadingDays = new Date(
    Date.UTC(visibleMonth.getUTCFullYear(), visibleMonth.getUTCMonth(), 1, 12)
  ).getUTCDay();
  const counts = useMemo(
    () => new Map(calendarDays.map((day) => [day.date, day.count])),
    [calendarDays]
  );
  const totalCount = calendarDays.reduce((sum, day) => sum + day.count, 0);
  const selectedCalendarDay = calendarDays.find(
    (day) => day.date === selectedDate
  );

  function changeMonth(offset: number) {
    setVisibleMonth(
      (current) =>
        new Date(
          Date.UTC(
            current.getUTCFullYear(),
            current.getUTCMonth() + offset,
            1,
            12
          )
        )
    );
  }
  function changeYear(offset: number) {
    setVisibleMonth(
      (current) =>
        new Date(
          Date.UTC(
            current.getUTCFullYear() + offset,
            current.getUTCMonth(),
            1,
            12
          )
        )
    );
  }
  function goToday() {
    const today = new Date();
    const [year, month] = dateKey(today).split('-').map(Number);
    setVisibleMonth(new Date(Date.UTC(year, month - 1, 1, 12)));
    setSelectedDate(dateKey(today));
  }

  return (
    <SurfaceCard className="mt-8 rounded-2xl sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
            Audit Trail
          </h2>
          <p className="mt-1 text-sm text-muted">
            Pilih tanggal untuk melihat aktivitas sistem, notifikasi, dan
            riwayat login.
          </p>
        </div>
        <Button
          onClick={() => {
            void loadCalendar();
            void loadDetails();
          }}
        >
          Refresh
        </Button>
      </div>

      <section
        className="mt-5 rounded-2xl border border-slate-200 p-3 dark:border-slate-700 sm:p-4"
        aria-label="Kalender aktivitas"
      >
        <div className="overflow-hidden rounded-2xl bg-gradient-to-r from-blue-950 via-blue-900 to-sky-600 px-4 py-4 text-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.16em] text-amber-300">
                Riwayat Sekolah
              </p>
              <h3 className="mt-1 text-lg font-black capitalize sm:text-xl">
                {monthLabel(visibleMonth)}
              </h3>
              <p className="mt-1 text-[11px] font-medium text-blue-100">
                Pilih tanggal untuk melihat aktivitas
              </p>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Tahun sebelumnya"
                onClick={() => changeYear(-1)}
                className="grid size-8 place-items-center rounded-lg border border-white/10 bg-white/15 text-sm font-bold text-white hover:bg-white/25"
              >
                «
              </button>
              <button
                type="button"
                aria-label="Bulan sebelumnya"
                onClick={() => changeMonth(-1)}
                className="grid size-8 place-items-center rounded-lg border border-white/10 bg-white/15 text-lg font-bold text-white hover:bg-white/25"
              >
                ‹
              </button>
              <button
                type="button"
                aria-label="Bulan berikutnya"
                onClick={() => changeMonth(1)}
                className="grid size-8 place-items-center rounded-lg border border-white/10 bg-white/15 text-lg font-bold text-white hover:bg-white/25"
              >
                ›
              </button>
              <button
                type="button"
                aria-label="Tahun berikutnya"
                onClick={() => changeYear(1)}
                className="grid size-8 place-items-center rounded-lg border border-white/10 bg-white/15 text-sm font-bold text-white hover:bg-white/25"
              >
                »
              </button>
              <button
                type="button"
                onClick={goToday}
                className="ml-1 rounded-lg border border-white/10 bg-white/15 px-3 py-2 text-xs font-black text-white hover:bg-white/25"
              >
                Hari ini
              </button>
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-7 gap-1">
          {weekdays.map((day, index) => (
            <div
              key={day}
              className={`py-2 text-center text-[11px] font-semibold ${index === 0 ? 'text-rose-600 dark:text-rose-300' : 'text-muted'}`}
            >
              {day}
            </div>
          ))}
          {Array.from({ length: leadingDays }, (_, index) => (
            <div key={`empty-${index}`} />
          ))}
          {Array.from({ length: daysInMonth }, (_, index) => {
            const day = index + 1;
            const key = dateKey(
              new Date(
                Date.UTC(
                  visibleMonth.getUTCFullYear(),
                  visibleMonth.getUTCMonth(),
                  day,
                  12
                )
              )
            );
            const count = counts.get(key) ?? 0;
            const selected = selectedDate === key;
            const today = key === dateKey(new Date());
            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedDate(key)}
                aria-pressed={selected}
                className={`relative calendar-day-cell flex min-w-0 flex-col items-center justify-center rounded-xl border text-base transition-colors sm:text-lg ${selected ? 'border-sky-500 bg-sky-600 text-white' : 'border-slate-100 bg-white text-slate-700 hover:border-sky-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'} ${today && !selected ? 'border-sky-500 ring-2 ring-sky-200 dark:ring-sky-900' : ''} ${!selected && new Date(`${key}T12:00:00`).getDay() === 0 ? '!border-rose-100 !bg-rose-50/70 !text-rose-600 dark:!border-rose-900/60 dark:!bg-rose-950/25 dark:!text-rose-300' : ''}`}
              >
                <span className={today ? 'font-extrabold' : 'font-semibold'}>
                  {day}
                </span>
                {count > 0 ? (
                  <span
                    className={`mt-0.5 min-w-4 rounded-full px-1 text-[9px] font-bold leading-4 ${selected ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'}`}
                  >
                    {count > 99 ? '99+' : count}
                  </span>
                ) : (
                  <span className="mt-0.5 h-4" />
                )}
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
          <span>
            <span className="mr-1 inline-block h-2 w-2 rounded-full bg-emerald-500" />
            Tanggal dengan aktivitas
          </span>
          <span>
            {calendarLoading
              ? 'Memuat kalender…'
              : `${totalCount.toLocaleString('id-ID')} aktivitas bulan ini`}
          </span>
        </div>
      </section>

      <div className="mt-5 grid gap-2 sm:grid-cols-[minmax(14rem,1fr)_auto]">
        <SearchInput
          id="audit-search"
          onClear={() => setQuery('')}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Cari aktivitas atau pengguna..."
          value={query}
        />
        <div className="flex flex-col justify-center rounded-xl bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
          <span>{formatSchoolDate(selectedDate)}</span>
          {selectedCalendarDay ? (
            <span className="mt-0.5 text-[11px] font-medium text-muted">
              Kalender: Audit {selectedCalendarDay.auditCount} · Login{' '}
              {selectedCalendarDay.loginCount} · Notifikasi{' '}
              {selectedCalendarDay.notificationCount}
            </span>
          ) : null}
        </div>
      </div>

      {loadState === 'error' ? (
        <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Audit trail belum bisa dimuat. Pastikan backend berjalan.
        </div>
      ) : null}
      {loadState === 'loading' ? (
        <div className="mt-5">
          <LoadingState label="Memuat audit trail..." />
        </div>
      ) : null}

      <section className="mt-6" aria-labelledby="audit-log-heading">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3
            id="audit-log-heading"
            className="text-base font-bold text-slate-900 dark:text-white"
          >
            Riwayat Aktivitas
          </h3>
          <Badge tone="muted">{auditLogs.length}</Badge>
        </div>
        <div className="max-h-[min(24rem,48vh)] overflow-y-auto pr-1">
          <div className="relative">
          {auditLogs.map((activity, index) => (
            <ActivityCard activity={activity} key={activity.id} showLine={index < auditLogs.length - 1} lineClassName="bg-blue-200 dark:bg-blue-500/40" />
          ))}
          {loadState === 'success' && auditLogs.length === 0 ? (
            <EmptyState title="Belum ada aktivitas pada tanggal ini." />
          ) : null}
          </div>
        </div>
      </section>

      <LoginAuditPanel
        audits={loginAudits}
        query={query}
        loadState={loadState}
      />

      <section
        className="mt-6 border-t border-slate-200 pt-6 dark:border-slate-700"
        aria-labelledby="notification-log-heading"
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3
            id="notification-log-heading"
            className="text-base font-bold text-slate-900 dark:text-white"
          >
            Riwayat Notifikasi
          </h3>
          <Badge tone="muted">{notificationLogs.length}</Badge>
        </div>
        <div className="max-h-[min(24rem,48vh)] overflow-y-auto pr-1">
          <div className="relative">
          {notificationLogs.map((activity, index) => (
            <ActivityCard activity={activity} key={activity.id} showLine={index < notificationLogs.length - 1} lineClassName="bg-orange-200 dark:bg-orange-500/40" />
          ))}
          {loadState === 'success' && notificationLogs.length === 0 ? (
            <EmptyState title="Belum ada notifikasi pada tanggal ini." />
          ) : null}
          </div>
        </div>
      </section>
    </SurfaceCard>
  );
}

function LoginAuditPanel({
  audits,
  query,
  loadState,
}: {
  audits: LoginAuditItem[];
  query: string;
  loadState: LoadState;
}) {
  const normalizedQuery = query.trim().toLowerCase();
  const filtered = audits.filter((audit) => {
    const haystack = [
      audit.email,
      audit.status,
      audit.ipAddress,
      audit.userAgent,
      audit.reason,
      audit.user?.name,
      audit.user?.username,
      ...(audit.user?.roles ?? []),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return !normalizedQuery || haystack.includes(normalizedQuery);
  });
  return (
    <section
      className="mt-6 border-t border-slate-200 pt-6 dark:border-slate-700"
      aria-labelledby="login-audit-heading"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3
          id="login-audit-heading"
          className="text-base font-bold text-slate-900 dark:text-white"
        >
          Riwayat Login
        </h3>
        <Badge tone="muted">{filtered.length}</Badge>
      </div>
      <p className="mt-1 text-sm text-muted">
        Siapa yang login, dari IP mana, menggunakan browser/perangkat apa, dan
        kapan.
      </p>
      <div className="mt-4 max-h-[min(24rem,48vh)] overflow-y-auto pr-1">
        <div className="relative">
        {filtered.map((audit, index) => (
          <LoginAuditCard audit={audit} key={audit.id} showLine={index < filtered.length - 1} />
        ))}
        {loadState === 'success' && filtered.length === 0 ? (
          <EmptyState title="Belum ada riwayat login pada tanggal ini." />
        ) : null}
        </div>
      </div>
    </section>
  );
}

function LoginAuditCard({ audit, showLine }: { audit: LoginAuditItem; showLine: boolean }) {
  return (
    <article className="relative flex gap-4 py-4 first:pt-2 last:pb-2">
      {showLine ? <span className="absolute left-[21px] top-[38px] first:top-[30px] bottom-[-38px] z-0 w-px bg-violet-200 dark:bg-violet-500/40" /> : null}
      <div className="relative z-10 grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-violet-600 text-xs font-semibold text-white ring-4 ring-white dark:ring-[var(--surface-solid)]">
        {formatTime(audit.createdAt)}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
            {audit.user?.name ?? audit.email}
          </p>
          <span className={`shrink-0 text-xs font-medium ${audit.status === 'SUCCESS' ? 'text-emerald-700' : 'text-red-700'}`}>
            {audit.status === 'SUCCESS' ? 'Berhasil' : 'Gagal'}
          </span>
        </div>
        <p className="mt-1 break-all text-xs text-muted">{audit.email}</p>
        <p className="text-xs text-muted">
          {audit.user?.username ? `@${audit.user.username} · ` : ''}
          {audit.user?.roles.join(', ') || 'User tidak ditemukan'}
        </p>
        <div className="mt-2 grid gap-1 text-xs text-muted sm:grid-cols-2">
          <p>{formatSchoolDateTime(audit.createdAt)}</p>
          <p>IP: {audit.ipAddress ?? '-'}</p>
          <p className="sm:col-span-2">
            {getDeviceLabel(audit.userAgent)}{' '}
            <span className="break-all">({audit.userAgent ?? 'tidak tersedia'})</span>
          </p>
          {audit.reason ? <p className="sm:col-span-2">{audit.reason}</p> : null}
        </div>
      </div>
    </article>
  );
}

function getDeviceLabel(userAgent?: string | null) {
  if (!userAgent) return 'Tidak diketahui';
  const browser = userAgent.includes('Edg/')
    ? 'Microsoft Edge'
    : userAgent.includes('Chrome/')
      ? 'Google Chrome'
      : userAgent.includes('Firefox/')
        ? 'Mozilla Firefox'
        : userAgent.includes('Safari/')
          ? 'Safari'
          : 'Browser lain';
  const device = /Android/i.test(userAgent)
    ? 'Android'
    : /iPhone|iPad/i.test(userAgent)
      ? 'iOS'
      : /Windows/i.test(userAgent)
        ? 'Windows'
        : /Macintosh|Mac OS X/i.test(userAgent)
          ? 'macOS'
          : /Linux/i.test(userAgent)
            ? 'Linux'
            : 'Perangkat lain';
  return `${browser} · ${device}`;
}

function ActivityCard({ activity, showLine, lineClassName }: { activity: ActivityTrailItem; showLine: boolean; lineClassName: string }) {
  const counselingChange = activity.source === 'audit' && activity.entityType === 'CounselingCase'
    ? activity.metadata as { before?: { status?: string }; after?: { status?: string; reopenReason?: string } } | undefined
    : undefined;
  if (activity.source === 'notification' && activity.notification) {
    return <NotificationActivityCard activity={activity} showLine={showLine} lineClassName={lineClassName} />;
  }
  return (
    <article className="relative py-4 first:pt-2 last:pb-2">
      {showLine ? <span className={"absolute left-[21px] top-[38px] first:top-[30px] bottom-[-38px] z-0 w-px " + lineClassName} /> : null}
      <div className="flex gap-4">
        <div className="relative z-10 flex shrink-0 flex-col items-center">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-blue-600 text-xs font-semibold text-white ring-4 ring-white dark:ring-[var(--surface-solid)]">
            {formatTime(activity.time)}
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-medium text-slate-800 dark:text-slate-100">
            {activity.description || friendlyAction(activity.action)}
          </h3>
          <p className="mt-1 text-sm text-muted">
            {friendlyEntity(activity.entityType)}
          </p>
          {counselingChange ? (
            <details className="mt-2 rounded-xl border border-blue-200 bg-blue-50/70 px-3 py-2 text-xs dark:border-blue-900 dark:bg-blue-950/20">
              <summary className="cursor-pointer font-bold text-blue-800 dark:text-blue-300">Lihat detail perubahan status</summary>
              <div className="mt-2 space-y-1.5 text-slate-700 dark:text-slate-200">
                <p>Status sebelumnya: <span className="font-semibold">{counselingStatusLabel(counselingChange.before?.status)}</span></p>
                <p>Status setelahnya: <span className="font-semibold">{counselingStatusLabel(counselingChange.after?.status)}</span></p>
                {counselingChange.after?.reopenReason ? (
                  <div className="border-t border-blue-200 pt-2 dark:border-blue-900">
                    <p className="font-bold">Alasan dibuka kembali</p>
                    <p className="mt-1 whitespace-pre-wrap break-words">{counselingChange.after.reopenReason}</p>
                  </div>
                ) : null}
              </div>
            </details>
          ) : null}
          {activity.actor ? (
            <p className="mt-1 text-xs text-slate-500">
              Dilakukan oleh{' '}
              <span className="font-medium text-slate-700 dark:text-slate-200">
                {activity.actor}
              </span>
            </p>
          ) : null}
        </div>
      </div>
    </article>
  );
}

function NotificationActivityCard({ activity, showLine, lineClassName }: { activity: ActivityTrailItem; showLine: boolean; lineClassName: string }) {
  const notification = activity.notification!;
  const statusLabel =
    notification.status === 'SENT'
      ? 'Terkirim'
      : notification.status === 'FAILED'
        ? 'Gagal'
        : 'Menunggu';
  return (
    <article className="relative flex gap-4 py-4 first:pt-2 last:pb-2">
      {showLine ? <span className={"absolute left-[21px] top-[38px] first:top-[30px] bottom-[-38px] z-0 w-px " + lineClassName} /> : null}
      <div className="relative z-10 grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-orange-500 text-xs font-semibold text-white ring-4 ring-white dark:ring-[var(--surface-solid)]">
        {formatTime(activity.time)}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
              {notification.subject || friendlyAction(notification.templateKey || 'notification.sent')}
            </p>
            <p className="mt-0.5 text-xs text-muted">
              {friendlyChannel(notification.channel)} · {notification.recipientName || notification.recipient}
            </p>
          </div>
          <span className={`shrink-0 text-xs font-medium ${notification.status === 'SENT' ? 'text-emerald-700 dark:text-emerald-300' : notification.status === 'FAILED' ? 'text-red-700 dark:text-red-300' : 'text-amber-700 dark:text-amber-300'}`}>
            {statusLabel}
          </span>
        </div>
        <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-600 dark:text-slate-300">
          {notification.message}
        </p>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 border-t border-slate-100 pt-2 text-xs text-muted dark:border-slate-700">
          <span>Penerima: {notification.recipient}</span>
          <span>Percobaan: {notification.attempts}</span>
          <span>{formatSchoolDateTime(activity.time)}</span>
        </div>
        {notification.lastError ? (
          <p className="mt-2 break-words text-xs text-red-700 dark:text-red-300">
            Keterangan gagal: {notification.lastError}
          </p>
        ) : null}
      </div>
    </article>
  );
}

function friendlyChannel(channel: string) {
  const labels: Record<string, string> = { WHATSAPP: 'WhatsApp', TELEGRAM: 'Telegram', EMAIL: 'Email', IN_APP: 'Notifikasi aplikasi' };
  return labels[channel] ?? channel.replace(/[_-]+/g, ' ');
}
function friendlyAction(action: string) {
  const labels: Record<string, string> = {
    'attendance.submitted': 'Presensi dikirim',
    'attendance.opened': 'Presensi dibuka',
    'attendance.approved': 'Presensi disetujui',
    'notification.sent': 'Notifikasi terkirim',
    'notification.failed': 'Notifikasi gagal',
    'notification.retry': 'Notifikasi dicoba ulang',
    'schedule.updated': 'Jadwal diperbarui',
    'schedule.created': 'Jadwal ditambahkan',
    'schedule.deleted': 'Jadwal dihapus',
    'agenda.generated': 'Agenda dibuat',
    'teaching-plan.approved': 'Rencana Mengajar disetujui',
    'teaching-plan.revision-requested': 'Rencana Mengajar perlu diperbaiki',
  };
  if (labels[action]) return labels[action];
  const words = action.replace(/[._-]+/g, ' ').trim();
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : 'Perubahan data';
}
function friendlyEntity(entityType: string) {
  const labels: Record<string, string> = {
    attendance: 'Presensi', schedule: 'Jadwal Pelajaran', teacher: 'Guru',
    student: 'Peserta Didik', class: 'Rombongan Belajar', user: 'Akun Pengguna',
    academic_calendar: 'Kalender Pendidikan', school_year: 'Tahun Ajaran',
    notification: 'Pengiriman Notifikasi', teachingplan: 'Rencana Mengajar',
    teaching_plan: 'Rencana Mengajar', teachingjournal: 'Jurnal Mengajar',
    teaching_journal: 'Jurnal Mengajar', classjournalnote: 'Catatan Jurnal Kelas',
    class_journal_note: 'Catatan Jurnal Kelas', schoolyear: 'Tahun Ajaran',
    academiccalendarweek: 'Kalender Pendidikan', academic_calendar_week: 'Kalender Pendidikan',
    outgoingletter: 'Surat Keluar', incomingletter: 'Surat Masuk',
    systemsetting: 'Pengaturan Sistem', assessment: 'Penilaian', quiz: 'Kuis',
    semester: 'Semester', backup: 'Cadangan Data',
  };
  const key = entityType.toLowerCase().replace(/[ -]+/g, '_');
  return labels[key] ?? (entityType ? 'Bagian: ' + entityType.replace(/[._-]+/g, ' ') : 'Perubahan data');
}
function formatTime(value: string) {
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  }).format(new Date(value));
}

function counselingStatusLabel(status?: string) {
  const labels: Record<string, string> = {
    ACTIVE: 'Dalam Penanganan',
    FOLLOW_UP: 'Perlu Tindak Lanjut',
    CLOSED: 'Ditutup',
  };
  return status ? labels[status] ?? status : 'Tidak tersedia';
}
