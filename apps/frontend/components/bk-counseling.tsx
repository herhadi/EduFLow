'use client';

import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import type { CounselingCase, CounselingCaseDetail, CounselingCaseHistoryItem, CounselingReferral } from '../lib/api-modules/counseling-api';
import { Button } from './ui/button';
import { Dialog } from './ui/dialog';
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
  const [history, setHistory] = useState<CounselingCaseHistoryItem[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [caseFilter, setCaseFilter] = useState<'ALL' | 'ACTIVE' | 'FOLLOW_UP' | 'CLOSED'>('ALL');
  const [caseSearch, setCaseSearch] = useState('');
  const [note, setNote] = useState('');
  const [sessionDate, setSessionDate] = useState(new Date().toISOString().slice(0, 10));
  const [showReopenDialog, setShowReopenDialog] = useState(false);
  const [reopenReason, setReopenReason] = useState('');
  const [reopening, setReopening] = useState(false);
  const caseListRef = useRef<HTMLDivElement>(null);
  const [listScroll, setListScroll] = useState({ canScroll: false, atTop: true, atBottom: true, progress: 0 });
  const [loading, setLoading] = useState(true);
  async function load() {
    try { setItems((await api.getMyCounselingCases()).data); }
    catch (error) { toast.error(error instanceof Error ? error.message : 'Kasus konseling gagal dimuat.'); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);
  async function open(id: string) {
    try {
      const [detail, timeline] = await Promise.all([api.getCounselingCase(id), api.getCounselingCaseHistory(id)]);
      setSelected(detail.data);
      setHistory(timeline.data);
      setShowHistory(false);
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Detail kasus gagal dimuat.'); }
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
  async function changeStatus(status: 'ACTIVE' | 'FOLLOW_UP' | 'CLOSED', reason?: string) {
    if (!selected) return;
    try {
      await api.updateCounselingCase(selected.id, status, reason);
      if (status === 'FOLLOW_UP' && selected.status === 'CLOSED') {
        setShowReopenDialog(false);
        setReopenReason('');
      }
      await open(selected.id);
      await load();
      toast.success('Status kasus diperbarui.');
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Status gagal diperbarui.'); }
  }

  async function confirmReopen() {
    const reason = reopenReason.trim();
    if (reason.length < 5) {
      toast.error('Alasan membuka kembali kasus minimal 5 karakter.');
      return;
    }
    setReopening(true);
    try {
      await changeStatus('FOLLOW_UP', reason);
    } finally {
      setReopening(false);
    }
  }
  const detailPanel = selected ? <div className="space-y-3">
    <SurfaceCard>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">Penanganan kasus <span className="mx-1">/</span> <span className="text-ink">Detail siswa</span></p>
          <h2 className="mt-1 truncate text-lg font-black">{selected.student.name}</h2>
          <p className="text-xs text-muted">
            {selected.student.nis ?? 'NIS belum tersedia'} · {selected.student.enrollments[0]?.class.name ?? 'Kelas belum tercatat'}
            {selected.student.enrollments[0]?.class.grade ? ' · Tingkat ' + selected.student.enrollments[0].class.grade : ''}
            {' · '}{selected.status}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button className="lg:hidden" size="sm" variant="outline" onClick={() => { setSelected(null); setShowHistory(false); }}>← Daftar kasus</Button>
        {selected.status === 'CLOSED' ? (
          <Button variant="outline" onClick={() => setShowReopenDialog(true)}>Buka kembali kasus</Button>
        ) : (
          <div className="flex flex-wrap gap-2">
            {selected.status !== 'FOLLOW_UP' ? <Button variant="outline" onClick={() => void changeStatus('FOLLOW_UP')}>Tindak lanjut</Button> : null}
            <Button variant="outline" onClick={() => void changeStatus('CLOSED')}>Tutup kasus</Button>
          </div>
        )}
        </div>
      </div>
    </SurfaceCard>
    <Dialog
      className="max-w-xl"
      description="Kasus yang telah ditutup akan diaktifkan kembali dengan status Perlu Tindak Lanjut."
      onClose={() => { if (!reopening) { setShowReopenDialog(false); setReopenReason(''); } }}
      open={showReopenDialog}
      title="Buka Kembali Kasus"
    >
      <div className="space-y-4">
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950/30">
          <p className="text-sm font-bold text-amber-900 dark:text-amber-200">Perhatian</p>
          <p className="mt-1 text-sm text-amber-800 dark:text-amber-300">Kasus ini sebelumnya sudah ditutup. Pastikan ada alasan yang jelas sebelum melanjutkan penanganan kembali.</p>
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-[var(--border)] p-3">
          <div className="grid size-10 shrink-0 place-items-center rounded-full bg-blue-100 text-sm font-black text-blue-700 dark:bg-blue-950 dark:text-blue-300">BK</div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold">{selected.student.name}</p>
            <p className="text-xs text-muted">Status saat ini: Ditutup · Status setelah dibuka: Perlu Tindak Lanjut</p>
          </div>
        </div>
        <label className="block text-sm font-bold" htmlFor="bk-reopen-reason">Alasan membuka kembali <span className="text-red-600">*</span></label>
        <textarea
          autoFocus
          className="min-h-32 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-solid)] px-3 py-2.5 text-sm text-ink outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
          id="bk-reopen-reason"
          maxLength={1000}
          onChange={(event) => setReopenReason(event.target.value)}
          placeholder="Jelaskan kondisi atau perkembangan yang membuat kasus perlu ditangani kembali..."
          value={reopenReason}
        />
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
          <span>Minimal 5 karakter. Alasan akan tersimpan dalam riwayat aktivitas.</span>
          <span>{reopenReason.length}/1000</span>
        </div>
        <div className="flex flex-col-reverse gap-2 border-t border-[var(--border)] pt-3 sm:flex-row sm:justify-end">
          <Button variant="outline" disabled={reopening} onClick={() => { setShowReopenDialog(false); setReopenReason(''); }}>Batal</Button>
          <Button variant="success" disabled={reopening || reopenReason.trim().length < 5} onClick={() => void confirmReopen()}>
            {reopening ? 'Membuka kembali...' : 'Konfirmasi Buka Kembali'}
          </Button>
        </div>
      </div>
    </Dialog>
    <SurfaceCard>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><h3 className="font-bold">Riwayat Kasus</h3><p className="mt-1 text-xs text-muted">Jejak perubahan status kasus ini.</p></div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-[var(--surface-muted)] px-2.5 py-1 text-xs font-semibold text-muted">{history.length} aktivitas</span>
          <Button size="sm" variant="outline" onClick={() => setShowHistory((value) => !value)}>
            {showHistory ? 'Tutup riwayat' : 'Buka riwayat'}
          </Button>
        </div>
      </div>
      {showHistory ? (history.length ? <ol className="mt-4 space-y-4">{history.map((entry, index) => (
        <li key={entry.id} className="relative flex gap-3">
          <div className="flex w-5 shrink-0 flex-col items-center">
            <span className={'mt-1 size-2.5 rounded-full ' + (entry.toStatus === 'CLOSED' ? 'bg-emerald-500' : entry.toStatus === 'FOLLOW_UP' ? 'bg-amber-500' : 'bg-blue-500')} />
            {index < history.length - 1 ? <span className="mt-1 w-px flex-1 bg-[var(--border)]" /> : null}
          </div>
          <div className="min-w-0 flex-1 pb-1">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <p className="text-sm font-semibold">{entry.action === 'counseling.case.opened' ? 'Kasus mulai ditangani' : entry.fromStatusLabel && entry.toStatusLabel ? 'Status: ' + entry.fromStatusLabel + ' → ' + entry.toStatusLabel : 'Aktivitas kasus'}</p>
              <time className="text-xs text-muted">{new Date(entry.createdAt).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}</time>
            </div>
            <p className="mt-1 text-xs text-muted">Oleh {entry.actor}</p>
            {entry.reason ? <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/20 dark:text-amber-200"><span className="font-semibold">Alasan:</span> {entry.reason}</div> : null}
          </div>
        </li>
      ))}</ol> : <p className="mt-4 rounded-lg bg-[var(--surface-muted)] px-3 py-3 text-sm text-muted">Belum ada riwayat perubahan untuk kasus ini.</p>) : null}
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
  </div> : null;  const counts = {
    ALL: items.length,
    ACTIVE: items.filter((item) => item.status === 'ACTIVE').length,
    FOLLOW_UP: items.filter((item) => item.status === 'FOLLOW_UP').length,
    CLOSED: items.filter((item) => item.status === 'CLOSED').length,
  };
  const filteredItems = items.filter((item) => {
    const matchesStatus = caseFilter === 'ALL' || item.status === caseFilter;
    const query = caseSearch.trim().toLocaleLowerCase('id-ID');
    const matchesSearch = !query || item.student.name.toLocaleLowerCase('id-ID').includes(query) || (item.student.nis ?? '').toLocaleLowerCase('id-ID').includes(query);
    return matchesStatus && matchesSearch;
  });
  useEffect(() => {
    const element = caseListRef.current;
    if (!element) return;

    const updateScrollState = () => {
      const maxScroll = Math.max(0, element.scrollHeight - element.clientHeight);
      const scrollTop = element.scrollTop;
      setListScroll({
        canScroll: maxScroll > 2,
        atTop: scrollTop <= 2,
        atBottom: scrollTop >= maxScroll - 2,
        progress: maxScroll > 2 ? Math.min(100, (scrollTop / maxScroll) * 100) : 100,
      });
    };

    updateScrollState();
    element.addEventListener('scroll', updateScrollState, { passive: true });
    const observer = new ResizeObserver(updateScrollState);
    observer.observe(element);
    return () => {
      element.removeEventListener('scroll', updateScrollState);
      observer.disconnect();
    };
  }, [filteredItems.length, caseFilter, caseSearch, loading]);

  if (loading) return <p className="text-sm text-muted">Memuat kasus konseling…</p>;

  const filters: Array<{ id: typeof caseFilter; label: string }> = [
    { id: 'ALL', label: 'Semua' }, { id: 'FOLLOW_UP', label: 'Perlu tindak lanjut' },
    { id: 'ACTIVE', label: 'Dalam penanganan' }, { id: 'CLOSED', label: 'Ditutup' },
  ];
  const summaryCards: Array<{ id: typeof caseFilter; label: string; count: number; className: string; activeClass: string }> = [
    { id: 'ALL', label: 'Semua kasus', count: counts.ALL, className: 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)]', activeClass: 'border-[var(--primary)] bg-[var(--primary-soft)] ring-2 ring-[var(--primary)]/25' },
    { id: 'FOLLOW_UP', label: 'Perlu tindak lanjut', count: counts.FOLLOW_UP, className: 'border-amber-200 bg-amber-50/70 text-amber-900 dark:border-amber-900 dark:bg-amber-950/20 dark:text-amber-200', activeClass: 'border-amber-500 ring-2 ring-amber-400/30' },
    { id: 'ACTIVE', label: 'Dalam penanganan', count: counts.ACTIVE, className: 'border-blue-200 bg-blue-50/70 text-blue-900 dark:border-blue-900 dark:bg-blue-950/20 dark:text-blue-200', activeClass: 'border-blue-500 ring-2 ring-blue-400/30' },
    { id: 'CLOSED', label: 'Ditutup', count: counts.CLOSED, className: 'border-emerald-200 bg-emerald-50/70 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/20 dark:text-emerald-200', activeClass: 'border-emerald-500 ring-2 ring-emerald-400/30' },
  ];
  const listPanel = <div className="flex flex-col gap-4 lg:h-full lg:min-h-0">
    <div className="grid shrink-0 grid-cols-2 gap-2">
      {summaryCards.map((card) => <button key={card.id} type="button" aria-pressed={caseFilter === card.id} onClick={() => setCaseFilter(card.id)}
        className={'rounded-xl border p-3 text-left transition hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] ' + card.className + (caseFilter === card.id ? ' ' + card.activeClass : '')}>
        <p className="text-xs font-semibold">{card.label}</p><p className="mt-1 text-2xl font-black tabular-nums">{card.count}</p>
      </button>)}
    </div>
    <SurfaceCard>
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div><h2 className="font-bold">Daftar kasus</h2><p className="mt-0.5 text-xs text-muted">Pilih kartu ringkasan untuk menyaring kasus, lalu buka salah satu siswa untuk melihat detail.</p></div>
          <span className="rounded-full border border-[var(--accent)]/25 bg-[var(--accent)]/10 px-2.5 py-1 text-xs font-bold tabular-nums text-[var(--accent)]">{filteredItems.length} dari {items.length}</span>
        </div>
        <label className="relative block">
          <span className="sr-only">Cari nama atau NIS siswa</span><span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">⌕</span>
          <input value={caseSearch} onChange={(event) => setCaseSearch(event.target.value)} placeholder="Cari nama atau NIS siswa…" className="min-h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-solid)] py-2 pl-9 pr-3 text-sm outline-none transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/15" />
        </label>
      </div>
    </SurfaceCard>
    {filteredItems.length ? <div className="relative min-h-0 lg:flex-1">
      <div ref={caseListRef} className="h-full space-y-2 overflow-y-auto overscroll-contain pr-1 lg:min-h-0">
      {filteredItems.map((item) => {
        const isClosed = item.status === 'CLOSED';
        const isFollowUp = item.status === 'FOLLOW_UP';
        const statusLabel = isClosed ? 'Ditutup' : isFollowUp ? 'Perlu tindak lanjut' : 'Dalam penanganan';
        const statusClass = isClosed ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300' : isFollowUp ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300' : 'border-blue-300 bg-blue-50 text-blue-800 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300';
        const avatarClass = isClosed ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' : isFollowUp ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300' : 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300';
        return <button key={item.id} type="button" className={"group w-full rounded-xl border px-2.5 py-2 text-left transition hover:border-[var(--accent)] hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] " + (selected?.id === item.id ? "border-[var(--accent)] bg-[var(--surface-muted)] ring-1 ring-[var(--accent)]/30" : "border-[var(--border)] bg-[var(--surface)]")} onClick={() => void open(item.id)}>
          <div className="flex items-center gap-2.5">
            <div className={'grid size-8 shrink-0 place-items-center rounded-full text-xs font-black ' + avatarClass}>{item.student.name.trim().charAt(0).toUpperCase()}</div>
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{item.student.name}</p><p className="truncate text-[11px] text-muted">{item.student.nis ?? 'NIS belum tersedia'} · {item.student.enrollments[0]?.class.name ?? 'Kelas belum tercatat'}{item.student.enrollments[0]?.class.grade ? ' · Tingkat ' + item.student.enrollments[0].class.grade : ''} · {item._count.sessionNotes} catatan</p></div>
            <span className={'inline-flex shrink-0 rounded-full border px-2 py-1 text-[10px] font-bold ' + statusClass}>{statusLabel}</span>
          </div>
        </button>;
      })}
      </div>
      {listScroll.canScroll && !listScroll.atTop ? <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-5 bg-gradient-to-b from-[var(--surface)] to-transparent" /> : null}
      {listScroll.canScroll && !listScroll.atBottom ? <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 flex h-10 items-end justify-center bg-gradient-to-t from-[var(--surface)] via-[var(--surface)]/85 to-transparent pb-1.5">
        <span className="grid size-5 place-items-center rounded-full border border-[var(--border)] bg-[var(--surface-solid)] text-[var(--text-soft)] shadow-sm"><span className="text-xs leading-none">↓</span></span>
      </div> : null}
      {listScroll.canScroll ? <div aria-hidden="true" className="pointer-events-none absolute bottom-0 left-2 right-2 h-0.5 overflow-hidden rounded-full bg-[var(--surface-muted)]">
        <div className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-150" style={{ width: listScroll.progress + '%' }} />
      </div> : null}
    </div> : <SurfaceCard><EmptyState title={items.length ? 'Kasus tidak ditemukan' : 'Belum ada kasus konseling'} description={items.length ? 'Coba ubah kata kunci pencarian.' : 'Terima rujukan untuk mulai menangani kasus.'} /></SurfaceCard>}
  </div>;
  return <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(280px,360px)_minmax(0,1fr)] lg:items-start">
    <aside className={(selected ? 'hidden lg:block ' : 'block ') + 'lg:h-[calc(100dvh-14rem)] lg:min-h-[420px] lg:min-h-0'}>{listPanel}</aside>
    <section className={(selected ? 'block min-w-0 ' : 'hidden min-w-0 lg:flex lg:min-h-[420px] lg:items-center lg:justify-center ') + 'lg:h-[calc(100dvh-14rem)] lg:min-h-[420px] lg:overflow-y-auto lg:overscroll-contain lg:pr-1'}>
      {detailPanel ?? <div className="max-w-sm px-6 text-center"><div className="mx-auto grid size-12 place-items-center rounded-2xl bg-[var(--surface-muted)] text-xl">☷</div><h2 className="mt-3 font-bold">Pilih kasus untuk melihat detail</h2><p className="mt-1 text-sm text-muted">Informasi siswa, riwayat penanganan, dan catatan sesi akan tampil di area ini.</p></div>}
    </section>
  </div>;

}
