'use client';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { SurfaceCard } from './ui/card';
import { LoadingState } from './ui/loading';

type Row = { id: string; student: { name: string; nis?: string | null }; class: { name: string }; attendanceSummary?: { present:number; sick:number; excused:number; absent:number }; assessmentSummary?: { count:number; average:number|null }; promotionRecommendation?: { recommendation?: string | null; note?: string | null } | null };
const labels: Record<string,string> = { PROMOTE: 'Direkomendasikan naik', REVIEW: 'Perlu dibahas dalam rapat', RETAIN: 'Direkomendasikan tidak naik' };

export function HomeroomPromotion() {
  const [rows,setRows]=useState<Row[]>([]);
  const [journalSummary,setJournalSummary]=useState<{totalAgendas:number;completedJournals:number;pendingJournals:number}|null>(null);
  const [values,setValues]=useState<Record<string,{recommendation:string;note:string}>>({});
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState<string|null>(null);
  const [message,setMessage]=useState('');
  const [error,setError]=useState('');
  useEffect(()=>{ void (async()=>{ try {
    const home=await api.getMyHomeroom();
    if(!home.data.class){setRows([]);return;}
    const result=await api.getPromotionRecommendations(home.data.class.schoolYearId);
    const list=(result.data??[]) as Row[]; setRows(list); setJournalSummary((result as any).journalSummary??null);
    setValues(Object.fromEntries(list.map(row=>[row.id,{recommendation:row.promotionRecommendation?.recommendation??'',note:row.promotionRecommendation?.note??''}])));
  } catch(e){setError(e instanceof Error?e.message:'Gagal memuat rekomendasi.');} finally{setLoading(false);} })(); },[]);
  async function save(row:Row){const value=values[row.id];if(!value?.recommendation){setError('Pilih rekomendasi terlebih dahulu.');return;}setBusy(row.id);setError('');setMessage('');try{await api.savePromotionRecommendation(row.id,{recommendation:value.recommendation as 'PROMOTE'|'REVIEW'|'RETAIN',note:value.note});setMessage('Rekomendasi '+row.student.name+' tersimpan.');}catch(e){setError(e instanceof Error?e.message:'Gagal menyimpan rekomendasi.');}finally{setBusy(null);}}
  if(loading)return <LoadingState className="mt-6" label="Memuat data rekomendasi..." />;
  return <section className="mt-6 space-y-4">
    <SurfaceCard><h2 className="text-lg font-black text-ink">Rekomendasi Kenaikan Kelas</h2><p className="mt-1 text-sm text-muted">Wali kelas menyusun pertimbangan berdasarkan nilai, kehadiran, jurnal, perkembangan, dan masukan guru. Ini bukan keputusan final; hasilnya dibahas dalam rapat dewan guru.</p><p className="mt-2 text-sm font-bold text-ink">{rows.length} siswa dalam kelas binaan</p>{journalSummary?<p className="mt-2 text-xs text-muted">Monitoring jurnal kelas: {journalSummary.completedJournals} jurnal terkirim/terkunci dari {journalSummary.totalAgendas} agenda · {journalSummary.pendingJournals} belum lengkap. Data ini sebagai bahan rapat, bukan penentu otomatis.</p>:null}</SurfaceCard>
    {message?<p className="rounded-xl bg-emerald-50 p-3 text-sm font-bold text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200">{message}</p>:null}
    {error?<p className="rounded-xl bg-red-50 p-3 text-sm font-bold text-red-800 dark:bg-red-500/10 dark:text-red-200">{error}</p>:null}
    {rows.length===0?<SurfaceCard><p className="text-sm text-muted">Belum ada kelas binaan atau siswa aktif untuk tahun ajaran ini.</p></SurfaceCard>:rows.map(row=>{const value=values[row.id]??{recommendation:'',note:''};return <SurfaceCard key={row.id}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div><h3 className="font-black text-ink">{row.student.name}</h3><p className="mt-1 text-xs text-muted">NIS {row.student.nis??'—'} · {row.class.name}</p><p className="mt-1 text-xs text-muted">Presensi: hadir {row.attendanceSummary?.present??0}, sakit {row.attendanceSummary?.sick??0}, izin {row.attendanceSummary?.excused??0}, alpha {row.attendanceSummary?.absent??0} · Nilai tercatat: {row.assessmentSummary?.count??0} ({row.assessmentSummary?.average??'belum ada rata-rata'})</p></div><span className="text-xs font-bold text-muted">{row.promotionRecommendation?.recommendation?labels[row.promotionRecommendation.recommendation]:'Belum direkomendasikan'}</span></div>
      <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto] sm:items-end">
        <label className="grid gap-1 text-xs font-bold text-muted">Rekomendasi<select className="min-h-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-ink" value={value.recommendation} onChange={e=>setValues(old=>({...old,[row.id]:{...value,recommendation:e.target.value}}))}><option value="">Pilih rekomendasi</option><option value="PROMOTE">Naik kelas</option><option value="REVIEW">Perlu pembahasan rapat</option><option value="RETAIN">Tidak naik kelas</option></select></label>
        <label className="grid gap-1 text-xs font-bold text-muted">Catatan / alasan<textarea className="min-h-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-ink" rows={2} value={value.note} onChange={e=>setValues(old=>({...old,[row.id]:{...value,note:e.target.value}}))} placeholder="Pertimbangan wali kelas..." /></label>
        <button type="button" disabled={busy===row.id} onClick={()=>void save(row)} className="min-h-10 rounded-xl bg-brand-600 px-4 py-2 text-sm font-black text-white disabled:opacity-50">{busy===row.id?'Menyimpan...':'Simpan'}</button>
      </div>
    </SurfaceCard>;})}
  </section>;
}
