'use client';

import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import type { CounselingCase, CounselingCaseDetail, CounselingReferral } from '../lib/api-modules/counseling-api';
import { Button } from './ui/button';
import { SurfaceCard } from './ui/card';
import { EmptyState } from './ui/empty-state';
import { useToast } from './ui/toast';

export function BkReferrals() {
  const toast = useToast();
  const [items, setItems] = useState<CounselingReferral[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  async function load() {
    try { setItems((await api.getCounselingReferrals()).data); }
    catch (error) { toast.error(error instanceof Error ? error.message : 'Rujukan BK gagal dimuat.'); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);
  async function accept(id: string) {
    setBusyId(id);
    try {
      await api.convertCounselingReferral(id);
      toast.success('Kasus konseling ditetapkan kepada Anda.');
      await load();
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Rujukan gagal diproses.'); }
    finally { setBusyId(''); }
  }
  if (loading) return <p className="text-sm text-muted">Memuat rujukan…</p>;
  if (!items.length) return <EmptyState title="Belum ada rujukan" description="Rujukan dari wali kelas atau guru akan muncul di sini." />;
  return <div className="space-y-3">{items.map((item) => (
    <SurfaceCard key={item.id}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="font-bold">{item.student.name}</h3>
          <p className="text-xs text-muted">{item.student.nis ?? 'NIS belum tersedia'} · {item.student.enrollments[0]?.class.name ?? 'Kelas tidak tercatat'}</p>
          <p className="mt-3 text-sm font-semibold">{item.reason}</p>
          <p className="mt-1 whitespace-pre-wrap text-sm text-muted">{item.summary}</p>
          <p className="mt-2 text-xs text-muted">Dirujuk oleh {item.createdBy.name} · {new Date(item.createdAt).toLocaleDateString('id-ID')}</p>
        </div>
        <Button disabled={busyId === item.id} onClick={() => void accept(item.id)}>{busyId === item.id ? 'Memproses…' : 'Tangani rujukan'}</Button>
      </div>
    </SurfaceCard>
  ))}</div>;
}

export function BkCases() {
  const toast = useToast();
  const [items, setItems] = useState<CounselingCase[]>([]);
  const [selected, setSelected] = useState<CounselingCaseDetail | null>(null);
  const [note, setNote] = useState('');
  const [sessionDate, setSessionDate] = useState(new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState(true);
  async function load() {
    try { setItems((await api.getMyCounselingCases()).data); }
    catch (error) { toast.error(error instanceof Error ? error.message : 'Kasus konseling gagal dimuat.'); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);
  async function open(id: string) {
    try { setSelected((await api.getCounselingCase(id)).data); }
    catch (error) { toast.error(error instanceof Error ? error.message : 'Detail kasus gagal dimuat.'); }
  }
  async function saveNote() {
    if (!selected || !note.trim()) return;
    try {
      await api.addCounselingSessionNote(selected.id, { sessionDate, content: note.trim() });
      setNote('');
      await open(selected.id);
      toast.success('Catatan konseling tersimpan.');
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Catatan gagal disimpan.'); }
  }
  async function changeStatus(status: 'ACTIVE' | 'FOLLOW_UP' | 'CLOSED') {
    if (!selected) return;
    let reopenReason: string | undefined;
    if (selected.status === 'CLOSED' && status === 'FOLLOW_UP') {
      const enteredReason = window.prompt('Tuliskan alasan membuka kembali kasus (minimal 5 karakter):');
      if (enteredReason === null) return;
      reopenReason = enteredReason.trim();
      if (reopenReason.length < 5) {
        toast.error('Alasan membuka kembali kasus minimal 5 karakter.');
        return;
      }
    }
    try {
      await api.updateCounselingCase(selected.id, status, reopenReason);
      await open(selected.id);
      await load();
      toast.success('Status kasus diperbarui.');
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Status gagal diperbarui.'); }
  }
  if (loading) return <p className="text-sm text-muted">Memuat kasus konseling…</p>;
  if (selected) return <div className="mt-5 space-y-3">
    <Button variant="outline" onClick={() => setSelected(null)}>Kembali ke daftar</Button>
    <SurfaceCard>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-lg font-black">{selected.student.name}</h2><p className="text-xs text-muted">{selected.student.nis ?? 'NIS belum tersedia'} · {selected.status}</p></div>
        {selected.status === 'CLOSED' ? (
          <Button variant="outline" onClick={() => void changeStatus('FOLLOW_UP')}>Buka kembali kasus</Button>
        ) : (
          <div className="flex flex-wrap gap-2">
            {selected.status !== 'FOLLOW_UP' ? <Button variant="outline" onClick={() => void changeStatus('FOLLOW_UP')}>Tindak lanjut</Button> : null}
            <Button variant="outline" onClick={() => void changeStatus('CLOSED')}>Tutup kasus</Button>
          </div>
        )}
      </div>
    </SurfaceCard>
    <SurfaceCard>
      <h3 className="font-bold">Catatan sesi konseling</h3>
      <p className="mt-1 text-xs text-muted">Catatan ini hanya dapat dibaca konselor yang menangani kasus.</p>
      <label className="mt-3 block text-sm font-semibold">Tanggal sesi</label>
      <input className="mt-1 w-full rounded-xl border border-[var(--border)] bg-transparent px-3 py-2 text-sm" type="date" value={sessionDate} onChange={(event) => setSessionDate(event.target.value)} />
      <label className="mt-3 block text-sm font-semibold">Catatan rahasia</label>
      <textarea className="mt-1 min-h-28 w-full rounded-xl border border-[var(--border)] bg-transparent px-3 py-2 text-sm" value={note} onChange={(event) => setNote(event.target.value)} placeholder="Tuliskan catatan sesi secara profesional…" />
      <div className="mt-2"><Button disabled={!note.trim() || selected.status === 'CLOSED'} onClick={() => void saveNote()}>Simpan catatan</Button></div>
    </SurfaceCard>
    <div className="space-y-2">{selected.sessionNotes.map((entry) => <SurfaceCard key={entry.id}><p className="text-xs font-bold text-muted">{new Date(entry.sessionDate).toLocaleDateString('id-ID')}</p><p className="mt-2 whitespace-pre-wrap text-sm">{entry.content}</p></SurfaceCard>)}</div>
  </div>;
  if (!items.length) return <div className="mt-5"><EmptyState title="Belum ada kasus konseling" description="Terima rujukan untuk mulai menangani kasus." /></div>;
  return <div className="mt-5 space-y-3">{items.map((item) => {
    const isClosed = item.status === 'CLOSED';
    const statusLabel = isClosed ? 'Ditutup' : item.status === 'FOLLOW_UP' ? 'Perlu tindak lanjut' : 'Dalam penanganan';
    const statusClass = isClosed
      ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
      : item.status === 'FOLLOW_UP'
        ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
        : 'border-blue-300 bg-blue-50 text-blue-800 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300';
    return <button key={item.id} className={`w-full rounded-2xl border p-4 text-left transition hover:shadow-sm ${isClosed ? 'border-emerald-200 bg-emerald-50/40 dark:border-emerald-900 dark:bg-emerald-950/15' : 'border-amber-200 bg-amber-50/30 dark:border-amber-900 dark:bg-amber-950/10'} hover:border-[var(--accent)]`} onClick={() => void open(item.id)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0"><p className="font-bold">{item.student.name}</p><p className="mt-1 text-xs text-muted">{item.student.nis ?? 'NIS belum tersedia'} | {item._count.sessionNotes} catatan sesi</p></div>
        <span className={`inline-flex shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-bold ${statusClass}`}>{statusLabel}</span>
      </div>
    </button>;
  })}</div>;
}
