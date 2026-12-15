'use client';

import { useEffect, useMemo, useState } from 'react';
import { Printer } from 'lucide-react';
import { api, type ClassJournal, type SchoolClass } from '../lib/api';
import { PageHeader } from './ui/page-header';
import { Button } from './ui/button';
import { PrintPreview } from './print/print-preview';
import { ClassJournalPrintDocument } from './class-journal-print-document';
import { getSchoolDateKey } from '../lib/school-time';

function localDate() { return getSchoolDateKey(); }
function label(status:string){return status==='SUBMITTED'?'Terkirim':status==='LOCKED'?'Terkunci':status==='DRAFT'?'Draft':'Belum diisi';}

type JournalAgenda = ClassJournal['agendas'][number];
function timeToMinutes(value?:string|null) {
 const match=value?.match(/^(\d{1,2}):(\d{2})/);
 return match ? Number(match[1])*60+Number(match[2]) : null;
}
function agendaStart(agenda:JournalAgenda) {
 return agenda.effectiveStartsAt??agenda.schedule?.startsAt??null;
}
function agendaEnd(agenda:JournalAgenda) {
 return agenda.effectiveEndsAt??agenda.schedule?.endsAt??null;
}
function groupConsecutiveAgendas(agendas:JournalAgenda[]) {
 const groups:Array<{agendas:JournalAgenda[]}>= [];
 for(const agenda of agendas){
  const current=groups[groups.length-1];
  const previous=current?.agendas[current.agendas.length-1];
  const sameTeacher=previous && previous.teacher.id===agenda.teacher.id
   && (previous.substituteTeacher?.id??'')===(agenda.substituteTeacher?.id??'');
  const sameDate=previous?.date.slice(0,10)===agenda.date.slice(0,10);
  const previousPeriod=previous?.effectivePeriodNumber;
  const currentPeriod=agenda.effectivePeriodNumber;
  const consecutiveByPeriod=previousPeriod!=null && currentPeriod!=null
   && currentPeriod===previousPeriod+1;
  const previousEnd=timeToMinutes(previous ? agendaEnd(previous) : null);
  const currentStart=timeToMinutes(agendaStart(agenda));
  const consecutiveByTime=previousEnd!=null && currentStart!=null && previousEnd===currentStart;
  // Agenda normal may not have effectivePeriodNumber; use contiguous times as fallback.
  const consecutive=previousPeriod!=null && currentPeriod!=null
   ? consecutiveByPeriod : consecutiveByTime;
  if(current && previous && sameDate && previous.subject.id===agenda.subject.id && sameTeacher && consecutive){
   current.agendas.push(agenda);
  }else groups.push({agendas:[agenda]});
 }
 return groups;
}
function combinedValues(values:string[]) {
 const unique=Array.from(new Set(values.filter(Boolean)));
 return unique.length===1?unique[0]:unique.join(' / ');
}
function normalizeGrade(value:string){
 const normalized=value.trim().replace(/^kelas\s+/i,'').toUpperCase();
 const numeric:Record<string,string>={'1':'I','2':'II','3':'III','4':'IV','5':'V','6':'VI','7':'VII','8':'VIII','9':'IX','10':'X','11':'XI','12':'XII'};
 return numeric[normalized] ?? normalized;
}
function gradeOf(schoolClass:SchoolClass){return normalizeGrade(schoolClass.grade?.trim() || schoolClass.name.trim().split(/\s+/)[0] || 'Lainnya');}
function gradeOrder(value:string){const roman:Record<string,number>={I:1,II:2,III:3,IV:4,V:5,VI:6,VII:7,VIII:8,IX:9,X:10,XI:11,XII:12};return roman[value.toUpperCase()] ?? (Number(value) || 99);}
function rombelLabel(schoolClass:SchoolClass){
 const name=schoolClass.name.trim().replace(/^kelas\s+/i,'');
 const grade=gradeOf(schoolClass);
 const match=name.match(/^([^-\s]+)(?:[-\s]+(.*))?$/);
 if(match && normalizeGrade(match[1])===grade) return (match[2] ?? '').trim();
 return name;
}

export function ClassJournalView({canWriteNotes=false,schoolWide=false}:{canWriteNotes?:boolean;schoolWide?:boolean}) {
 const [classes,setClasses]=useState<SchoolClass[]>([]); const [schoolYearName,setSchoolYearName]=useState(''); const [grade,setGrade]=useState(''); const [classId,setClassId]=useState(''); const [dateFrom,setDateFrom]=useState(localDate()); const [dateTo,setDateTo]=useState(localDate());
 const [journal,setJournal]=useState<ClassJournal|null>(null); const [note,setNote]=useState(''); const [showPrintPreview,setShowPrintPreview]=useState(false); const [loading,setLoading]=useState(true); const [error,setError]=useState(''); const [message,setMessage]=useState('');
 const gradeOptions=useMemo(()=>Array.from(new Set(classes.map(gradeOf))).sort((a,b)=>gradeOrder(a)-gradeOrder(b)),[classes]);
 const rombelOptions=useMemo(()=>{
  const unique=new Map<string,SchoolClass>();
  for(const schoolClass of classes){
   if(gradeOf(schoolClass)!==grade) continue;
   const label=rombelLabel(schoolClass);
   if(!label) continue;
   const key=label.toLocaleUpperCase('id');
   if(!unique.has(key)) unique.set(key,schoolClass);
  }
  return Array.from(unique.values()).sort((a,b)=>rombelLabel(a).localeCompare(rombelLabel(b),'id',{numeric:true}));
 },[classes,grade]);
 useEffect(()=>{let active=true;
   const load=async()=>{try{
     if(canWriteNotes){const response=await api.getMyHomeroom(); const assigned=response.data.class ? [response.data.class] : []; if(!active)return; setClasses(assigned); setSchoolYearName(assigned[0]?.schoolYear?.name ?? ''); if(assigned[0]){setGrade(gradeOf(assigned[0]));setClassId(assigned[0].id);}}
     else {
       const response=await api.getClasses(); if(!active)return;
       const today=localDate();
       const schoolYears=Array.from(new Map(response.data
         .filter((schoolClass)=>schoolClass.schoolYear?.id)
         .map((schoolClass)=>[schoolClass.schoolYear!.id,schoolClass.schoolYear!])).values());
       const currentSchoolYear=schoolYears.find((schoolYear)=>
         schoolYear.startsAt.slice(0,10)<=today && schoolYear.endsAt.slice(0,10)>=today
       ) ?? schoolYears.sort((a,b)=>b.startsAt.localeCompare(a.startsAt))[0];
       setSchoolYearName(currentSchoolYear?.name ?? '');
       setClasses(currentSchoolYear
         ? response.data.filter((schoolClass)=>schoolClass.schoolYearId===currentSchoolYear.id)
         : response.data);
     }
   }catch(e){if(active)setError(e instanceof Error?e.message:'Gagal memuat kelas.');}finally{if(active)setLoading(false);}};
   void load(); return()=>{active=false;};
 },[canWriteNotes]);
 useEffect(()=>{let active=true;if(!classId){setJournal(null);setLoading(false);return;}setLoading(true);setError('');
   api.getClassJournal(classId,{from:dateFrom,to:dateTo}).then(r=>{if(active)setJournal(r.data);}).catch(e=>{if(active)setError(e instanceof Error?e.message:'Gagal memuat jurnal kelas.');}).finally(()=>{if(active)setLoading(false);});
   return()=>{active=false;};
 },[classId,dateFrom,dateTo]);
 async function saveNote(){if(!journal||!note.trim())return;setError('');setMessage('');try{await api.createClassJournalNote(classId,{date:dateFrom,content:note.trim()});setNote('');setJournal((await api.getClassJournal(classId,{from:dateFrom,to:dateTo})).data);setMessage('Catatan wali kelas disimpan.');}catch(e){setError(e instanceof Error?e.message:'Catatan gagal disimpan.');}}
 return <section className="mx-auto w-full max-w-7xl px-4 sm:px-6">
  <PageHeader
    eyebrow={schoolWide ? 'Monitoring Akademik' : 'Wali Kelas'}
    title={schoolWide ? 'Monitoring Jurnal Harian & Kelas' : 'Jurnal Kelas'}
    description={schoolWide
      ? 'Pantau pengisian jurnal harian guru dan catatan wali kelas berdasarkan agenda setiap rombel. Materi, status jurnal, dan presensi ditampilkan terpisah; TU hanya memiliki akses baca.'
      : 'Pantau agenda mengajar, jurnal pembelajaran, status presensi, dan catatan wali kelas. Status jurnal dan presensi ditampilkan terpisah.'}
  />
  <div className="surface-card mt-5 rounded-2xl p-4 sm:p-5">
   <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
    <div><h2 className="text-sm font-black text-ink">Filter monitoring</h2><p className="mt-0.5 text-xs text-muted">Pilih rombel dan tanggal untuk melihat jurnal kelas.</p>{schoolYearName&&<p className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-bold text-blue-800"><span aria-hidden="true">▣</span>Tahun Ajaran: {schoolYearName}</p>}</div>
    {schoolWide && <span className="rounded-full border border-[var(--border)] bg-[var(--surface-soft)] px-2.5 py-1 text-[11px] font-bold text-muted">Mode pantau</span>}
   </div>
   <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
    <label className="grid min-w-0 gap-1.5 text-xs font-bold text-muted">TINGKAT
     <span className="relative block">
      <select className="h-11 w-full appearance-none rounded-xl border border-[var(--border-strong)] bg-[var(--surface-solid)] px-3 pr-10 text-sm font-semibold text-ink shadow-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 disabled:cursor-not-allowed disabled:opacity-60" value={grade} onChange={e=>{setGrade(e.target.value);setClassId('');setJournal(null);}} disabled={canWriteNotes||loading}>
       <option value="">Pilih tingkat</option>{gradeOptions.map(g=><option key={g} value={g}>{g}</option>)}
      </select>
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-muted">⌄</span>
     </span>
    </label>
    <label className="grid min-w-0 gap-1.5 text-xs font-bold text-muted">ROMBEL
     <span className="relative block">
      <select className="h-11 w-full appearance-none rounded-xl border border-[var(--border-strong)] bg-[var(--surface-solid)] px-3 pr-10 text-sm font-semibold text-ink shadow-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 disabled:cursor-not-allowed disabled:opacity-60" value={classId} onChange={e=>setClassId(e.target.value)} disabled={canWriteNotes||!grade||loading}>
       <option value="">{grade?'Pilih rombel':'Pilih tingkat terlebih dahulu'}</option>{rombelOptions.map(c=><option key={c.id} value={c.id}>{rombelLabel(c)}</option>)}
      </select>
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-muted">⌄</span>
     </span>
    </label>
    <label className="grid min-w-0 gap-1.5 text-xs font-bold text-muted">DARI TANGGAL
     <input className="h-11 w-full min-w-0 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-solid)] px-3 text-sm font-semibold text-ink shadow-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15" type="date" value={dateFrom} max={dateTo} onChange={e=>setDateFrom(e.target.value)}/>
    </label>
    <label className="grid min-w-0 gap-1.5 text-xs font-bold text-muted">SAMPAI TANGGAL
     <input className="h-11 w-full min-w-0 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-solid)] px-3 text-sm font-semibold text-ink shadow-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15" type="date" value={dateTo} min={dateFrom} onChange={e=>setDateTo(e.target.value)}/>
    </label>
   </div>
  {error&&<p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}{message&&<p role="status" className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{message}</p>}
  {loading?<div className="flex items-center gap-2 py-8 text-sm text-muted"><span className="h-2 w-2 animate-pulse rounded-full bg-blue-500"/>Memuat jurnal kelas...</div>:!classId?<div className="my-5 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-soft)] px-4 py-8 text-center"><p className="font-bold text-ink">Pilih rombel untuk mulai memantau</p><p className="mt-1 text-sm text-muted">Data agenda, jurnal, dan presensi akan tampil setelah rombel dipilih.</p></div>:journal&&<>
   <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
    <div><h2 className="text-sm font-black text-ink">Ringkasan kelas</h2><span className="text-xs font-semibold text-muted">{rombelOptions.find(c=>c.id===classId) ? rombelLabel(rombelOptions.find(c=>c.id===classId)!) : ''} · {dateFrom===dateTo?dateFrom:`${dateFrom} – ${dateTo}`}</span></div>
    <Button size="sm" onClick={()=>setShowPrintPreview(true)}><Printer className="h-4 w-4" aria-hidden="true"/>Preview Cetak</Button>
   </div>
   <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">{[['Total agenda',journal.summary.totalAgendas],['Jurnal terkirim',journal.summary.submittedJournals],['Draft',journal.summary.draftJournals],['Belum diisi',journal.summary.journalsNotStarted],['Presensi tersedia',journal.agendas.filter(a=>a.attendanceState!=='NOT_STARTED').length]].map(([name,value])=><div key={name} className="rounded-xl border border-[var(--border)] bg-[var(--surface-solid)] p-3"><p className="text-[11px] font-semibold leading-4 text-muted">{name}</p><p className="mt-1 text-2xl font-black tabular-nums text-ink">{value}</p></div>)}</div>
   <div className="mt-5 overflow-hidden rounded-xl border border-[var(--border)]"><div className="overflow-x-auto"><table className="w-full min-w-[760px] table-fixed text-left text-sm"><colgroup><col style={{width:"13%"}}/><col style={{width:"7%"}}/><col style={{width:"20%"}}/><col style={{width:"38%"}}/><col style={{width:"10%"}}/><col style={{width:"12%"}}/></colgroup><thead className="bg-[var(--surface-soft)] text-[11px] uppercase tracking-wide text-muted"><tr><th className="px-2 py-2">Waktu</th><th className="px-1 py-2 text-center">Jml. JP</th><th className="px-2 py-2">Mapel / Guru</th><th className="px-2 py-2">Materi</th><th className="px-1 py-2">Jurnal</th><th className="px-1 py-2">Presensi</th></tr></thead><tbody>{groupConsecutiveAgendas(journal.agendas).map(group=>{const first=group.agendas[0];const last=group.agendas[group.agendas.length-1];const materials=Array.from(new Set(group.agendas.map(a=>a.teachingJournal?.material?.trim()).filter((v):v is string=>Boolean(v))));return <tr key={first.id} className="border-t border-[var(--border)] align-top"><td className="whitespace-nowrap px-2 py-2 text-xs tabular-nums">{(first.effectiveStartsAt??first.schedule?.startsAt??'--:--').slice(0,5)} - {(last.effectiveEndsAt??last.schedule?.endsAt??'--:--').slice(0,5)}</td><td className="whitespace-nowrap px-1 py-2 text-center font-bold tabular-nums text-ink">{group.agendas.length}</td><td className="break-words px-2 py-2 text-xs"><strong className="block text-ink">{first.subject.name}</strong><span className="text-muted">{first.substituteTeacher?.name??first.teacher.name}</span></td><td className="whitespace-pre-wrap break-words px-2 py-2 text-sm">{materials.length?materials.join(' · '):'—'}</td><td className="break-words px-1 py-2 text-xs">{combinedValues(group.agendas.map(a=>label(a.journalStatus)))}</td><td className="break-words px-1 py-2 text-xs">{combinedValues(group.agendas.map(a=>a.attendanceState==='NOT_STARTED'?'Belum ada':a.attendanceState))}</td></tr>})}</tbody></table></div>{!journal.agendas.length&&<p className="p-6 text-center text-sm text-muted">Tidak ada agenda yang digenerate pada tanggal ini.</p>}</div>
   <div className="mt-5 grid gap-3 lg:grid-cols-2"><div className="rounded-xl border border-[var(--border)] bg-[var(--surface-solid)] p-4"><h2 className="font-black text-ink">Catatan Wali Kelas</h2><p className="mt-1 text-xs leading-5 text-muted">Catatan singkat dari wali kelas mengenai kondisi rombel, hal penting yang perlu diketahui, atau tindak lanjut di luar jurnal mengajar harian.</p>{journal.notes.length?journal.notes.map(n=><article key={n.id} className="mt-3 rounded-xl bg-[var(--surface-soft)] p-3"><p className="text-xs font-bold text-muted">{n.date.slice(0,10)} · {n.authorTeacher.name}</p><p className="mt-1 whitespace-pre-wrap text-sm text-ink">{n.content}</p></article>):<p className="mt-2 text-sm text-muted">Belum ada catatan untuk tanggal ini.</p>}</div>
   {canWriteNotes&&<div className="rounded-xl border border-[var(--border)] bg-[var(--surface-solid)] p-4"><h2 className="font-black text-ink">Tambah Catatan</h2><p className="mt-1 text-xs leading-5 text-muted">Gunakan untuk mencatat kondisi kelas, perkembangan siswa yang relevan bagi rombel, atau tindak lanjut yang perlu dipantau. Bukan untuk menggantikan jurnal pembelajaran guru.</p><textarea className="mt-3 min-h-28 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-3 text-sm text-ink outline-none transition placeholder:text-muted focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15" value={note} onChange={e=>setNote(e.target.value)} placeholder="Catatan kondisi kelas, tindak lanjut, atau informasi penting..."/><Button className="mt-3" type="button" disabled={!note.trim()} onClick={()=>void saveNote()}>Simpan Catatan</Button></div>}</div>
   <p className="mt-4 text-xs text-muted">Agenda terjadwal saja tidak otomatis dihitung sebagai KBM terlaksana. Monitoring ini bersifat baca; jurnal guru dan catatan wali kelas tetap dikelola oleh penulisnya.</p>
  </>}
  </div>
  {showPrintPreview && journal && <PrintPreview title="Jurnal Kelas" paperSize="F4" paperId="class-journal-print-paper" pages={[<ClassJournalPrintDocument key="class-journal-document" journal={journal} schoolYearName={schoolYearName} dateFrom={dateFrom} dateTo={dateTo} />]} contentFlows onClose={()=>setShowPrintPreview(false)} />}
 </section>;
}
