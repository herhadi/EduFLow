
'use client';
import { useEffect, useMemo, useState } from 'react';
import { api, type AcademicCalendarWeek, type Semester } from '../../lib/api';

type WeekForm = { monthKey: string; weekNumber: string; semesterWeekNumber: string; semesterId: string; startsAt: string; endsAt: string; isEffective: boolean; description: string };
const todayMonth = new Date().toISOString().slice(0, 7);
const blank = (monthKey = todayMonth): WeekForm => ({ monthKey, weekNumber: '1', semesterWeekNumber: '', semesterId: '', startsAt: `${monthKey}-01`, endsAt: `${monthKey}-06`, isEffective: true, description: '' });
const dateLabel = (value: string) => new Date(`${value.slice(0, 10)}T00:00:00Z`).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

export function AcademicCalendarWeekManager({ schoolYearId, readOnly = false }: { schoolYearId: string; readOnly?: boolean }) {
  const [weeks, setWeeks] = useState<AcademicCalendarWeek[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [monthKey, setMonthKey] = useState(todayMonth);
  const [form, setForm] = useState<WeekForm>(blank());
  const [editingId, setEditingId] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  async function load() {
    if (!schoolYearId) return;
    setLoading(true);
    try { const [weekResult, semesterResult] = await Promise.all([api.getAcademicCalendarWeeks({ schoolYearId }), api.getSemesters(schoolYearId)]); setWeeks(weekResult.data); setSemesters(semesterResult.data); }
    catch (e) { setError(e instanceof Error ? e.message : 'Pekan Kaldik gagal dimuat.'); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, [schoolYearId]);
  const selectedWeeks = useMemo(() => weeks.filter((week) => week.monthKey === monthKey).sort((a,b) => a.weekNumber-b.weekNumber), [weeks, monthKey]);
  const effectiveCount = selectedWeeks.filter((week) => week.isEffective).length;
  function edit(week: AcademicCalendarWeek) { setEditingId(week.id); setForm({ monthKey: week.monthKey, weekNumber: String(week.weekNumber), semesterWeekNumber: week.semesterWeekNumber ? String(week.semesterWeekNumber) : '', semesterId: week.semesterId ?? '', startsAt: week.startsAt.slice(0,10), endsAt: week.endsAt.slice(0,10), isEffective: week.isEffective, description: week.description ?? '' }); }
  function reset() { setEditingId(''); setForm(blank(monthKey)); }
  async function save(event: React.FormEvent) {
    event.preventDefault(); setSaving(true); setError('');
    try { await api.saveAcademicCalendarWeek({ ...(editingId ? { id: editingId } : {}), schoolYearId, monthKey: form.monthKey, weekNumber: Number(form.weekNumber), semesterWeekNumber: form.semesterWeekNumber ? Number(form.semesterWeekNumber) : null, semesterId: form.semesterId || null, startsAt: form.startsAt, endsAt: form.endsAt, isEffective: form.isEffective, description: form.description }); const savedMonth = form.monthKey; setMonthKey(savedMonth); await load(); setEditingId(''); setForm(blank(savedMonth)); }
    catch (e) { setError(e instanceof Error ? e.message : 'Pekan Kaldik gagal disimpan.'); } finally { setSaving(false); }
  }
  async function remove(id: string) { if (!window.confirm('Hapus definisi pekan ini?')) return; try { await api.deleteAcademicCalendarWeek(id); await load(); if (editingId === id) reset(); } catch (e) { setError(e instanceof Error ? e.message : 'Pekan gagal dihapus.'); } }
  const field = 'w-full rounded-xl border border-[var(--border)] bg-white px-3 py-2 text-sm dark:bg-[var(--surface-solid)]';
  return <section className='mt-5 space-y-3 rounded-2xl border border-[var(--border)] p-4'>
    <div className='flex flex-wrap items-start justify-between gap-2'><div><h3 className='text-base font-black'>Pekan Sekolah</h3><p className='mt-1 text-xs text-muted'>Atur rentang pekan sesuai kalender sekolah, termasuk pekan lintas bulan, nomor pekan semester, status, dan keterangannya.</p></div><label className='grid gap-1 text-xs font-bold'>Bulan<input className={field} type='month' value={monthKey} onChange={(e) => { const nextMonth = e.target.value; setMonthKey(nextMonth); setEditingId(''); setForm(blank(nextMonth)); }} /></label></div>
    <div className='grid grid-cols-3 gap-2'><div className='rounded-xl bg-muted/40 p-3'><p className='text-xs text-muted'>Total pekan</p><p className='text-xl font-black'>{selectedWeeks.length}</p></div><div className='rounded-xl bg-muted/40 p-3'><p className='text-xs text-muted'>Efektif</p><p className='text-xl font-black'>{effectiveCount}</p></div><div className='rounded-xl bg-muted/40 p-3'><p className='text-xs text-muted'>Tidak efektif</p><p className='text-xl font-black'>{selectedWeeks.length-effectiveCount}</p></div></div>
    {semesters.length ? <div className='space-y-2'><h4 className='text-xs font-black uppercase tracking-wide text-muted'>Rekap pekan per semester</h4><div className='grid gap-2 sm:grid-cols-2'>{semesters.map((semester) => { const rows = weeks.filter((week) => week.semesterId === semester.id); const effective = rows.filter((week) => week.isEffective).length; return <div className='rounded-xl border border-[var(--border)] p-3' key={semester.id}><p className='text-sm font-black'>Semester {semester.type === 'ODD' ? 'Gasal' : 'Genap'}</p><p className='mt-1 text-xs text-muted'>{rows.length} pekan · {effective} efektif · {rows.length-effective} tidak efektif</p></div>; })}</div></div> : null}
    {loading ? <p className='text-sm text-muted'>Memuat pekan...</p> : selectedWeeks.length ? <div className='space-y-2'>{selectedWeeks.map((week) => <article className='rounded-xl border border-[var(--border)] p-3' key={week.id}><div className='flex flex-wrap items-start justify-between gap-2'><div><p className='text-sm font-black'>Pekan {week.weekNumber} · {dateLabel(week.startsAt)} – {dateLabel(week.endsAt)}</p><p className='mt-1 text-xs text-muted'>{week.isEffective ? 'Efektif' : 'Tidak efektif'}{week.semesterWeekNumber ? ` · Pekan semester ${week.semesterWeekNumber}` : ''}</p>{week.description ? <p className='mt-2 whitespace-pre-wrap text-sm'>{week.description}</p> : <p className='mt-2 text-xs italic text-muted'>Belum ada keterangan.</p>}</div>{!readOnly ? <div className='flex gap-2'><button className='rounded-lg border px-3 py-1.5 text-xs font-bold' onClick={() => edit(week)} type='button'>Ubah</button><button className='rounded-lg border border-red-200 px-3 py-1.5 text-xs font-bold text-red-600' onClick={() => void remove(week.id)} type='button'>Hapus</button></div> : null}</div></article>)}</div> : <p className='rounded-xl bg-muted/30 p-3 text-sm text-muted'>Belum ada definisi pekan untuk bulan ini.</p>}
    {!readOnly ? <form className='space-y-3 border-t border-[var(--border)] pt-4' onSubmit={save}><h4 className='text-sm font-black'>{editingId ? 'Ubah Pekan Sekolah' : 'Tambah / Simpan Pekan'}</h4>
      <div className='grid grid-cols-2 gap-3 sm:grid-cols-4'><label className='grid gap-1 text-xs font-bold'>Bulan<input className={field} type='month' required value={form.monthKey} onChange={(e) => setForm({...form, monthKey:e.target.value})}/></label><label className='grid gap-1 text-xs font-bold'>Pekan dalam bulan<input className={field} type='number' min='1' max='6' required value={form.weekNumber} onChange={(e) => setForm({...form, weekNumber:e.target.value})}/></label><label className='grid gap-1 text-xs font-bold'>Pekan dalam semester<input className={field} type='number' min='1' placeholder='Opsional' value={form.semesterWeekNumber} onChange={(e) => setForm({...form, semesterWeekNumber:e.target.value})}/></label><label className='grid gap-1 text-xs font-bold'>Semester<select className={field} value={form.semesterId} onChange={(e) => setForm({...form, semesterId:e.target.value})}><option value=''>Pilih semester (opsional)</option>{semesters.map((semester) => <option key={semester.id} value={semester.id}>{semester.type === 'ODD' ? 'Gasal' : 'Genap'}</option>)}</select></label></div>
      <div className='grid grid-cols-2 gap-3'><label className='grid gap-1 text-xs font-bold'>Tanggal mulai<input className={field} type='date' required value={form.startsAt} onChange={(e) => setForm({...form, startsAt:e.target.value})}/></label><label className='grid gap-1 text-xs font-bold'>Tanggal akhir<input className={field} type='date' required value={form.endsAt} onChange={(e) => setForm({...form, endsAt:e.target.value})}/></label></div>
      <label className='flex items-center gap-2 text-sm font-bold'><input checked={form.isEffective} onChange={(e) => setForm({...form, isEffective:e.target.checked})} type='checkbox'/> Pekan efektif</label>
      <label className='grid gap-1 text-xs font-bold'>Keterangan / kegiatan<textarea className={field} rows={3} placeholder='Contoh: KBM reguler, pemantapan, persiapan ASAS' value={form.description} onChange={(e) => setForm({...form, description:e.target.value})}/></label>
      {error ? <p className='text-sm text-red-600'>{error}</p> : null}<div className='flex flex-wrap gap-2'><button className='rounded-xl bg-brand-600 px-4 py-2 text-sm font-black text-white disabled:opacity-50' disabled={saving} type='submit'>{saving ? 'Menyimpan...' : 'Simpan Pekan'}</button>{editingId ? <button className='rounded-xl border px-4 py-2 text-sm font-bold' onClick={reset} type='button'>Batal ubah</button> : null}</div>
    </form> : null}
  </section>;
}
