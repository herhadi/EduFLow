'use client';

import { useEffect, useState } from 'react';
import { api, type HomeroomOverview } from '../lib/api';
import { Button } from './ui/button';
import { SurfaceCard } from './ui/card';
import { EmptyState } from './ui/empty-state';
import { LoadingState } from './ui/loading';
import { useToast } from './ui/toast';

const reasonOptions = [
  { value: 'KEHADIRAN', label: 'Kehadiran' },
  { value: 'AKADEMIK', label: 'Akademik' },
  { value: 'PERILAKU', label: 'Perilaku' },
  { value: 'SOSIAL_EMOSIONAL', label: 'Sosial dan emosional' },
  { value: 'LAINNYA', label: 'Lainnya' },
];

export function HomeroomCounselingReferral() {
  const toast = useToast();
  const [overview, setOverview] = useState<HomeroomOverview | null>(null);
  const [studentId, setStudentId] = useState('');
  const [reason, setReason] = useState(reasonOptions[0].value);
  const [summary, setSummary] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    api.getMyHomeroom()
      .then((response) => { if (active) setOverview(response.data); })
      .catch((error) => {
        if (active) toast.error(error instanceof Error ? error.message : 'Data kelas binaan gagal dimuat.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function submit() {
    if (!studentId || !summary.trim()) {
      toast.error('Pilih siswa dan isi ringkasan kondisi yang perlu ditindaklanjuti.');
      return;
    }
    setSaving(true);
    try {
      await api.createCounselingReferral({ studentId, reason, summary: summary.trim() });
      toast.success('Rujukan berhasil dikirim kepada layanan BK.');
      setStudentId('');
      setReason(reasonOptions[0].value);
      setSummary('');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Rujukan BK gagal dikirim.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingState className="mt-5" label="Memuat siswa kelas binaan..." />;
  if (!overview?.class) return <EmptyState title="Kelas binaan belum tersedia" description="Rujukan BK hanya dapat dibuat setelah Anda ditetapkan sebagai wali kelas pada tahun ajaran aktif." />;
  if (!overview.students.length) return <EmptyState title="Belum ada siswa aktif" description="Belum ada siswa aktif di kelas binaan Anda yang dapat dirujuk." />;

  return <div className="mt-5 space-y-4">
    <SurfaceCard>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-brand-600">Kelas Binaan</p>
          <h2 className="mt-1 text-lg font-black">{overview.class.name}</h2>
        </div>
        <span className="text-xs text-muted">{overview.students.length} siswa aktif</span>
      </div>
    </SurfaceCard>
    <SurfaceCard>
      <h2 className="text-base font-black">Buat Rujukan BK</h2>
      <p className="mt-1 text-sm text-muted">Sampaikan fakta awal yang relevan agar guru BK dapat melakukan penelaahan dan tindak lanjut.</p>
      <div className="mt-4 space-y-4">
        <div>
          <label htmlFor="counseling-student" className="mb-1.5 block text-sm font-bold">Siswa</label>
          <select id="counseling-student" value={studentId} onChange={(event) => setStudentId(event.target.value)} className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-sm">
            <option value="">Pilih siswa</option>
            {overview.students.map((student) => <option key={student.id} value={student.id}>{student.name}{student.nis ? ` · ${student.nis}` : ''}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="counseling-reason" className="mb-1.5 block text-sm font-bold">Kategori rujukan</label>
          <select id="counseling-reason" value={reason} onChange={(event) => setReason(event.target.value)} className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-sm">
            {reasonOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="counseling-summary" className="mb-1.5 block text-sm font-bold">Ringkasan kondisi</label>
          <textarea id="counseling-summary" value={summary} onChange={(event) => setSummary(event.target.value)} maxLength={1000} rows={5} placeholder="Tuliskan kejadian atau kondisi yang teramati, waktu kejadian, serta tindak lanjut awal yang sudah dilakukan (jika ada)." className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-sm" />
          <p className="mt-1 text-right text-xs text-muted">{summary.length}/1000 karakter</p>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900 dark:border-amber-400/20 dark:bg-amber-500/10 dark:text-amber-100">
          Tuliskan fakta seperlunya. Hindari diagnosis, asumsi, atau detail pribadi yang tidak diperlukan. Catatan sesi konseling hanya dibuat dan dikelola oleh konselor BK.
        </div>
        <div className="flex justify-end">
          <Button disabled={saving || !studentId || !summary.trim()} onClick={() => void submit()}>{saving ? 'Mengirim…' : 'Kirim Rujukan'}</Button>
        </div>
      </div>
    </SurfaceCard>
  </div>;
}
