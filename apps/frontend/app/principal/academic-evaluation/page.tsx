'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from '../../../lib/api';
import { Container } from '../../../components/ui/container';
import { PageHeader } from '../../../components/ui/page-header';
type EvaluationData = Awaited<ReturnType<typeof api.getAcademicEvaluation>>['data'];
const fmt = (value: number) => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(value);
const term = (type: 'ODD' | 'EVEN') => type === 'ODD' ? 'Ganjil' : 'Genap';
export default function PrincipalAcademicEvaluationPage() {
  const [data,setData]=useState<EvaluationData|null>(null), [year,setYear]=useState(''), [semester,setSemester]=useState('');
  const [loading,setLoading]=useState(true), [error,setError]=useState('');
  const load=useCallback(async (yearId?:string,semesterId?:string) => {
    setLoading(true); setError('');
    try { const result=await api.getAcademicEvaluation(yearId,semesterId); setData(result.data); setYear(result.data.selectedSchoolYearId??''); setSemester(result.data.selectedSemesterId??''); }
    catch(e) { setError(e instanceof Error?e.message:'Data evaluasi akademik gagal dimuat.'); }
    finally { setLoading(false); }
  },[]);
  useEffect(()=>{ void load(); },[load]);
  const overall=data?.overall;
  return <main className="py-8"><Container className="space-y-5">
    <PageHeader eyebrow="Kepala Sekolah" title="Evaluasi Akademik" showBackLink={false} description="Ringkasan capaian penilaian siswa per kelas dan mata pelajaran sebagai bahan evaluasi mutu pembelajaran. Halaman ini bersifat baca-saja."/>
    <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4"><div className="grid gap-3 sm:grid-cols-2">
      <label className="text-sm font-semibold">Tahun ajaran<select className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2" value={year} onChange={e=>{setYear(e.target.value);void load(e.target.value);}}>{(data?.schoolYears??[]).map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
      <label className="text-sm font-semibold">Semester<select className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2" value={semester} onChange={e=>{setSemester(e.target.value);void load(year,e.target.value);}}>{(data?.semesters??[]).map(x=><option key={x.id} value={x.id}>{term(x.type)}</option>)}</select></label>
    </div></section>
    {error&&<p role="alert" className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {loading?<p className="py-10 text-center text-sm text-[var(--text-soft)]">Memuat evaluasi akademik...</p>:!overall?
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center text-sm text-[var(--text-soft)]">Belum ada data penilaian yang dapat dievaluasi pada periode ini.</div>:<>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[['Rata-rata capaian',fmt(overall.average)+' / 100'],['Siswa dinilai',fmt(overall.studentCount)],['Kelas',fmt(overall.classCount)],['Entri nilai',fmt(overall.scoreCount)]].map(([label,value])=><div key={label} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4"><p className="text-xs text-[var(--text-soft)]">{label}</p><p className="mt-1 text-2xl font-bold">{value}</p></div>)}</div>
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3"><h2 className="font-bold">Perbandingan antarsemester</h2><div className="grid gap-3 sm:grid-cols-2">{(data?.semesterComparison??[]).map(x=><div key={x.semesterId} className="rounded-lg bg-[var(--surface-muted)] p-3"><p className="text-sm text-[var(--text-soft)]">Semester {term(x.type)}</p><p className="text-xl font-bold">{x.average===null?"Belum ada data":fmt(x.average)+" / 100"}</p><p className="text-xs text-[var(--text-soft)]">{fmt(x.studentCount)} siswa - {fmt(x.scoreCount)} entri nilai</p></div>)}</div></section>
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3"><h2 className="font-bold">Distribusi capaian penilaian</h2><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{[['Di bawah 60',overall.distribution.below60],['60-74',overall.distribution.from60to74],['75-89',overall.distribution.from75to89],['90-100',overall.distribution.atLeast90]].map(([label,value])=><div key={label} className="rounded-lg bg-[var(--surface-muted)] p-3"><p className="text-xs text-[var(--text-soft)]">{label}</p><p className="text-xl font-semibold">{fmt(Number(value))}</p><p className="text-xs text-[var(--text-soft)]">entri nilai</p></div>)}</div></section>
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3"><h2 className="font-bold">Capaian per kelas dan mata pelajaran</h2><div className="overflow-x-auto"><table className="w-full min-w-[720px] text-sm"><thead><tr className="border-b border-[var(--border)] text-left"><th className="p-2">Kelas</th><th className="p-2">Mata pelajaran</th><th className="p-2 text-right">Siswa dinilai</th><th className="p-2 text-right">Entri nilai</th><th className="p-2 text-right">Rata-rata</th><th className="p-2 text-right">Di bawah 60</th></tr></thead><tbody>{data?.subjects.map(r=><tr key={r.classId+'-'+r.subjectId} className="border-b border-[var(--border)] last:border-0"><td className="p-2 font-medium">{r.className}</td><td className="p-2">{r.subjectName}</td><td className="p-2 text-right tabular-nums">{fmt(r.studentCount)}</td><td className="p-2 text-right tabular-nums">{fmt(r.scoreCount)}</td><td className="p-2 text-right font-semibold tabular-nums">{fmt(r.average)}</td><td className="p-2 text-right tabular-nums">{fmt(r.below60)}</td></tr>)}</tbody></table></div>{!data?.subjects.length&&<p className="text-sm text-[var(--text-soft)]">Belum ada nilai yang sudah dikirim atau dikunci.</p>}</section>
      <p className="text-xs text-[var(--text-soft)]">Sumber: penilaian EduFlow berstatus terkirim atau dikunci. Nilai dinormalisasi terhadap nilai maksimum dan bobot penilaian. Data ini bukan hasil impor aplikasi e-Rapor resmi.</p>
    </>}
  </Container></main>;
}
