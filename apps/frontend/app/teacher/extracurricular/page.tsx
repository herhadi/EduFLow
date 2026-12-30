'use client';
import { useEffect, useMemo, useState } from 'react';
import { Container } from '../../../components/ui/container';
import { PageHeader } from '../../../components/ui/page-header';
import { api } from '../../../lib/api';
import type { ExtracurricularSession } from '../../../lib/api-modules/extracurricular-api';
import { formatSchoolDateTime, parseSchoolDateTimeLocal, schoolDateTimeLocalInput } from '../../../lib/school-time';
import { useAction } from '../../../lib/hooks';

type Status = 'PRESENT' | 'SICK' | 'EXCUSED' | 'ABSENT';
type Item = { id: string; studentId: string; status: Status; student: { id: string; name: string; nis?: string | null } };
const labels: Record<Status, string> = { PRESENT: 'Hadir', SICK: 'Sakit', EXCUSED: 'Izin', ABSENT: 'Alpa' };

export default function TeacherExtracurricularPage() {
  const [programs, setPrograms] = useState<Array<{ id: string; name: string; schoolYear?: { name: string } }>>([]);
  const [programId, setProgramId] = useState('');
  const [session, setSession] = useState<ExtracurricularSession | null>(null);
  const [startsAt, setStartsAt] = useState(() => schoolDateTimeLocalInput());
  const [location, setLocation] = useState('');
  const [activityNotes, setActivityNotes] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const { saving, error, notice, execute } = useAction();
  const [correctionMode, setCorrectionMode] = useState(false);
  const [correctionReason, setCorrectionReason] = useState('');
  const [correctionBaseline, setCorrectionBaseline] = useState<Record<string, Status>>({});

  useEffect(() => {
    void api.getMyPrograms().then((r) => {
      setPrograms(r.data);
      if (r.data[0]) setProgramId(r.data[0].id);
    }).catch(() => {
      // Error handling bisa ditambahkan jika perlu
    }).finally(() => {
      setLoading(false);
    });
  }, []);

  const visibleItems = useMemo(() => {
    const q = search.trim().toLocaleLowerCase('id-ID');
    return (session?.attendanceItems ?? []).filter(
      (i) => !q || i.student.name.toLocaleLowerCase('id-ID').includes(q) || (i.student.nis ?? '').toLocaleLowerCase('id-ID').includes(q)
    );
  }, [session, search]);

  const counts = useMemo(() => ({
    present: session?.attendanceItems.filter((i) => i.status === 'PRESENT').length ?? 0,
    sick: session?.attendanceItems.filter((i) => i.status === 'SICK').length ?? 0,
    excused: session?.attendanceItems.filter((i) => i.status === 'EXCUSED').length ?? 0,
    absent: session?.attendanceItems.filter((i) => i.status === 'ABSENT').length ?? 0,
  }), [session]);

  async function createSession() {
    await execute(async () => {
      const r = await api.createSession(programId, {
        startsAt: parseSchoolDateTimeLocal(startsAt).toISOString(),
        location,
        activityNotes,
      });
      setSession(r.data);
      return r;
    }, 'Sesi berhasil dibuat.');
  }

  function changeStatus(studentId: string, status: Status) {
    setSession((s) =>
      s
        ? {
            ...s,
            attendanceItems: s.attendanceItems.map((i) =>
              i.studentId === studentId ? { ...i, status } : i
            ),
          }
        : s
    );
  }

  async function save(submit = false) {
    if (!session) return;
    await execute(async () => {
      await api.saveAttendance(
        session.id,
        session.attendanceItems.map((i) => ({ studentId: i.studentId, status: i.status }))
      );
      if (submit) {
        const r = await api.submitExtracurricularAttendance(session.id);
        setSession(r.data);
        return r;
      }
    }, submit ? 'Presensi berhasil dikirim.' : 'Presensi berhasil disimpan.');
  }

  function beginCorrection() {
    if (!session) return;
    setCorrectionBaseline(Object.fromEntries(session.attendanceItems.map((i) => [i.studentId, i.status])));
    setCorrectionReason('');
    setCorrectionMode(true);
  }

  function cancelCorrection() {
    if (!session) return;
    setSession({
      ...session,
      attendanceItems: session.attendanceItems.map((i) => ({
        ...i,
        status: correctionBaseline[i.studentId] ?? i.status,
      })),
    });
    setCorrectionMode(false);
    setCorrectionReason('');
    setCorrectionBaseline({});
  }

  async function saveCorrection() {
    if (!session) return;
    await execute(async () => {
      const changed = session.attendanceItems.filter(
        (i) => correctionBaseline[i.studentId] !== undefined && correctionBaseline[i.studentId] !== i.status
      );
      if (!changed.length) {
        throw new Error('Belum ada status yang diubah.');
      }
      if (!correctionReason.trim()) {
        throw new Error('Alasan koreksi wajib diisi.');
      }
      const r = await api.submitCorrection(
        session.id,
        changed.map((i) => ({
          studentId: i.studentId,
          status: i.status,
          reason: correctionReason.trim(),
        }))
      );
      setSession(r.data);
      setCorrectionMode(false);
      setCorrectionReason('');
      setCorrectionBaseline({});
      return r;
    }, 'Koreksi presensi berhasil disimpan beserta riwayat perubahannya.');
  }

  return <main className="py-5 sm:py-6"><Container><PageHeader backHref="/teacher/dashboard" eyebrow="Guru · Ekstrakurikuler" title="Presensi Ekskul" description="Pilih kegiatan yang Anda bimbing. Anggota otomatis berstatus Hadir, seperti alur presensi KBM; ubah siswa yang Sakit, Izin, atau Alpa."/>
 <div className="mt-4 grid gap-3">{error?<p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm font-bold text-rose-800">{error}</p>:null}{notice?<p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm font-bold text-emerald-800">{notice}</p>:null}
 {!session?<section className="surface-card rounded-2xl p-4"><h2 className="text-lg font-black">Buat pertemuan</h2>{loading?<p className="mt-3 text-sm text-muted">Memuat ekskul bimbingan…</p>:programs.length===0?<p className="mt-3 text-sm text-muted">Belum ada program yang ditugaskan kepada Anda sebagai pembimbing.</p>:<><div className="mt-3 grid gap-2 sm:grid-cols-2"><label className="grid gap-1 text-sm font-bold">Program<select className="rounded-xl border p-3 dark:bg-[var(--surface-solid)]" value={programId} onChange={e=>setProgramId(e.target.value)}>{programs.map(p=><option key={p.id} value={p.id}>{p.name} · {p.schoolYear?.name??'Tahun ajaran'}</option>)}</select></label><label className="grid gap-1 text-sm font-bold">Tanggal/waktu<input type="datetime-local" className="rounded-xl border p-3 dark:bg-[var(--surface-solid)]" value={startsAt} onChange={e=>setStartsAt(e.target.value)}/></label><label className="grid gap-1 text-sm font-bold">Lokasi<input className="rounded-xl border p-3 dark:bg-[var(--surface-solid)]" value={location} onChange={e=>setLocation(e.target.value)} placeholder="Lokasi kegiatan"/></label><label className="grid gap-1 text-sm font-bold">Materi/kegiatan<input className="rounded-xl border p-3 dark:bg-[var(--surface-solid)]" value={activityNotes} onChange={e=>setActivityNotes(e.target.value)} placeholder="Materi latihan"/></label></div><button disabled={saving} onClick={createSession} className="mt-4 rounded-xl bg-brand-600 px-4 py-3 text-sm font-black text-white disabled:opacity-50">{saving?'Memproses…':'Buat sesi dan isi presensi'}</button></>}</section>
 :<section className="surface-card rounded-2xl p-4 sm:p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-black">{session.extracurricular.name}</h2><p className="text-sm text-muted">{formatSchoolDateTime(session.startsAt)} · {session.attendanceItems.length} anggota</p></div><button onClick={()=>setSession(null)} className="rounded-xl border px-3 py-2 text-sm font-bold">Kembali</button></div>
 <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">{Object.entries({Hadir:counts.present,Sakit:counts.sick,Izin:counts.excused,Alpa:counts.absent}).map(([k,v])=><div key={k} className="rounded-xl bg-slate-50 p-3 dark:bg-[var(--surface-soft)]"><p className="text-xl font-black">{v}</p><p className="text-xs font-bold">{k}</p></div>)}</div>
 <p className="mt-4 rounded-xl bg-blue-50 p-3 text-sm text-blue-900 dark:bg-blue-400/10 dark:text-blue-100">Semua anggota dimulai dengan status Hadir. Periksa dan ubah status yang tidak sesuai sebelum mengirim.</p>
 <label className="mt-4 grid gap-1 text-sm font-bold">Cari anggota (nama/NIS)<input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Ketik nama atau NIS siswa…" className="rounded-xl border p-3 font-normal dark:bg-[var(--surface-solid)]" /></label><p className="mt-2 text-xs text-muted">Menampilkan {visibleItems.length} dari {session.attendanceItems.length} anggota. Pencarian hanya menyaring tampilan, seluruh anggota tetap ikut disimpan.</p><div className="mt-3 divide-y">{visibleItems.map((i,n)=><div key={i.id} className="grid gap-2 py-2 sm:grid-cols-[1fr_150px] sm:items-center"><div><p className="text-sm font-bold">{n+1}. {i.student.name}</p><p className="text-xs text-muted">{i.student.nis?'NIS '+i.student.nis:'NIS tidak tersedia'}</p></div><select disabled={session.status!=='DRAFT'&&!correctionMode} className="rounded-xl border bg-white p-2 text-sm font-bold dark:bg-[var(--surface-solid)]" value={i.status} onChange={e=>changeStatus(i.studentId,e.target.value as Status)}>{Object.entries(labels).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></div>)}</div>
 {session.status==='DRAFT'?<div className="mt-5 flex flex-wrap gap-3"><button disabled={saving} onClick={()=>save()} className="rounded-xl border px-4 py-3 text-sm font-black">Simpan perubahan</button><button disabled={saving} onClick={()=>{if(confirm('Kirim presensi? Pastikan seluruh status anggota sudah diperiksa.'))void save(true)}} className="rounded-xl bg-brand-600 px-4 py-3 text-sm font-black text-white">{saving?'Memproses…':'Kirim presensi'}</button></div>:correctionMode?<div className="mt-5 grid gap-3 rounded-xl border border-amber-300 p-4"><label className="grid gap-1 text-sm font-bold">Alasan koreksi (berlaku untuk semua perubahan)<textarea value={correctionReason} onChange={e=>setCorrectionReason(e.target.value)} rows={3} maxLength={500} placeholder="Contoh: bukti izin diterima setelah presensi dikirim" className="rounded-xl border p-3 font-normal dark:bg-[var(--surface-solid)]"/></label><div className="flex flex-wrap gap-3"><button disabled={saving} onClick={cancelCorrection} className="rounded-xl border px-4 py-3 text-sm font-black">Batal</button><button disabled={saving} onClick={()=>void saveCorrection()} className="rounded-xl bg-amber-600 px-4 py-3 text-sm font-black text-white disabled:opacity-50">{saving?'Memproses…':'Simpan koreksi'}</button></div></div>:<div className="mt-4 flex flex-wrap items-center gap-3"><p className="rounded-xl bg-emerald-50 p-3 text-sm font-bold text-emerald-800">Presensi sudah dikirim.</p><button onClick={beginCorrection} className="rounded-xl border border-amber-400 px-4 py-3 text-sm font-black">Koreksi presensi</button></div>}</section>}
 </div></Container></main>
}
