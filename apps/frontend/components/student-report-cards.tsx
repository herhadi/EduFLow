"use client";
import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { Badge } from './ui/badge';
import { Card } from './ui/card';
import { LoadingState } from './ui/loading';

type Report = {
  student: { name: string; nis: string | null; academicStatus: string };
  reports: Array<{ enrollmentId: string; schoolYear: string; className: string; homeroomTeacher: string | null; semesters: Array<{
    semester: { id: string; type: string }; average: number | null;
    subjects: Array<{ subject: { id: string; name: string }; finalScore: number | null; componentCount: number; components: Array<{ title: string; type: string; score: number | null; maxScore: number; weight: number }> }>;
    attendance: { present: number; sick: number; excused: number; absent: number; total: number };
    learningRecords: Array<{ subject: string; date: string; objectives: string | null; outcome: string | null }>;
    extracurriculars: Array<{ name: string; category: string; present: number; sick: number; excused: number; absent: number }>;
  }> }>;
};
const fmt = (n: number | null) => n === null ? '—' : n.toLocaleString('id-ID', { maximumFractionDigits: 2 });
export function StudentReportCards() {
  const [report, setReport] = useState<Report | null>(null);
  const [period, setPeriod] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let live = true;
    api.getMyReportCards().then((res) => {
      if (!live) return;
      const value = res.data as Report;
      setReport(value);
      const first = value.reports[0]?.semesters[0];
      if (first) setPeriod(`${value.reports[0].enrollmentId}:${first.semester.id}`);
    }).catch((e) => { if (live) setError(e instanceof Error ? e.message : 'Gagal memuat rapor.'); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, []);
  if (loading) return <LoadingState className="mt-5" label="Memuat rapor..." />;
  if (error) return <Card tone="danger">{error}</Card>;
  if (!report) return null;
  const choices = report.reports.flatMap((r) => r.semesters.map((s) => ({ key: `${r.enrollmentId}:${s.semester.id}`, label: `${r.schoolYear} · ${s.semester.type === 'ODD' ? 'Ganjil' : 'Genap'} · ${r.className}` })));
  const active = report.reports.flatMap((r) => r.semesters.map((s) => ({ r, s }))).find(({ r, s }) => `${r.enrollmentId}:${s.semester.id}` === period);
  return <div className="mt-5 space-y-4">
    <Card><div className="flex items-center justify-between gap-3"><div><p className="text-xs text-muted">Identitas Siswa</p><h2 className="text-xl font-black">{report.student.name}</h2><p className="text-sm text-muted">NIS: {report.student.nis ?? '—'}</p></div><Badge>{report.student.academicStatus === 'ALUMNI' ? 'Alumni' : 'Siswa Aktif'}</Badge></div>
      <label htmlFor="rapor-period" className="mt-4 block text-xs font-bold text-muted">Tahun ajaran / semester</label>
      <select id="rapor-period" value={period} onChange={(e) => setPeriod(e.target.value)} className="mt-1 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white">{choices.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}</select>
    </Card>
    {!active ? <Card><p className="py-4 text-center text-sm text-muted">Belum ada riwayat rapor.</p></Card> : <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Metric label="Rata-rata" value={fmt(active.s.average)} />
        <Metric label="Mata Pelajaran" value={String(active.s.subjects.length)} />
        <Metric label="Hadir" value={String(active.s.attendance.present)} />
        <Metric label="Alpa" value={String(active.s.attendance.absent)} />
      </div>
      <Card><h3 className="font-black">Nilai Mata Pelajaran</h3>
        {active.s.subjects.length ? active.s.subjects.map((sub) => <details key={sub.subject.id} className="border-b border-slate-100 py-3 last:border-0 dark:border-slate-800"><summary className="flex cursor-pointer list-none justify-between gap-3 text-sm"><span className="font-semibold">{sub.subject.name} <span className="text-xs text-muted">({sub.componentCount})</span></span><strong>{fmt(sub.finalScore)}</strong></summary><div className="mt-2 space-y-1">{sub.components.map((c, i) => <div key={`${c.title}-${i}`} className="flex justify-between gap-3 text-xs text-muted"><span>{c.title} · {c.type.replaceAll('_', ' ')}</span><span>{c.score === null ? '—' : `${fmt(c.score)} / ${fmt(c.maxScore)}`} · bobot {fmt(c.weight)}</span></div>)}</div></details>) : <p className="py-4 text-sm text-muted">Belum ada nilai yang disubmit guru.</p>}
        <p className="mt-3 text-xs leading-5 text-muted">Nilai dihitung dari komponen berstatus Submit/Terkunci, dinormalisasi terhadap nilai maksimum dan menggunakan bobot penilaian guru. Draft tidak ditampilkan.</p>
      </Card>
      <Card><h3 className="font-black">Rekap Kehadiran</h3><div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">{[['Hadir', active.s.attendance.present], ['Sakit', active.s.attendance.sick], ['Izin', active.s.attendance.excused], ['Alpa', active.s.attendance.absent]].map(([label, n]) => <div key={String(label)} className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800"><p className="text-xs text-muted">{label}</p><p className="text-xl font-black">{n}</p></div>)}</div><p className="mt-2 text-xs text-muted">Total {active.s.attendance.total} presensi yang telah disubmit.</p></Card>
      <Card><h3 className="font-black">Capaian Pembelajaran</h3>{active.s.learningRecords.length ? active.s.learningRecords.map((l, i) => <div key={`${l.subject}-${i}`} className="mt-3 border-l-2 border-blue-500 pl-3"><p className="text-xs font-bold text-blue-700 dark:text-sky-300">{l.subject} · {new Date(l.date).toLocaleDateString('id-ID')}</p>{l.objectives ? <p className="mt-1 text-sm">Tujuan: {l.objectives}</p> : null}{l.outcome ? <p className="mt-1 text-sm">Capaian: {l.outcome}</p> : null}</div>) : <p className="mt-2 text-sm text-muted">Belum ada capaian dari jurnal guru yang disubmit.</p>}</Card>
      <Card><h3 className="font-black">Ekstrakurikuler</h3>{active.s.extracurriculars.length ? active.s.extracurriculars.map((x) => <div key={x.name} className="mt-3 flex flex-wrap justify-between gap-2 text-sm"><span>{x.name} <span className="text-xs text-muted">({x.category})</span></span><span className="text-xs text-muted">H {x.present} · S {x.sick} · I {x.excused} · A {x.absent}</span></div>) : <p className="mt-2 text-sm text-muted">Belum ada data ekstrakurikuler.</p>}</Card>
      <p className="px-1 text-xs text-muted">Wali kelas: {active.r.homeroomTeacher ?? 'Belum ditetapkan'}. Catatan naratif wali kelas dan cetak PDF akan ditambahkan pada tahap lanjutan.</p>
    </>}
  </div>;
}
function Metric({ label, value }: { label: string; value: string }) {
  return <Card className="p-3"><p className="text-xs text-muted">{label}</p><p className="mt-2 text-xl font-black tabular-nums">{value}</p></Card>;
}
