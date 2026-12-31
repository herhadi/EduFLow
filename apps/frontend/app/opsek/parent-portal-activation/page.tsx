'use client';

import { useState } from 'react';
import { Container } from '../../../components/ui/container';
import { PageHeader } from '../../../components/ui/page-header';
import { api } from '../../../lib/api';
import type { ParentPortalActivationCode } from '../../../lib/api-modules/parent-api';

export default function ParentPortalActivationPage() {
  const [rows, setRows] = useState<ParentPortalActivationCode[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [recoveryQuery, setRecoveryQuery] = useState('');
  const [recoveryResults, setRecoveryResults] = useState<Array<{ id: string; name: string; phone: string | null; email: string | null; telegramLinked: boolean }>>([]);
  const [recoveryLoading, setRecoveryLoading] = useState(false);
  const [recoveryCode, setRecoveryCode] = useState<ParentPortalActivationCode | null>(null);

  async function generateCodes() {
    const confirmed = window.confirm(
      'Buat kode aktivasi untuk seluruh wali aktif yang belum menghubungkan Telegram? Kode baru akan menggantikan kode lama yang sudah kedaluwarsa.',
    );
    if (!confirmed) return;
    setLoading(true);
    setError('');
    setMessage('');
    setRows([]);
    try {
      const response = await api.generateParentPortalActivationCodes();
      setRows(response.data);
      setMessage(response.message ?? `${response.data.length} kode aktivasi berhasil dibuat.`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Gagal membuat kode aktivasi Portal Wali.');
    } finally {
      setLoading(false);
    }
  }

  async function searchRecoveryGuardians() {
    if (recoveryQuery.trim().length < 2) {
      setError('Masukkan minimal 2 karakter untuk mencari wali.');
      return;
    }
    setRecoveryLoading(true);
    setError('');
    setRecoveryCode(null);
    try {
      const response = await api.searchParentPortalRecoveryGuardians(recoveryQuery.trim());
      setRecoveryResults(response.data);
      if (!response.data.length) setMessage('Tidak ditemukan wali yang cocok.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Pencarian wali gagal.');
    } finally {
      setRecoveryLoading(false);
    }
  }

  async function recoverGuardian(guardian: (typeof recoveryResults)[number]) {
    const verified = window.confirm(
      'Pastikan wali ' + guardian.name + ' hadir dan identitasnya sudah diverifikasi langsung oleh petugas sekolah.\n\nLanjutkan pemutusan Telegram lama dan penerbitan kode aktivasi baru?',
    );
    if (!verified) return;
    const note = window.prompt('Catat dasar verifikasi identitas (minimal 10 karakter), misalnya pemeriksaan identitas wali di sekolah:');
    if (!note?.trim() || note.trim().length < 10) {
      setError('Pemulihan dibatalkan. Catatan verifikasi minimal 10 karakter wajib diisi.');
      return;
    }
    setRecoveryLoading(true);
    setError('');
    setRecoveryCode(null);
    try {
      const response = await api.recoverParentPortalTelegram(guardian.id, note.trim());
      setRecoveryCode(response.data);
      setMessage(response.message ?? 'Pemulihan akses berhasil.');
      setRecoveryResults((current) => current.map((item) => item.id === guardian.id ? { ...item, telegramLinked: false } : item));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Pemulihan akses Telegram gagal.');
    } finally {
      setRecoveryLoading(false);
    }
  }

  async function copyCodes() {
    const content = [
      'DAFTAR KODE AKTIVASI PORTAL WALI',
      '',
      ...rows.map((row, index) => `${index + 1}. ${row.name} — ${row.code}`),
    ].join('\n');
    try {
      await navigator.clipboard.writeText(content);
      setMessage('Daftar kode berhasil disalin.');
    } catch {
      setError('Tidak dapat menyalin otomatis. Gunakan fitur cetak atau salin kode satu per satu.');
    }
  }

  return (
    <main>
      <Container>
        <PageHeader
          description="Buat kode aktivasi secara massal untuk wali siswa yang belum menghubungkan Telegram. Kode ditampilkan satu kali setelah dibuat."
          eyebrow="Administrasi · Portal Wali"
          title="Aktivasi Portal Wali"
        />

        <section className="mt-6 space-y-5">
          <div className="surface-card rounded-2xl p-4 sm:p-5">
            <h2 className="text-base font-black text-ink">Alur aktivasi</h2>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-6 text-muted">
              <li>Operator membuat seluruh kode aktivasi wali yang belum terhubung ke Telegram.</li>
              <li>Bagikan kode secara privat kepada wali yang bersangkutan; jangan mengirim daftar lengkap ke grup umum.</li>
              <li>Wali memasukkan kode pada Portal Wali, lalu membuka bot Telegram EduFlow dan menekan Start.</li>
              <li>Setelah Telegram terhubung, OTP untuk masuk Portal Wali akan dikirim melalui Telegram tersebut.</li>
            </ol>
            <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
              Demi keamanan, kode aktivasi hanya ditampilkan pada hasil pembuatan ini dan tidak dapat dilihat kembali. Simpan atau cetak hasil sebelum meninggalkan halaman.
            </p>
            <div className="mt-4">
              <button
                className="school-primary-button min-h-11 px-5 text-sm"
                disabled={loading}
                onClick={() => void generateCodes()}
                type="button"
              >
                {loading ? 'Membuat kode...' : 'Buat Kode Aktivasi Massal'}
              </button>
            </div>
          </div>

          {error ? <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-200">{error}</p> : null}
          {message ? <p aria-live="polite" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200">{message}</p> : null}

          <section className="surface-card rounded-2xl p-4 sm:p-5">
            <h2 className="text-base font-black text-ink">Pemulihan akses Telegram wali</h2>
            <p className="mt-2 text-sm leading-6 text-muted">Gunakan hanya jika wali kehilangan akses ke Telegram lama. Wali harus hadir di sekolah dan identitasnya diverifikasi langsung sebelum petugas memutuskan tautan lama.</p>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <input className="min-h-11 flex-1 rounded-xl border border-line bg-transparent px-3 text-sm text-ink" onChange={(event) => setRecoveryQuery(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') void searchRecoveryGuardians(); }} placeholder="Cari nama, nomor HP, atau email wali" value={recoveryQuery} />
              <button className="secondary-button min-h-11 px-4 text-sm" disabled={recoveryLoading} onClick={() => void searchRecoveryGuardians()} type="button">{recoveryLoading ? 'Memproses...' : 'Cari Wali'}</button>
            </div>
            {recoveryResults.length > 0 ? (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead><tr className="border-b border-line text-xs text-muted"><th className="px-3 py-2">Nama Wali</th><th className="px-3 py-2">Kontak terdaftar</th><th className="px-3 py-2">Status Telegram</th><th className="px-3 py-2">Tindakan</th></tr></thead>
                  <tbody>{recoveryResults.map((guardian) => (
                    <tr className="border-b border-line last:border-0" key={guardian.id}>
                      <td className="px-3 py-3 font-semibold text-ink">{guardian.name}</td>
                      <td className="px-3 py-3 text-muted">{guardian.phone ?? '—'}<br />{guardian.email ?? '—'}</td>
                      <td className="px-3 py-3">{guardian.telegramLinked ? 'Terhubung' : 'Belum terhubung'}</td>
                      <td className="px-3 py-3">{guardian.telegramLinked ? <button className="secondary-button min-h-9 px-3 text-xs" disabled={recoveryLoading} onClick={() => void recoverGuardian(guardian)} type="button">Pulihkan Akses</button> : <span className="text-xs text-muted">Tidak perlu pemulihan</span>}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            ) : null}
            {recoveryCode ? (
              <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-950/30">
                <p className="text-sm font-bold text-amber-950 dark:text-amber-100">Kode aktivasi baru untuk {recoveryCode.name}</p>
                <code className="mt-2 block text-xl font-black tracking-[0.18em] text-amber-950 dark:text-amber-100">{recoveryCode.code}</code>
                <p className="mt-2 text-xs leading-5 text-amber-900 dark:text-amber-200">Kode hanya ditampilkan sekarang. Berikan langsung kepada wali yang sudah diverifikasi; jangan kirim ke grup atau perantara.</p>
                <button className="secondary-button mt-3 min-h-9 px-3 text-xs" onClick={() => void navigator.clipboard.writeText(recoveryCode.code)} type="button">Salin Kode</button>
              </div>
            ) : null}
          </section>

          {rows.length > 0 ? (
            <section className="activation-print-area surface-card rounded-2xl p-4 sm:p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-black text-ink">Kode aktivasi yang baru dibuat</h2>
                  <p className="mt-1 text-sm text-muted">{rows.length.toLocaleString('id-ID')} wali · berlaku 90 hari · setiap kode hanya dapat digunakan sekali</p>
                </div>
                <div className="flex flex-wrap gap-2 activation-actions">
                  <button className="secondary-button min-h-10 px-4 text-sm" onClick={() => void copyCodes()} type="button">Salin Daftar</button>
                  <button className="school-primary-button min-h-10 px-4 text-sm" onClick={() => window.print()} type="button">Cetak Kode</button>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[460px] text-left text-sm">
                  <thead><tr className="border-b border-line text-xs text-muted"><th className="w-14 px-3 py-2">No.</th><th className="px-3 py-2">Nama Wali</th><th className="w-44 px-3 py-2">Kode Aktivasi</th></tr></thead>
                  <tbody>
                    {rows.map((row, index) => (
                      <tr className="border-b border-line last:border-0" key={row.guardianId}>
                        <td className="px-3 py-2 tabular-nums text-muted">{index + 1}</td>
                        <td className="px-3 py-2 font-semibold text-ink">{row.name}</td>
                        <td className="px-3 py-2"><code className="rounded-lg bg-slate-100 px-2 py-1 font-bold tracking-wider text-ink dark:bg-slate-800">{row.code}</code></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-4 border-t border-line pt-3 text-xs leading-5 text-muted activation-actions">
                Perlakukan kode seperti kredensial sementara. Bagikan hanya kepada wali yang namanya tercantum dan hindari menyimpan daftar di perangkat bersama.
              </p>
            </section>
          ) : null}
        </section>
      </Container>
      <style jsx global>{`
        @media print {
          body * { visibility: hidden !important; }
          .activation-print-area, .activation-print-area * { visibility: visible !important; }
          .activation-print-area { position: absolute !important; inset: 0 auto auto 0 !important; width: 100% !important; border: 0 !important; box-shadow: none !important; }
          .activation-actions { display: none !important; }
          @page { size: A4 portrait; margin: 14mm; }
        }
      `}</style>
    </main>
  );
}
