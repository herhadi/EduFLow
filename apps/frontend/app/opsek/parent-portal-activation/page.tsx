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
