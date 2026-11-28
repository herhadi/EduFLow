'use client';

import { useEffect, useRef, useState } from 'react';
import {
  api,
  type FailedJob,
  type OperationsDashboard,
  type R2StorageRangePreview,
  type R2StorageUsage,
  type SchoolYear,
} from '../lib/api';
import { formatNumber } from '../lib/format';
import {
  emptyOperationsBackups,
  emptyOperationsDashboard,
  formatBytes,
  formatLatency,
  formatUptime,
} from './operations-center/operations-center-utils';
import {
  HealthCard,
  MetricCard,
  PayloadDialog,
  QueueCount,
  StatusPill,
} from './operations-center/operations-status-components';
import { Button } from './ui/button';
import { EmptyState } from './ui/empty-state';
import {
  formatSchoolDateTime,
  formatSchoolTime,
  getSchoolDateKey,
} from '../lib/school-time';

type LoadState = 'idle' | 'loading' | 'success' | 'error';

export function OperationsCenter() {
  const [dashboard, setDashboard] = useState<OperationsDashboard>(
    emptyOperationsDashboard
  );
  const [loadState, setLoadState] = useState<LoadState>('idle');
  const [dashboardUpdatedAt, setDashboardUpdatedAt] = useState<Date | null>(
    null
  );
  const [message, setMessage] = useState<string | null>(null);
  const [selectedJob, setSelectedJob] = useState<FailedJob | null>(null);
  const [backups, setBackups] = useState(emptyOperationsBackups);
  const [backupState, setBackupState] = useState<'idle' | 'loading'>('idle');
  const [schoolYearId, setSchoolYearId] = useState('');
  const [r2From, setR2From] = useState(() =>
    getSchoolDateKey(new Date(Date.now() - 6 * 86_400_000))
  );
  const [r2To, setR2To] = useState(() => getSchoolDateKey());
  const [r2Prefix, setR2Prefix] = useState('');
  const [r2Preview, setR2Preview] = useState<R2StorageRangePreview | null>(
    null
  );
  const [r2Busy, setR2Busy] = useState(false);
  const [r2Usage, setR2Usage] = useState<R2StorageUsage | null>(null);
  const [r2UsageState, setR2UsageState] = useState<LoadState>('idle');
  const restoreInputRef = useRef<HTMLInputElement>(null);

  async function loadDashboard() {
    setLoadState('loading');

    try {
      const response = await api.getOperationsDashboard();
      setDashboard(response.data);
      setDashboardUpdatedAt(new Date());
      setLoadState('success');
    } catch {
      setLoadState('error');
    }
  }

  useEffect(() => {
    void loadDashboard();
    void loadBackups();
    void loadR2Usage();
  }, []);

  async function loadR2Usage() {
    setR2UsageState('loading');
    try {
      const response = await api.getR2Usage();
      setR2Usage(response.data);
      setR2UsageState('success');
    } catch {
      setR2Usage(null);
      setR2UsageState('error');
    }
  }

  async function loadBackups() {
    const schoolYearResponse = await api.getSchoolYears();
    const academicYears: SchoolYear[] = schoolYearResponse.data;
    setBackups((current) => ({ ...current, academicYears }));
    setSchoolYearId((current) => current || academicYears[0]?.id || '');
  }
  async function createDailyBackup() {
    setBackupState('loading');
    try {
      await api.createDailyBackup();
      setMessage('Backup harian sedang diunduh ke perangkat ini.');
    } catch {
      setMessage('Backup harian gagal dibuat.');
    } finally {
      setBackupState('idle');
    }
  }
  async function createAcademicBackup() {
    if (!schoolYearId) return;
    setBackupState('loading');
    try {
      const response = await api.createAcademicYearBackup(schoolYearId);
      setMessage(response.message ?? 'Arsip tahun ajaran berhasil dibuat.');
    } catch {
      setMessage('Arsip tahun ajaran gagal dibuat.');
    } finally {
      setBackupState('idle');
    }
  }
  async function restoreBackup(file?: File) {
    if (!file) return;
    const confirmation = window.prompt(
      `RESTORE DATABASE — TINDAKAN DESTRUKTIF\n\nFile: ${file.name}\nUkuran: ${formatBytes(file.size)}\n\nDatabase akan ditimpa oleh isi backup ini. Pastikan file benar dan backup terbaru sudah aman.\n\nKetik RESTORE untuk melanjutkan:`
    );
    if (confirmation !== 'RESTORE') {
      setMessage(
        'Restore dibatalkan. Tidak ada perubahan database yang dijalankan.'
      );
      return;
    }
    setBackupState('loading');
    try {
      const response = await api.restoreDailyBackup(file);
      setMessage(response.message ?? `Restore dari ${file.name} selesai.`);
      await loadDashboard();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? `Restore gagal: ${error.message}`
          : 'Restore gagal. Periksa log backend.'
      );
    } finally {
      setBackupState('idle');
      if (restoreInputRef.current) restoreInputRef.current.value = '';
    }
  }

  async function previewR2Range() {
    if (!r2From || !r2To || r2From > r2To) {
      setMessage('Rentang tanggal R2 tidak valid.');
      return;
    }
    setR2Busy(true);
    try {
      const response = await api.listR2Objects(r2From, r2To, r2Prefix);
      setR2Preview(response.data);
      setMessage(
        response.data.truncated
          ? `Preview dibatasi ${response.data.maxObjects} objek. Persempit tanggal atau isi prefix sebelum backup/hapus.`
          : `Preview R2 selesai: ${response.data.objectCount} objek.`
      );
    } catch (error) {
      setR2Preview(null);
      setMessage(
        error instanceof Error ? error.message : 'Gagal memuat objek R2.'
      );
    } finally {
      setR2Busy(false);
    }
  }

  async function backupR2Range() {
    if (
      !r2Preview ||
      r2Preview.from !== r2From ||
      r2Preview.to !== r2To ||
      r2Preview.prefix !== (r2Prefix.trim() || null) ||
      r2Preview.truncated ||
      r2Preview.objectCount === 0
    ) {
      setMessage('Muat preview rentang R2 yang valid sebelum membuat backup.');
      return;
    }
    if (
      !window.confirm(
        `Unduh arsip ZIP berisi ${r2Preview.objectCount} objek R2 (${formatBytes(r2Preview.totalSizeBytes)})? Arsip hanya diunduh ke perangkat ini.`
      )
    )
      return;
    setR2Busy(true);
    try {
      await api.downloadR2Backup(r2From, r2To, r2Prefix);
      setMessage('Backup R2 berhasil diunduh.');
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'Backup R2 gagal dibuat.'
      );
    } finally {
      setR2Busy(false);
    }
  }

  async function deleteR2Range() {
    if (
      !r2Preview ||
      r2Preview.from !== r2From ||
      r2Preview.to !== r2To ||
      r2Preview.prefix !== (r2Prefix.trim() || null) ||
      r2Preview.truncated ||
      r2Preview.objectCount === 0
    ) {
      setMessage('Muat preview rentang R2 yang valid sebelum menghapus.');
      return;
    }
    const confirmation = window.prompt(
      `PENGHAPUSAN PERMANEN: ${r2Preview.objectCount} objek R2 (${formatBytes(r2Preview.totalSizeBytes)}). Ketik persis DELETE R2 OBJECTS untuk melanjutkan.`
    );
    if (confirmation !== 'DELETE R2 OBJECTS') return;
    setR2Busy(true);
    try {
      const response = await api.deleteR2Range({
        from: r2From,
        to: r2To,
        ...(r2Prefix.trim() ? { prefix: r2Prefix.trim() } : {}),
        confirmation,
        expectedCount: r2Preview.objectCount,
        expectedSizeBytes: r2Preview.totalSizeBytes,
      });
      setMessage(response.message ?? 'Objek R2 dihapus.');
      setR2Preview(null);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'Penghapusan R2 gagal.'
      );
    } finally {
      setR2Busy(false);
    }
  }

  async function handleRetry(job: FailedJob) {
    setMessage(null);

    try {
      const response = await api.retryJob(job.queueName, job.id);
      setMessage(response.message ?? 'Job dikirim ulang.');
      await loadDashboard();
    } catch {
      setMessage('Retry job gagal. Pastikan Redis dan worker berjalan.');
    }
  }

  async function handleDiscard(job: FailedJob) {
    const confirmed = window.confirm(
      `Hapus job gagal ${job.name} (ID ${job.id}) dari antrean? Data job ini tidak dapat dipulihkan.`
    );
    if (!confirmed) return;
    setMessage(null);

    try {
      const response = await api.discardJob(job.queueName, job.id);
      setMessage(response.message ?? 'Job dihapus.');
      await loadDashboard();
    } catch {
      setMessage(
        'Discard job gagal. Job mungkin sedang aktif atau sudah hilang.'
      );
    }
  }

  return (
    <section className="mt-10 space-y-6">
      <div className="rounded-[2rem] border border-blue-100 bg-white p-4 shadow-sm dark:border-[var(--border)] dark:bg-[var(--surface-solid)] dark:shadow-none sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold">Dashboard Operasional</h2>
            <p className="mt-1 text-sm text-muted">
              Status runtime untuk database, Redis, queue, worker, dan
              notifikasi.
            </p>
          </div>
          <div className="flex flex-col items-start gap-2 sm:items-end">
            <Button
              disabled={loadState === 'loading'}
              onClick={() => void loadDashboard()}
            >
              {loadState === 'loading' ? 'Memuat...' : 'Refresh'}
            </Button>
            <p aria-live="polite" className="text-xs text-muted">
              {dashboardUpdatedAt
                ? `Terakhir dimuat ${dashboardUpdatedAt.toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', dateStyle: 'medium', timeStyle: 'short' })} WIB`
                : loadState === 'loading'
                  ? 'Memuat data operasional...'
                  : 'Data belum berhasil dimuat.'}
            </p>
          </div>
        </div>

        {loadState === 'error' ? (
          <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            Health check belum bisa dimuat. Pastikan backend berjalan.
          </div>
        ) : null}

        {message ? (
          <p className="mt-5 rounded-2xl bg-slate-50 p-4 text-sm text-slate-700">
            {message}
          </p>
        ) : null}

        <div className="mt-5 rounded-2xl border border-sky-100 bg-sky-50/80 p-3 shadow-sm dark:border-sky-400/20 dark:bg-sky-400/10 dark:shadow-none sm:p-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <MetricCard
              label="CPU Load"
              tone={
                dashboard.runtime.cpu.loadPercent >= 80
                  ? 'danger'
                  : dashboard.runtime.cpu.loadPercent >= 60
                    ? 'warning'
                    : 'info'
              }
              value={`${dashboard.runtime.cpu.loadPercent}%`}
            />
            <MetricCard
              label="RAM Server"
              tone={
                dashboard.runtime.memory.systemUsedPercent >= 85
                  ? 'danger'
                  : dashboard.runtime.memory.systemUsedPercent >= 70
                    ? 'warning'
                    : 'info'
              }
              value={`${dashboard.runtime.memory.systemUsedPercent}%`}
            />
            <MetricCard
              label="RAM Backend"
              tone="info"
              value={formatBytes(dashboard.runtime.memory.processRssBytes)}
            />
            <MetricCard
              label="Request/menit"
              tone="info"
              value={formatNumber(dashboard.requests.requestsPerMinute)}
            />
            <MetricCard
              label="Error/menit"
              tone={
                (dashboard.requests.serverErrorsPerMinute ?? 0) > 0
                  ? 'danger'
                  : (dashboard.requests.errorsPerMinute ?? 0) > 0
                    ? 'warning'
                    : 'info'
              }
              value={formatNumber(dashboard.requests.errorsPerMinute ?? 0)}
            />
            <MetricCard
              label="Uptime"
              tone="info"
              value={formatUptime(dashboard.runtime.uptimeSeconds)}
            />
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <HealthCard
            detail="Redis ping"
            label="Redis"
            status={dashboard.health.redis}
            value={formatLatency(dashboard.diagnostics?.redisLatencyMs)}
          />
          <HealthCard
            detail="waiting + active + delayed"
            label="Queue"
            status={dashboard.health.queue}
            value={formatNumber(
              dashboard.queueTotals.waiting +
                dashboard.queueTotals.active +
                dashboard.queueTotals.delayed
            )}
          />
          <HealthCard
            detail="failed jobs"
            label="Worker"
            status={dashboard.health.worker}
            value={formatNumber(dashboard.queueTotals.failed)}
          />
          <HealthCard
            detail="SELECT 1 latency"
            label="Database"
            status={dashboard.health.database}
            value={formatLatency(dashboard.diagnostics?.databaseLatencyMs)}
          />
          <HealthCard
            detail="pending + failed"
            label="Notification"
            status={dashboard.health.notification}
            value={formatNumber(
              (dashboard.queueTotals.notification?.waiting ?? 0) +
                (dashboard.queueTotals.notification?.failed ?? 0)
            )}
          />
          <HealthCard
            detailHref="#r2-usage-details"
            label="Cloudflare R2"
            status={dashboard.health.storage}
            tone={
              loadState !== 'success' ||
              dashboard.health.storage !== 'Healthy' ||
              !dashboard.storageSummary
                ? 'warning'
                : 'success'
            }
            value={
              loadState !== 'success'
                ? 'Belum diketahui'
                : dashboard.health.storage === 'Healthy' &&
                    dashboard.storageSummary
                  ? 'Terhubung'
                  : 'Pemeriksaan gagal'
            }
          />
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm text-slate-700 dark:border-[var(--border)] dark:bg-[var(--surface-soft)] dark:text-[var(--text-soft)]">
            <p className="font-black text-slate-900 dark:text-[var(--text)]">
              Traffic API
            </p>
            <p className="mt-1">
              {formatNumber(dashboard.requests.recentRequests)} request dalam{' '}
              {Math.round(dashboard.requests.windowSeconds / 60)} menit terakhir
              · rata-rata {dashboard.requests.averageDurationMs} ms · error{' '}
              {formatNumber(dashboard.requests.errorsPerMinute ?? 0)}/menit.
            </p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm text-slate-700 dark:border-[var(--border)] dark:bg-[var(--surface-soft)] dark:text-[var(--text-soft)]">
            <p className="font-black text-slate-900 dark:text-[var(--text)]">
              Notification Queue
            </p>
            <p className="mt-1">
              Waiting{' '}
              {formatNumber(dashboard.queueTotals.notification?.waiting ?? 0)} ·
              Active{' '}
              {formatNumber(dashboard.queueTotals.notification?.active ?? 0)} ·
              Failed{' '}
              {formatNumber(dashboard.queueTotals.notification?.failed ?? 0)}
            </p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm text-slate-700 dark:border-[var(--border)] dark:bg-[var(--surface-soft)] dark:text-[var(--text-soft)]">
            <p className="font-black text-slate-900 dark:text-[var(--text)]">
              Attendance Queue
            </p>
            <p className="mt-1">
              Waiting{' '}
              {formatNumber(dashboard.queueTotals.attendance?.waiting ?? 0)} ·
              Active{' '}
              {formatNumber(dashboard.queueTotals.attendance?.active ?? 0)} ·
              Failed{' '}
              {formatNumber(dashboard.queueTotals.attendance?.failed ?? 0)}
            </p>
          </div>
        </div>
        <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm text-slate-700 dark:border-[var(--border)] dark:bg-[var(--surface-soft)] dark:text-[var(--text-soft)]">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-black text-slate-900 dark:text-[var(--text)]">
                Error API Terbaru
              </p>
              <p className="mt-1 text-xs text-muted">
                4xx biasanya akses/validasi/token, sedangkan 5xx perlu dicek
                sebagai error backend.
              </p>
            </div>
            <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-black text-slate-700 dark:border-[var(--border)] dark:bg-[var(--surface-solid)] dark:text-[var(--text)]">
              {formatNumber(dashboard.requests.recentErrors?.length ?? 0)} item
            </span>
          </div>
          {dashboard.requests.recentErrors?.length ? (
            <div className="mt-4 grid gap-2">
              {dashboard.requests.recentErrors.map((error) => (
                <article
                  className="grid gap-2 rounded-lg border border-slate-200 bg-white p-3 dark:border-[var(--border)] dark:bg-[var(--surface-solid)] sm:grid-cols-[auto_1fr_auto] sm:items-center"
                  key={`${error.recordedAt}-${error.method}-${error.path}-${error.statusCode}`}
                >
                  <span
                    className={`inline-flex w-fit rounded-full px-2.5 py-1 text-xs font-black ${error.statusCode >= 500 ? 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-200' : 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-200'}`}
                  >
                    {error.statusCode}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-black text-slate-900 dark:text-[var(--text)]">
                      {error.method} {error.path}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-xs text-muted">
                      {error.error ||
                        (error.statusCode >= 500
                          ? 'Error backend tanpa pesan detail.'
                          : 'Request ditolak, tidak valid, atau tidak ditemukan.')}
                    </p>
                  </div>
                  <p className="text-xs font-bold text-muted sm:text-right">
                    {formatErrorTime(error.recordedAt)} ·{' '}
                    {formatNumber(error.durationMs)} ms
                  </p>
                </article>
              ))}
            </div>
          ) : (
            <p className="mt-4 rounded-lg border border-emerald-100 bg-emerald-50 p-3 text-sm font-bold text-emerald-800 dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-100">
              Belum ada error API dalam window monitoring.
            </p>
          )}
        </div>
      </div>

      <div
        id="r2-usage-details"
        className="surface-card scroll-mt-6 rounded-lg p-4 sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">Rincian Cloudflare R2</h2>
            <p className="mt-1 text-sm text-muted">
              Ringkasan ukuran dan jumlah objek bucket yang terhubung ke
              EduFlow.
            </p>
          </div>
          <Button
            onClick={() => void loadR2Usage()}
            disabled={r2UsageState === 'loading'}
          >
            {r2UsageState === 'loading' ? 'Memuat...' : 'Refresh Usage'}
          </Button>
        </div>
        {r2UsageState === 'error' ? (
          <p className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100">
            Usage belum tersedia. Periksa konfigurasi R2 dan izin Cloudflare
            Analytics atau izin membaca daftar objek bucket.
          </p>
        ) : r2Usage ? (
          <>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-[var(--border)] p-4">
                <p className="text-sm text-muted">Bucket</p>
                <p className="mt-1 break-all text-lg font-bold">
                  {r2Usage.bucket}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border)] p-4">
                <p className="text-sm text-muted">Total objek</p>
                <p className="mt-1 text-2xl font-bold">
                  {formatNumber(r2Usage.objectCount)}
                  {r2Usage.isPartial ? '+' : ''}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border)] p-4">
                <p className="text-sm text-muted">Ukuran tersimpan</p>
                <p className="mt-1 text-2xl font-bold">
                  {formatBytes(r2Usage.totalSizeBytes)}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border)] p-4">
                <p className="text-sm text-muted">Status data</p>
                <p className="mt-1 text-lg font-bold">
                  {r2Usage.isPartial ? 'Estimasi parsial' : 'Tersedia'}
                </p>
              </div>
            </div>
            <p className="mt-3 text-xs text-muted">
              Diperiksa: {formatSchoolDateTime(r2Usage.checkedAt)} · Sumber:{' '}
              {r2Usage.source}.
              {r2Usage.isPartial
                ? ' Hasil parsial karena batas listing 10.000 objek; gunakan Cloudflare Analytics untuk angka yang lebih lengkap.'
                : ''}{' '}
              Ukuran storage bukan tagihan biaya R2.
            </p>
          </>
        ) : (
          <p className="mt-4 text-sm text-muted">
            {r2UsageState === 'loading'
              ? 'Mengambil data pemakaian R2...'
              : 'Klik Refresh Usage untuk memuat data.'}
          </p>
        )}
      </div>

      <div className="surface-card rounded-lg p-4 sm:p-6">
        <div>
          <h2 className="text-lg font-bold">Backup & Arsip</h2>
          <p className="mt-1 text-sm text-muted">
            Backup harian langsung diunduh ke perangkat admin. Arsip tahun
            ajaran disimpan di server.
          </p>
        </div>
        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          <section className="rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] p-4">
            <p className="font-bold">Backup Harian</p>
            <p className="mt-1 text-sm text-muted">
              Snapshot seluruh database untuk disimpan di perangkat ini.
            </p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <button
                className="school-primary-button rounded-xl px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-60"
                disabled={backupState === 'loading'}
                onClick={() => void createDailyBackup()}
                type="button"
              >
                {backupState === 'loading'
                  ? 'Menyiapkan...'
                  : 'Download Backup'}
              </button>
              <button
                className="secondary-button rounded-xl px-4 py-2 text-sm font-black"
                onClick={() => restoreInputRef.current?.click()}
                type="button"
              >
                Restore Backup
              </button>
              <input
                accept=".dump"
                className="hidden"
                onChange={(event) =>
                  void restoreBackup(event.target.files?.[0])
                }
                ref={restoreInputRef}
                type="file"
              />
            </div>
          </section>
          <section className="rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] p-4">
            <p className="font-bold">Arsip Tahun Ajaran</p>
            <p className="mt-1 text-sm text-muted">
              Simpan snapshot relasional untuk tahun ajaran terpilih.
            </p>
            <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto]">
              <select
                className="min-h-11 rounded-xl border border-[var(--border)] bg-[var(--surface-solid)] px-3 text-sm"
                onChange={(event) => setSchoolYearId(event.target.value)}
                value={schoolYearId}
              >
                <option value="">Pilih tahun ajaran</option>
                {backups.academicYears.map((year) => (
                  <option key={year.id} value={year.id}>
                    {year.name}
                  </option>
                ))}
              </select>
              <button
                className="secondary-button rounded-xl px-4 py-2 text-sm font-black disabled:cursor-not-allowed disabled:opacity-60"
                disabled={!schoolYearId || backupState === 'loading'}
                onClick={() => void createAcademicBackup()}
                type="button"
              >
                Arsipkan
              </button>
            </div>
          </section>
        </div>
      </div>

      <div className="surface-card rounded-lg p-4 sm:p-6">
        <div>
          <h2 className="text-lg font-bold">
            Cloudflare R2 — Backup & Hapus berdasarkan Waktu
          </h2>
          <p className="mt-1 text-sm text-muted">
            Filter berdasarkan waktu modifikasi objek R2 (rentang tanggal UTC,
            termasuk seluruh hari awal dan akhir). Backup diunduh sebagai ZIP;
            penghapusan permanen dan hanya untuk rentang yang sudah dipreview.
          </p>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <label className="grid gap-1 text-sm font-semibold">
            Tanggal awal (UTC)
            <input
              className="min-h-11 rounded-xl border border-[var(--border)] bg-[var(--surface-solid)] px-3"
              type="date"
              value={r2From}
              max={r2To}
              onChange={(event) => {
                setR2From(event.target.value);
                setR2Preview(null);
              }}
            />
          </label>
          <label className="grid gap-1 text-sm font-semibold">
            Tanggal akhir (UTC)
            <input
              className="min-h-11 rounded-xl border border-[var(--border)] bg-[var(--surface-solid)] px-3"
              type="date"
              value={r2To}
              min={r2From}
              onChange={(event) => {
                setR2To(event.target.value);
                setR2Preview(null);
              }}
            />
          </label>
          <label className="grid gap-1 text-sm font-semibold md:col-span-2">
            Prefix / folder opsional
            <input
              className="min-h-11 rounded-xl border border-[var(--border)] bg-[var(--surface-solid)] px-3"
              placeholder="mis. uploads/teachers/"
              maxLength={200}
              value={r2Prefix}
              onChange={(event) => {
                setR2Prefix(event.target.value);
                setR2Preview(null);
              }}
            />
          </label>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            className="school-primary-button rounded-xl px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-60"
            disabled={r2Busy || !r2From || !r2To || r2From > r2To}
            onClick={() => void previewR2Range()}
            type="button"
          >
            {r2Busy ? 'Memproses...' : 'Preview Objek'}
          </button>
          <button
            className="secondary-button rounded-xl px-4 py-2 text-sm font-black disabled:cursor-not-allowed disabled:opacity-60"
            disabled={
              r2Busy ||
              !r2Preview ||
              r2Preview.truncated ||
              r2Preview.objectCount === 0 ||
              r2Preview.from !== r2From ||
              r2Preview.to !== r2To ||
              r2Preview.prefix !== (r2Prefix.trim() || null)
            }
            onClick={() => void backupR2Range()}
            type="button"
          >
            Download Backup ZIP
          </button>
          <Button
            disabled={
              r2Busy ||
              !r2Preview ||
              r2Preview.truncated ||
              r2Preview.objectCount === 0 ||
              r2Preview.from !== r2From ||
              r2Preview.to !== r2To ||
              r2Preview.prefix !== (r2Prefix.trim() || null)
            }
            onClick={() => void deleteR2Range()}
            size="sm"
            variant="danger"
          >
            Hapus Objek Rentang
          </Button>
        </div>
        {r2Preview ? (
          <div className="mt-4 space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-[var(--border)] p-3">
                <p className="text-xs text-muted">Objek cocok</p>
                <p className="text-xl font-bold">
                  {formatNumber(r2Preview.objectCount)}
                  {r2Preview.truncated ? '+' : ''}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border)] p-3">
                <p className="text-xs text-muted">Ukuran total</p>
                <p className="text-xl font-bold">
                  {formatBytes(r2Preview.totalSizeBytes)}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border)] p-3">
                <p className="text-xs text-muted">Prefix</p>
                <p className="break-all font-bold">
                  {r2Preview.prefix || 'Semua prefix'}
                </p>
              </div>
            </div>
            {r2Preview.truncated ? (
              <p className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100">
                Hasil melebihi batas {r2Preview.maxObjects} objek. Backup dan
                hapus nonaktif demi keamanan. Persempit tanggal atau gunakan
                prefix.
              </p>
            ) : null}
            {r2Preview.objects.length ? (
              <div className="overflow-x-auto rounded-xl border border-[var(--border)]">
                <table className="w-full min-w-[620px] text-left text-sm">
                  <thead className="bg-[var(--surface-soft)]">
                    <tr>
                      <th className="p-3">Key</th>
                      <th className="p-3">Waktu modifikasi (UTC)</th>
                      <th className="p-3 text-right">Ukuran</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r2Preview.objects.slice(0, 100).map((object) => (
                      <tr
                        className="border-t border-[var(--border)]"
                        key={object.key}
                      >
                        <td className="max-w-[420px] break-all p-3">
                          {object.key}
                        </td>
                        <td className="whitespace-nowrap p-3">
                          {formatSchoolDateTime(object.lastModified, {
                            dateStyle: 'short',
                            timeStyle: 'medium',
                            hour12: false,
                          })}
                        </td>
                        <td className="whitespace-nowrap p-3 text-right">
                          {formatBytes(object.size)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {r2Preview.objects.length > 100 ? (
                  <p className="border-t border-[var(--border)] p-3 text-xs text-muted">
                    Menampilkan 100 objek pertama dari{' '}
                    {r2Preview.objects.length} objek preview.
                  </p>
                ) : null}
              </div>
            ) : (
              <p className="rounded-xl border border-[var(--border)] p-4 text-sm text-muted">
                Tidak ada objek pada rentang waktu ini.
              </p>
            )}
            <p className="text-xs text-muted">
              Server mengecek ulang jumlah dan ukuran objek sebelum menghapus
              serta mencatat aktivitas ke audit trail. Backup ZIP mencakup
              manifest.json. Batas default backup: 128 MiB; jumlah objek
              maksimal per operasi: 1.000.
            </p>
          </div>
        ) : (
          <p className="mt-4 text-sm text-muted">
            Pilih tanggal lalu klik Preview Objek. Penghapusan tidak berjalan
            otomatis saat preview atau backup.
          </p>
        )}
      </div>

      <div className="rounded-[2rem] border border-blue-100 bg-white p-4 shadow-sm dark:border-[var(--border)] dark:bg-[var(--surface-solid)] dark:shadow-none sm:p-6">
        <h2 className="text-2xl font-bold">Queue Monitoring</h2>
        <p className="mt-1 text-sm text-muted">
          Pantau waiting, active, failed, delayed, dan completed jobs.
        </p>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {dashboard.queues.map((queue) => (
            <article
              className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 dark:border-[var(--border)] dark:bg-[var(--surface-soft)]"
              key={queue.name}
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-bold">{queue.label}</h3>
                  <p className="text-xs text-muted">{queue.name}</p>
                </div>
                <StatusPill status={queue.status} />
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 text-sm">
                <QueueCount label="waiting" value={queue.waiting} />
                <QueueCount label="active" value={queue.active} />
                <QueueCount label="failed" value={queue.failed} danger />
                <QueueCount label="delayed" value={queue.delayed} />
                <QueueCount label="completed" value={queue.completed} />
              </div>
            </article>
          ))}
        </div>
      </div>

      <div className="rounded-[2rem] border border-blue-100 bg-white p-4 shadow-sm dark:border-[var(--border)] dark:bg-[var(--surface-solid)] dark:shadow-none sm:p-6">
        <h2 className="text-2xl font-bold">Failed Jobs</h2>
        <p className="mt-1 text-sm text-muted">
          Retry, discard, atau inspeksi payload job yang gagal.
        </p>

        <div className="mt-5 space-y-3">
          {dashboard.failedJobs.map((job) => (
            <article
              className="rounded-3xl border border-red-100 bg-red-50/50 p-4 dark:border-red-400/20 dark:bg-red-500/10"
              key={`${job.queueName}-${job.id}`}
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-xs font-bold tracking-[0.08em] text-red-700 uppercase">
                    {job.queueLabel}
                  </p>
                  <h3 className="mt-1 font-bold">{job.name}</h3>
                  <p className="mt-1 text-sm text-red-700">
                    {job.failedReason ?? 'Tidak ada error message.'}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    Job ID {job.id} · attempts {job.attemptsMade}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button onClick={() => void handleRetry(job)} size="sm">
                    Retry
                  </Button>
                  <Button
                    onClick={() => void handleDiscard(job)}
                    size="sm"
                    variant="danger"
                  >
                    Discard
                  </Button>
                  <Button
                    onClick={() => setSelectedJob(job)}
                    size="sm"
                    variant="outline"
                  >
                    View Payload
                  </Button>
                </div>
              </div>
            </article>
          ))}

          {loadState === 'success' && dashboard.failedJobs.length === 0 ? (
            <EmptyState title="Tidak ada failed job." />
          ) : null}
        </div>
      </div>

      {selectedJob ? (
        <PayloadDialog job={selectedJob} onClose={() => setSelectedJob(null)} />
      ) : null}
    </section>
  );
}

function formatErrorTime(value: string) {
  return formatSchoolTime(value);
}
