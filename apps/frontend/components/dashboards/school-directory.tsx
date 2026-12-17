'use client';
import Link from 'next/link';
import {useEffect,useMemo,useState} from 'react';
import {api} from '../../lib/api';
import {getPreferredSchoolYear} from '../../lib/school-year';
import type {Teacher,SchoolClass,Subject} from '../../lib/api-types';
import {PrintPreview, type PrintPaperSize} from '../print/print-preview';
type Category='guru'|'rombel'|'mapel';
type Row=string[];
const labels:Record<Category,string>={guru:'Daftar Guru Aktif',rombel:'Daftar Rombongan Belajar',mapel:'Daftar Mata Pelajaran'};
const esc=(v:unknown)=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
export function SchoolDirectory({category,audience}:{category:Category;audience:'tu'|'operator'}) {
 const [rows,setRows]=useState<Row[]>([]),[year,setYear]=useState('Tahun ajaran berjalan'),[search,setSearch]=useState(''),[loading,setLoading]=useState(true),[error,setError]=useState(false),[preview,setPreview]=useState(false);
 const headers=category==='guru'?['Nama Guru','NIP','NUPTK','Telepon','Mata Pelajaran']:category==='rombel'?['Nama Rombel','Kode','Tingkat','Wali Kelas']:['Mata Pelajaran','Kode','Status'];
 useEffect(()=>{let stop=false;async function load(){try{const [tr,cr,sr,yr]=await Promise.all([api.getTeachers(),api.getClasses(),api.getSubjects(),api.getSchoolYears()]);if(stop)return;const y=getPreferredSchoolYear(yr.data);setYear(y?.name??'Tahun ajaran belum ditentukan');let data:Row[]=[];
 if(category==='guru')data=tr.data.filter((x:Teacher)=>x.isActive!==false).map(x=>{const assignment=x.yearAssignments?.find(a=>a.schoolYearId===y?.id);const subjects=assignment?.status==='ACTIVE'?assignment.subjects:[];return [x.name,x.nip||'—',x.nuptk||'—',x.phone||'—',[...new Set(subjects.map(s=>s.subject.name))].join(', ')||'—'];}).sort((a,b)=>a[0].localeCompare(b[0],'id'));
 else if(category==='rombel')data=cr.data.filter((x:SchoolClass)=>!y?.id||x.schoolYearId===y.id).map(x=>[x.name,x.code||'—',x.grade||'—',x.homeroomTeacher?.name||'Belum ditentukan']).sort((a,b)=>a[0].localeCompare(b[0],'id',{numeric:true}));
 else data=sr.data.filter((x:Subject)=>x.isActive!==false).map(x=>[x.name,x.code||'—','Aktif']).sort((a,b)=>a[0].localeCompare(b[0],'id'));
 setRows(data);}catch{if(!stop)setError(true)}finally{if(!stop)setLoading(false)}}void load();return()=>{stop=true}},[category]);
 const filtered=useMemo(()=>{const q=search.trim().toLocaleLowerCase('id-ID');return rows.filter(r=>!q||r.join(' ').toLocaleLowerCase('id-ID').includes(q))},[rows,search]);
 const buildPages = (pageSize: number) => Array.from(
  { length: Math.ceil(filtered.length / pageSize) },
  (_, pageIndex) => filtered.slice(pageIndex * pageSize, (pageIndex + 1) * pageSize),
 ).map((part, pageIndex) => (
  <div key={pageIndex}>
   <header className="mb-3 border-b-2 border-slate-900 pb-2 text-center">
    <p className="text-[9px] uppercase tracking-widest">Data Sekolah</p>
    <h2 className="mt-1 text-base font-black">{labels[category]}</h2>
    <p className="text-[9px]">{year} · {filtered.length} data · Halaman {pageIndex + 1}/{Math.ceil(filtered.length / pageSize)}</p>
   </header>
   <table className="w-full border-collapse text-[9px]">
    <thead><tr className="bg-slate-100">
     <th className="border border-slate-400 p-1">No</th>
     {headers.map((header) => <th className="border border-slate-400 p-1 text-left" key={header}>{header}</th>)}
    </tr></thead>
    <tbody>{part.map((row, rowIndex) => (
     <tr key={rowIndex}>
      <td className="border border-slate-300 p-1 text-center">{pageIndex * pageSize + rowIndex + 1}</td>
      {row.map((value, cellIndex) => <td className="border border-slate-300 p-1" key={cellIndex}>{value}</td>)}
     </tr>
    ))}</tbody>
   </table>
  </div>
 ));
 const pagesForPaperSize = (paperSize: PrintPaperSize) => buildPages(
  paperSize === 'A4_LANDSCAPE' ? 22 : paperSize === 'A3_LANDSCAPE' ? 32 : paperSize === 'A4' ? 30 : 34,
 );
 const pages = pagesForPaperSize('A4_LANDSCAPE');
 function exportExcel(){const html='<table border="1"><tr>'+['No',...headers].map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr>'+filtered.map((r,i)=>'<tr><td>'+(i+1)+'</td>'+r.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</table>';const blob=new Blob(['\uFEFF<html><head><meta charset="utf-8"></head><body><h3>'+esc(labels[category])+'</h3><p>'+esc(year)+'</p>'+html+'</body></html>'],{type:'application/vnd.ms-excel;charset=utf-8;'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='daftar-'+category+'.xls';a.click();URL.revokeObjectURL(url)}
 const base=audience==='tu'?'/tu':'/opsek';
 return <main className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6"><div className="mb-6 flex flex-wrap justify-between gap-3"><div><p className="text-xs font-black uppercase tracking-widest text-brand-700 dark:text-brand-300">{audience==='tu'?'Tata Usaha':'Operator Sekolah'} · Ringkasan Data</p><h1 className="mt-1 text-2xl font-black text-slate-900 dark:text-[var(--text)]">{labels[category]}</h1><p className="text-sm text-muted">{year} · {rows.length} data</p></div></div><section className="rounded-2xl border bg-white p-4 shadow-sm dark:border-[var(--border)] dark:bg-[var(--surface-solid)]"><div className="mb-4 flex justify-end"><Link href={base+'/dashboard'} className="secondary-button relative inline-flex rounded-full px-3 py-1.5 text-xs font-bold">← Kembali ke dashboard</Link></div><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Cari data…" aria-label="Cari data" className={`w-full max-w-md rounded-xl border px-4 py-3 text-sm dark:border-[var(--border)] dark:bg-[var(--surface-soft)] ${audience==='tu'&&category==='rombel'?'order-1':'order-2'}`}/><span className={`text-xs text-muted ${audience==='tu'&&category==='rombel'?'order-2':'order-3'}`}>{filtered.length} data ditampilkan</span><div className={`ml-auto flex flex-wrap justify-end gap-2 ${audience==='tu'&&category==='rombel'?'order-3':'order-1'}`}><button disabled={!filtered.length||loading||error} onClick={()=>setPreview(true)} className="school-primary-button px-4 py-2 text-sm">Preview Cetak</button></div></div>{loading?<p className="p-5 text-sm text-muted">Memuat data…</p>:null}{error?<p className="p-5 text-sm text-rose-700">Data gagal dimuat. Periksa koneksi dan hak akses.</p>:null}{!loading&&!error&&!filtered.length?<p className="p-8 text-center text-sm text-muted">Tidak ada data yang cocok.</p>:null}{!loading&&!error&&filtered.length>0?<div className="overflow-x-auto"><table className="w-full min-w-[650px] text-sm"><thead><tr className="bg-slate-50 dark:bg-[var(--surface-soft)]"><th className="p-3">No</th>{headers.map(h=><th className="p-3 text-left" key={h}>{h}</th>)}</tr></thead><tbody>{filtered.map((r,i)=><tr className="border-t dark:border-[var(--border)]" key={i}><td className="p-3 text-center">{i+1}</td>{r.map((v,j)=><td className="p-3" key={j}>{v}</td>)}</tr>)}</tbody></table></div>:null}<p className="mt-4 border-t pt-3 text-xs text-muted dark:border-[var(--border)]">Hanya untuk melihat dan mencetak ringkasan, bukan mengubah data master.</p></section>{preview?<PrintPreview title={labels[category]} pages={pages} pagesForPaperSize={pagesForPaperSize} paperSize="A4_LANDSCAPE" paperId={'school-directory-'+category} footerText="Ringkasan data sekolah" onClose={()=>setPreview(false)} onDownloadExcel={exportExcel}/>:null}</main>
}