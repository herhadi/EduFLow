'use client';
import { useEffect, useState } from 'react';
import { api, type SupervisionRecord, type SupervisionTeacher } from '../lib/api';
import { formatReadableDate } from '../lib/format';
import { Button } from './ui/button';
import { SurfaceCard } from './ui/card';
import { fieldClass } from './ui/form';

export function PrincipalSupervisionPanel() {
  const [records, setRecords] = useState<SupervisionRecord[]>([]);
  const [teachers, setTeachers] = useState<SupervisionTeacher[]>([]);
  const [teacherId, setTeacherId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [focus, setFocus] = useState('');
  const [findings, setFindings] = useState('');
  const [recommendation, setRecommendation] = useState('');
  const [owner, setOwner] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [statuses, setStatuses] = useState<Record<string, SupervisionRecord['status']>>({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function reload() {
    setBusy(true);
    try {
      const [teacherResponse, recordResponse] = await Promise.all([api.getSupervisionTeachers(), api.getSupervisionRecords()]);
      setTeachers(teacherResponse.data); setRecords(recordResponse.data); setMessage('');
    }
    catch { setMessage('Catatan supervisi belum dapat dimuat.'); }
    finally { setBusy(false); }
  }
  useEffect(() => { void reload(); }, []);

  async function create() {
    if (!teacherId || !date || !focus.trim() || !findings.trim() || !recommendation.trim()) {
      setMessage('Lengkapi guru, tanggal, fokus, temuan, dan rekomendasi.'); return;
    }
    setBusy(true);
    try {
      await api.createSupervisionRecord({ teacherId, observationDate: date, focus, findings, recommendation,
        ...(owner.trim() ? { followUpOwner: owner.trim() } : {}), ...(dueDate ? { dueDate } : {}) });
      setFocus(''); setFindings(''); setRecommendation(''); setOwner(''); setDueDate('');
      setMessage('Catatan supervisi tersimpan.');
      setRecords((await api.getSupervisionRecords()).data);
    } catch { setMessage('Gagal menyimpan catatan. Periksa data dan hak akses.'); }
    finally { setBusy(false); }
  }
  async function update(record: SupervisionRecord) {
    setBusy(true);
    try {
      const result = await api.updateSupervisionRecord(record.id, {
        status: statuses[record.id] ?? record.status,
        followUpNote: notes[record.id] ?? record.followUpNote ?? '',
      });
      setRecords((items) => items.map((item) => item.id === record.id ? result.data : item));
      setMessage('Tindak lanjut diperbarui.');
    } catch { setMessage('Gagal memperbarui tindak lanjut.'); }
    finally { setBusy(false); }
  }
  const statusText = (status: SupervisionRecord['status']) => ({
    OPEN: 'Belum ditindaklanjuti', IN_PROGRESS: 'Dalam proses', COMPLETED: 'Selesai',
  }[status]);

  return <SurfaceCard>
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p className="text-xs font-black uppercase tracking-wider text-brand-600">Pusat Supervisi</p>
        <h3 className="mt-1 text-xl font-black">Catatan observasi dan tindak lanjut</h3>
        <p className="mt-1 max-w-3xl text-sm leading-6 text-muted">Catat temuan, rekomendasi pembinaan, penanggung jawab, target, dan perkembangan tindak lanjut. Fitur ini melengkapi monitoring KBM, bukan menggantikan instrumen supervisi resmi sekolah.</p>
      </div>
      <Button onClick={() => void reload()} variant="outline">Muat ulang</Button>
    </div>
    <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900">
      <h4 className="font-black">Tambah catatan supervisi</h4>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <label className="grid gap-1 text-sm font-bold">Guru
          <select className={fieldClass} value={teacherId} onChange={(e) => setTeacherId(e.target.value)}>
            <option value="">Pilih guru</option>{teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-bold">Tanggal observasi
          <input className={fieldClass} type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label className="grid gap-1 text-sm font-bold md:col-span-2">Fokus supervisi
          <input className={fieldClass} value={focus} onChange={(e) => setFocus(e.target.value)} placeholder="Contoh: pengelolaan kelas dan keterlibatan siswa" />
        </label>
        <label className="grid gap-1 text-sm font-bold md:col-span-2">Temuan observasi
          <textarea className={fieldClass} rows={3} value={findings} onChange={(e) => setFindings(e.target.value)} />
        </label>
        <label className="grid gap-1 text-sm font-bold md:col-span-2">Rekomendasi / arahan pembinaan
          <textarea className={fieldClass} rows={3} value={recommendation} onChange={(e) => setRecommendation(e.target.value)} />
        </label>
        <label className="grid gap-1 text-sm font-bold">Penanggung jawab
          <input className={fieldClass} value={owner} onChange={(e) => setOwner(e.target.value)} placeholder="Opsional" />
        </label>
        <label className="grid gap-1 text-sm font-bold">Target tindak lanjut
          <input className={fieldClass} type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
        </label>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button disabled={busy} onClick={() => void create()}>{busy ? 'Menyimpan...' : 'Simpan catatan'}</Button>
        {message ? <p aria-live="polite" className="text-sm text-muted">{message}</p> : null}
      </div>
    </div>
    <div className="mt-5">
      <div className="flex items-center justify-between gap-2"><h4 className="font-black">Riwayat supervisi dan tindak lanjut</h4><span className="text-xs text-muted">{records.length} catatan</span></div>
      {busy && !records.length ? <p className="mt-3 text-sm text-muted">Memuat...</p> : null}
      {!busy && !records.length ? <p className="mt-3 rounded-xl bg-slate-50 p-4 text-sm text-muted dark:bg-slate-900">Belum ada catatan supervisi.</p> : null}
      <div className="mt-3 space-y-3">
        {records.map((r) => <article key={r.id} className="rounded-2xl border border-slate-200 p-4 dark:border-slate-700">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div><h5 className="font-black">{r.teacher.name}</h5><p className="mt-1 text-xs text-muted">Observasi {formatReadableDate(r.observationDate)} - dicatat {r.createdBy.name}</p></div>
            <span className="rounded-full border border-slate-200 px-3 py-1 text-xs font-bold">{statusText(r.status)}</span>
          </div>
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            <div><p className="text-xs font-bold text-muted">Fokus</p><p className="mt-1 whitespace-pre-wrap text-sm">{r.focus}</p></div>
            <div><p className="text-xs font-bold text-muted">Temuan</p><p className="mt-1 whitespace-pre-wrap text-sm">{r.findings}</p></div>
            <div><p className="text-xs font-bold text-muted">Rekomendasi</p><p className="mt-1 whitespace-pre-wrap text-sm">{r.recommendation}</p></div>
          </div>
          <div className="mt-3 grid gap-2 md:grid-cols-[1fr_2fr_auto] md:items-end">
            <label className="grid gap-1 text-xs font-bold">Status tindak lanjut
              <select className={fieldClass} value={statuses[r.id] ?? r.status} onChange={(e) => setStatuses((s) => ({ ...s, [r.id]: e.target.value as SupervisionRecord['status'] }))}>
                <option value="OPEN">Belum ditindaklanjuti</option><option value="IN_PROGRESS">Dalam proses</option><option value="COMPLETED">Selesai</option>
              </select>
            </label>
            <label className="grid gap-1 text-xs font-bold">Catatan perkembangan
              <input className={fieldClass} value={notes[r.id] ?? r.followUpNote ?? ''} onChange={(e) => setNotes((s) => ({ ...s, [r.id]: e.target.value }))} />
            </label>
            <Button disabled={busy} onClick={() => void update(r)} variant="outline">Simpan</Button>
          </div>
          <p className="mt-2 text-xs text-muted">{r.followUpOwner ? 'Penanggung jawab: ' + r.followUpOwner : 'Penanggung jawab belum ditentukan'}{r.dueDate ? ' - Target: ' + formatReadableDate(r.dueDate) : ''}</p>
          {r.followUpNote ? <p className="mt-1 text-sm text-muted">Perkembangan terakhir: {r.followUpNote}</p> : null}
        </article>)}
      </div>
    </div>
  </SurfaceCard>;
}
