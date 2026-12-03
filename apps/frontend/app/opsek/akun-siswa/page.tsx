'use client';

import { useCallback, useEffect, useState } from 'react';
import { Container } from '../../../components/ui/container';
import { PageHeader } from '../../../components/ui/page-header';
import { api } from '../../../lib/api';
import type { StudentAccountProvisionPreview, StudentAccountProvisionResult } from '../../../lib/api-modules/quiz-api';

type LoadState = 'idle' | 'loading' | 'creating' | 'success' | 'error';

const issueLabels: Record<string, string> = {
  already_linked: 'Sudah memiliki akun tertaut',
  missing_nis: 'NIS belum diisi',
  invalid_nis: 'Format NIS tidak dapat digunakan sebagai username',
  username_conflict: 'NIS sudah dipakai akun lain',
  duplicate_nis: 'NIS duplikat pada data siswa',
};

export default function StudentAccountsPage() {
  const [preview, setPreview] = useState<StudentAccountProvisionPreview | null>(null);
  const [result, setResult] = useState<StudentAccountProvisionResult | null>(null);
  const [state, setState] = useState<LoadState>('idle');
  const [message, setMessage] = useState('');

  const loadPreview = useCallback(async () => {
    setState('loading');
    setMessage('');
    try {
      const response = await api.previewStudentAccountProvisioning();
      setPreview(response.data);
      setState('success');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Gagal memuat pratinjau akun siswa.');
      setState('error');
    }
  }, []);

  useEffect(() => { void loadPreview(); }, [loadPreview]);

  async function createAccounts() {
    if (!preview?.counts.eligible) return;
    const confirmed = window.confirm(
      `Buat akun login untuk ${preview.counts.eligible} siswa aktif yang memenuhi syarat? Akun yang sudah ada tidak akan diubah.`,
    );
    if (!confirmed) return;
    setState('creating');
    setMessage('');
    setResult(null);
    try {
      const response = await api.provisionStudentAccounts();
      setResult(response.data);
      setMessage(response.message ?? 'Proses pembuatan akun selesai.');
      const refreshed = await api.previewStudentAccountProvisioning();
      setPreview(refreshed.data);
      setState('success');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Gagal membuat akun login siswa.');
      setState('error');
    }
  }

  const counts = preview?.counts;
  const summary = [
    { label: 'Siswa aktif', value: counts?.activeStudents ?? 0 },
    { label: 'Siap dibuatkan akun', value: counts?.eligible ?? 0 },
    { label: 'Sudah tertaut', value: counts?.alreadyLinked ?? 0 },
    { label: 'Belum memiliki NIS', value: counts?.missingNis ?? 0 },
    { label: 'NIS tidak valid', value: counts?.invalidNis ?? 0 },
    { label: 'Konflik username', value: counts?.usernameConflicts ?? 0 },
    { label: 'NIS duplikat', value: counts?.duplicateNis ?? 0 },
  ];

  return (
    <main>
      <Container>
        <PageHeader
          description="Siapkan akses Kuis Saya untuk peserta didik. Proses hanya membuat akun bagi siswa aktif yang memiliki NIS dan belum tertaut ke akun."
          eyebrow="Master Data · Akses Siswa"
          title="Akun Login Siswa"
        />

        <section className="mt-6 space-y-5">
          <div className="surface-card rounded-2xl p-4 sm:p-5">
            <h2 className="text-base font-black text-ink">Aturan pembuatan akun</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-muted">
              <li>Username menggunakan NIS siswa.</li>
              <li>Password awal mengikuti konfigurasi password default EduFlow dan wajib diganti saat login pertama.</li>
              <li>Role yang diberikan hanya <code>siswa</code>, lalu akun langsung ditautkan ke data siswa.</li>
              <li>Akun yang sudah ada tidak diubah. NIS kosong, format tidak valid, dan konflik username akan dilewati serta dilaporkan.</li>
              <li>Hanya siswa aktif berstatus akademik aktif yang diproses; alumni dan siswa nonaktif tidak disertakan.</li>
            </ul>
          </div>

          <div className="surface-card rounded-2xl p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-black text-ink">Pratinjau data siswa</h2>
                <p className="mt-1 text-sm text-muted">Periksa jumlah siswa dan potensi konflik sebelum membuat akun.</p>
              </div>
              <button className="secondary-button min-h-10 px-4 text-sm" disabled={state === 'loading' || state === 'creating'} onClick={() => void loadPreview()} type="button">
                Perbarui Pratinjau
              </button>
            </div>

            {state === 'loading' && !preview ? <p className="mt-5 text-sm text-muted">Memuat data siswa...</p> : null}
            {preview ? (
              <>
                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-7">
                  {summary.map(item => (
                    <div className="rounded-xl border border-line bg-slate-50 p-3 dark:bg-slate-800" key={item.label}>
                      <p className="text-xs font-semibold text-muted">{item.label}</p>
                      <p className="mt-1 text-2xl font-black tabular-nums text-ink">{item.value.toLocaleString('id-ID')}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-5 flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs leading-5 text-muted">Tindakan ini hanya dijalankan setelah tombol konfirmasi ditekan. Tidak ada akun yang dibuat saat pratinjau dibuka.</p>
                  <button className="school-primary-button min-h-11 px-5 text-sm" disabled={!counts?.eligible || state === 'creating' || state === 'loading'} onClick={() => void createAccounts()} type="button">
                    {state === 'creating' ? 'Membuat akun...' : `Buat ${(counts?.eligible ?? 0).toLocaleString('id-ID')} Akun Siswa`}
                  </button>
                </div>
              </>
            ) : null}
            {message ? <p aria-live="polite" className={`mt-4 rounded-xl p-3 text-sm ${state === 'error' ? 'bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-200' : 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200'}`}>{message}</p> : null}
          </div>

          {(result ? result.issues.length > 0 : Boolean(preview?.issues.length)) ? (
            <div className="surface-card rounded-2xl p-4 sm:p-5">
              <h2 className="text-base font-black text-ink">{result ? 'Siswa yang dilewati saat proses' : 'Data yang perlu diperiksa'}</h2>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[520px] text-left text-sm">
                  <thead><tr className="border-b border-line text-xs text-muted"><th className="px-3 py-2">Nama siswa</th><th className="px-3 py-2">NIS</th><th className="px-3 py-2">Keterangan</th></tr></thead>
                  <tbody>
                    {(result?.issues ?? preview?.issues ?? []).map(item => (
                      <tr className="border-b border-line last:border-0" key={item.studentId}>
                        <td className="px-3 py-2 font-semibold text-ink">{item.name}</td>
                        <td className="px-3 py-2 text-muted">{item.nis || '—'}</td>
                        <td className="px-3 py-2 text-muted">{issueLabels[item.reason] ?? item.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {(result?.issuesTruncated || preview?.issuesTruncated) ? <p className="mt-3 text-xs text-muted">Daftar dibatasi 30 siswa pertama. Ringkasan jumlah tetap mencakup seluruh data.</p> : null}
            </div>
          ) : null}
        </section>
      </Container>
    </main>
  );
}
