'use client';
import { useEffect, useState } from 'react';
import { Container } from '../../../components/ui/container';
import { PageHeader } from '../../../components/ui/page-header';
import { api } from '../../../lib/api';
import type { ApiResponse, AppUser, Student, Teacher, SchoolYear } from '../../../lib/api-types';
import type { ExtracurricularProgram } from '../../../lib/api-modules/extracurricular-api';
import { formatSchoolDate } from '../../../lib/school-time';
import { useAction } from '../../../lib/hooks';

type Member = { id: string; enrollmentType: 'MANDATORY' | 'VOLUNTARY'; student: { id: string; name: string; nis?: string | null; enrollments?: Array<{ class?: { name: string; grade?: string | null } }> } };

export default function OpsekExtracurricularPage() {
  const [years, setYears] = useState<SchoolYear[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [programs, setPrograms] = useState<ExtracurricularProgram[]>([]);
  const [yearId, setYearId] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('LAINNYA');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [scheduleNotes, setScheduleNotes] = useState('');
  const [code, setCode] = useState('');
  const [policy, setPolicy] = useState<'OPTIONAL' | 'MANDATORY_GRADE'>('OPTIONAL');
  const [selectedProgram, setSelectedProgram] = useState('');
  const [advisorIds, setAdvisorIds] = useState<string[]>([]);
  const [studentIds, setStudentIds] = useState<string[]>([]);
  const [studentSearch, setStudentSearch] = useState('');
  const [editName, setEditName] = useState('');
  const [members, setMembers] = useState<Member[]>([]);
  const [report, setReport] = useState<Array<{ sessionId: string; programName: string; startsAt: string; total: number; present: number; sick: number; excused: number; absent: number }>>([]);
  const [loading, setLoading] = useState(true);
  const { saving, error, notice, execute } = useAction();

  async function load(filterYearId = yearId) {
    setLoading(true);
    try {
      const [y, t, s, p] = await Promise.all([
        api.getSchoolYears(),
        api.getTeachers(),
        api.getStudents(),
        api.getPrograms(filterYearId || undefined),
      ]);
      setYears(y.data);
      setTeachers(t.data.filter((x) => x.isActive));
      setStudents(s.data.filter((x) => x.isActive !== false));
      setPrograms(p.data);
      if (!yearId && y.data[0]) setYearId(y.data[0].id);
      setSelectedProgram((previous) =>
        p.data.some((program) => program.id === previous) ? previous : (p.data[0]?.id ?? ''),
      );
      const rep = await api.getExtracurricularReports();
      setReport(rep.data);
    } catch (e) {
      // Error akan ditangani oleh useAction jika diperlukan
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  useEffect(() => {
    if (yearId) void load(yearId);
  }, [yearId]);

  const current = programs.find((p) => p.id === selectedProgram);

  useEffect(() => {
    setAdvisorIds(current?.advisors.map((a) => a.teacher.id) ?? []);
    setStudentIds([]);
    setEditName(current?.name ?? '');
    if (current) {
      void api
        .getProgramMembers(current.id)
        .then((r) => setMembers(r.data))
        .catch(() => setMembers([]));
    }
  }, [selectedProgram]);

  async function create() {
    await execute(
      async () => {
        const r = await api.createProgram({
          schoolYearId: yearId,
          name,
          code,
          category,
          description,
          location,
          scheduleNotes,
          participationPolicy: policy,
          mandatoryGrades: policy === 'MANDATORY_GRADE' ? [7] : [],
        });
        setSelectedProgram(r.data.id);
        setName('');
        setCode('');
        setDescription('');
        setLocation('');
        setScheduleNotes('');
      },
      'Program ekskul berhasil dibuat.',
    );
    await load();
  }

  async function saveAdvisors() {
    if (!current) return;
    await execute(
      () => api.updateProgramAdvisors(current.id, advisorIds),
      'Pembimbing berhasil diperbarui.',
    );
    await load();
  }

  async function syncMandatory() {
    if (!current) return;
    await execute(
      () => api.syncMandatoryMembers(current.id),
      'Sinkronisasi anggota wajib kelas VII selesai.',
    );
    await load();
  }

  async function updateProgram() {
    if (!current || !editName.trim()) return;
    await execute(
      () => api.updateProgram(current.id, { name: editName }),
      'Nama program berhasil diperbarui.',
    );
    await load();
  }

  async function archive() {
    if (!current || !confirm('Arsipkan program ' + current.name + '? Riwayat akan tetap disimpan.')) return;
    await execute(() => api.archiveProgram(current.id), 'Program diarsipkan.');
    await load();
  }

  async function saveMembers() {
    if (!current) return;
    await execute(
      () =>
        api.addProgramMembers(
          current.id,
          studentIds.map((studentId) => ({
            studentId,
            enrollmentType: policy === 'MANDATORY_GRADE' ? 'MANDATORY' : 'VOLUNTARY',
          })),
        ),
      'Anggota berhasil ditambahkan.',
    );
    await load();
  }
 return <main className="py-8 sm:py-10"><Container><PageHeader eyebrow="Operator sekolah" title="Ekstrakurikuler" description="Kelola program per tahun ajaran, tetapkan guru pembimbing, dan tambahkan anggota. Penugasan pembimbing tidak bergantung pada mata pelajaran."/>
 <div className="mt-6 grid gap-4">{error?<div role="alert" className="rounded-xl bg-rose-50 p-3 text-sm font-bold text-rose-800"><p>{error}</p><button type="button" disabled={loading||saving} onClick={()=>void load()} className="mt-2 rounded-lg border border-rose-300 px-3 py-2 text-xs font-black disabled:opacity-50">Coba muat ulang</button></div>:null}{notice?<p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm font-bold text-emerald-800">{notice}</p>:null}
 <section className="surface-card rounded-2xl p-5"><h2 className="text-lg font-black">Tambah program</h2><div className="mt-4 grid gap-3 sm:grid-cols-2"><label className="grid gap-1 text-sm font-bold">Tahun ajaran<select className="rounded-xl border p-3 dark:bg-[var(--surface-solid)]" value={yearId} onChange={e=>setYearId(e.target.value)}>{years.map(y=><option key={y.id} value={y.id}>{y.name}</option>)}</select></label><label className="grid gap-1 text-sm font-bold">Nama ekskul<input className="rounded-xl border p-3 dark:bg-[var(--surface-solid)]" value={name} onChange={e=>setName(e.target.value)} placeholder="Contoh: Pramuka"/></label><label className="grid gap-1 text-sm font-bold">Kategori<select className="rounded-xl border p-3 dark:bg-[var(--surface-solid)]" value={category} onChange={e=>setCategory(e.target.value)}>{['PRAMUKA','OLAHRAGA','SENI','SAINS','KEAGAMAAN','LAINNYA'].map(v=><option key={v}>{v}</option>)}</select></label><label className="grid gap-1 text-sm font-bold">Kepesertaan<select className="rounded-xl border p-3 dark:bg-[var(--surface-solid)]" value={policy} onChange={e=>setPolicy(e.target.value as typeof policy)}><option value="OPTIONAL">Pilihan / sukarela</option><option value="MANDATORY_GRADE">Wajib berdasarkan tingkat (kelas VII)</option></select></label></div><button disabled={saving||!name.trim()||!yearId} onClick={create} className="mt-4 rounded-xl bg-brand-600 px-4 py-3 text-sm font-black text-white disabled:opacity-50">Tambah ekskul</button></section>
 <section className="surface-card rounded-2xl p-5"><h2 className="text-lg font-black">Pembimbing dan anggota</h2>{loading?<p className="mt-3 text-sm text-muted">Memuat data…</p>:programs.length===0?<p className="mt-3 text-sm text-muted">Belum ada program. Buat program terlebih dahulu.</p>:<><label className="mt-4 grid gap-1 text-sm font-bold">Pilih program<select className="rounded-xl border p-3 dark:bg-[var(--surface-solid)]" value={selectedProgram} onChange={e=>setSelectedProgram(e.target.value)}>{programs.map(p=><option key={p.id} value={p.id}>{p.name} · {p.schoolYear.name}</option>)}</select></label>
 <div className="mt-5 grid gap-5 md:grid-cols-2"><div><h3 className="font-black">Guru pembimbing</h3><div className="mt-2 max-h-64 space-y-2 overflow-auto rounded-xl border p-3">{teachers.map(t=><label key={t.id} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={advisorIds.includes(t.id)} onChange={e=>setAdvisorIds(v=>e.target.checked?[...v,t.id]:v.filter(id=>id!==t.id))}/>{t.name}</label>)}</div><button disabled={saving} onClick={saveAdvisors} className="mt-3 rounded-xl border px-3 py-2 text-sm font-black">Simpan pembimbing</button></div>
 <div><h3 className="font-black">Tambahkan anggota</h3><p className="mt-1 text-xs text-muted">Pilih siswa aktif. Sinkronisasi hanya menggunakan tingkat kelas tervalidasi (7/VII); data tingkat yang kosong atau tidak dikenal tidak ditebak.</p>{current?.category==='PRAMUKA'&&current?.participationPolicy==='MANDATORY_GRADE'&&current?.mandatoryGrades.includes(7)?<button disabled={saving} onClick={syncMandatory} className="mt-2 rounded-xl border px-3 py-2 text-sm font-bold">Sinkronkan anggota wajib kelas VII</button>:null}<input aria-label="Cari siswa" value={studentSearch} onChange={e=>setStudentSearch(e.target.value)} placeholder="Cari nama atau NIS…" className="mt-3 w-full rounded-xl border p-3 text-sm dark:bg-[var(--surface-solid)]"/><div className="mt-2 max-h-64 space-y-2 overflow-auto rounded-xl border p-3">{students.filter(s=>{const q=studentSearch.trim().toLocaleLowerCase('id-ID');return !q||s.name.toLocaleLowerCase('id-ID').includes(q)||(s.nis??'').toLocaleLowerCase('id-ID').includes(q)}).map(s=><label key={s.id} className="flex items-start gap-2 text-sm"><input type="checkbox" checked={studentIds.includes(s.id)} onChange={e=>setStudentIds(v=>e.target.checked?[...v,s.id]:v.filter(id=>id!==s.id))}/><span>{s.name}<span className="block text-xs text-muted">{s.nis?'NIS '+s.nis:''} {s.enrollments?.find(en=>en.isActive)?.class?.name??''}</span></span></label>)}</div><button disabled={saving||!studentIds.length} onClick={saveMembers} className="mt-3 rounded-xl bg-brand-600 px-3 py-2 text-sm font-black text-white disabled:opacity-50">Tambahkan {studentIds.length} siswa</button></div></div>
 <div className="mt-5 grid gap-3 rounded-xl bg-slate-50 p-3 text-sm dark:bg-[var(--surface-soft)]"><div><strong>{current?.name}</strong> · {current?._count.enrollments ?? 0} anggota · {current?._count.sessions ?? 0} pertemuan · Pembimbing: {current?.advisors.map(a=>a.teacher.name).join(', ')||'Belum ditetapkan'}</div><div className="flex flex-wrap gap-2"><input aria-label="Ubah nama program" value={editName} onChange={e=>setEditName(e.target.value)} className="min-w-0 flex-1 rounded-xl border p-2 dark:bg-[var(--surface-solid)]"/><button disabled={saving||!editName.trim()} onClick={updateProgram} className="rounded-xl border px-3 py-2 text-xs font-bold">Simpan nama</button><button disabled={saving} onClick={archive} className="rounded-xl border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700">Arsipkan program</button></div></div></>}</section><section className="surface-card rounded-2xl p-5"><h2 className="text-lg font-black">Rekap presensi terkirim</h2>{report.length===0?<p className="mt-2 text-sm text-muted">Belum ada presensi terkirim.</p>:<div className="mt-3 overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm"><thead><tr className="border-b text-xs text-muted"><th className="p-2">Tanggal</th><th className="p-2">Ekskul</th><th className="p-2">Anggota</th><th className="p-2">Hadir</th><th className="p-2">Sakit</th><th className="p-2">Izin</th><th className="p-2">Alpa</th></tr></thead><tbody>{report.map(row=><tr key={row.sessionId} className="border-b"><td className="p-2">{formatSchoolDate(row.startsAt)}</td><td className="p-2 font-bold">{row.programName}</td><td className="p-2">{row.total}</td><td className="p-2">{row.present}</td><td className="p-2">{row.sick}</td><td className="p-2">{row.excused}</td><td className="p-2">{row.absent}</td></tr>)}</tbody></table></div>}</section></div></Container></main>
}
