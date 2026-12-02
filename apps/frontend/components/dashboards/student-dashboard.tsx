'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { api } from '../../lib/api';
import type { MyProfile } from '../../lib/api-types';
import { Badge } from '../ui/badge';
import { Card } from '../ui/card';
import { PageHeader } from '../ui/page-header';
import { LoadingState } from '../ui/loading';

type StudentQuiz = {
  id: string;
  title: string;
  available: boolean;
  latestAttempt?: { status: string; score?: number | null } | null;
  assessment: { class: { name: string }; subject: { name: string }; teacher: { name: string } };
};

export function StudentDashboard() {
  const [profile, setProfile] = useState<MyProfile | null>(null);
  const [quizzes, setQuizzes] = useState<StudentQuiz[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([api.getMyProfile(), api.getMyOnlineQuizzes()])
      .then(([profileResponse, quizResponse]) => {
        if (!active) return;
        setProfile(profileResponse.data);
        setQuizzes(quizResponse.data ?? []);
      })
      .catch((cause) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Data dashboard gagal dimuat.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const summary = useMemo(() => ({
    total: quizzes.length,
    ongoing: quizzes.filter((quiz) => quiz.latestAttempt?.status === 'IN_PROGRESS').length,
    completed: quizzes.filter((quiz) => quiz.latestAttempt?.status === 'SUBMITTED').length,
    pending: quizzes.filter((quiz) => !quiz.latestAttempt || quiz.latestAttempt.status === 'EXPIRED').length,
  }), [quizzes]);

  if (loading) return <LoadingState className="mt-5" label="Menyiapkan dashboard siswa..." />;

  return (
    <div className="space-y-5">
      <PageHeader description="Pantau aktivitas belajar, kuis, dan informasi akademik Anda." eyebrow="Portal Siswa" showBackLink={false} title="Dashboard Siswa" />
      {error ? <Card tone="danger"><p className="text-sm font-semibold">{error}</p><p className="mt-1 text-xs">Muat ulang halaman untuk mencoba kembali.</p></Card> : null}
      <Card className="overflow-hidden bg-gradient-to-br from-blue-700 to-indigo-800 text-white dark:from-blue-950 dark:to-indigo-950">
        <p className="text-xs font-bold uppercase tracking-wider text-blue-100">Selamat datang</p>
        <h2 className="mt-2 text-2xl font-black">{profile?.name ?? 'Siswa'}</h2>
        <p className="mt-1 text-sm text-blue-100">NIS / Username: {profile?.username ?? 'Belum tersedia'}</p>
        <div className="mt-4 flex flex-wrap gap-2"><Link href="/student/quizzes" className="inline-flex min-h-10 items-center rounded-xl bg-white px-4 text-sm font-black text-blue-800 transition hover:bg-blue-50">Buka Kuis Saya</Link><Link href="/student/rapor" className="inline-flex min-h-10 items-center rounded-xl border border-white/40 px-4 text-sm font-black text-white transition hover:bg-white/10">Lihat Rapor</Link></div>
      </Card>
      <section>
        <div className="mb-3 flex items-center justify-between gap-3"><h2 className="text-base font-black">Ringkasan Kuis</h2><Link href="/student/quizzes" className="text-xs font-bold text-blue-700 hover:underline dark:text-sky-300">Lihat semua</Link></div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <SummaryCard label="Total Kuis" value={summary.total} />
          <SummaryCard label="Belum Selesai" value={summary.pending} />
          <SummaryCard label="Sedang Dikerjakan" value={summary.ongoing} />
          <SummaryCard label="Sudah Dikumpulkan" value={summary.completed} />
        </div>
      </section>
      <section>
        <div className="mb-3 flex items-center justify-between gap-3"><h2 className="text-base font-black">Kuis Terbaru</h2><Badge>{quizzes.length} kuis</Badge></div>
        {quizzes.length ? <div className="space-y-3">{quizzes.slice(0, 3).map((quiz) => (
          <Card key={quiz.id}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0"><p className="text-xs font-bold text-blue-700 dark:text-sky-300">{quiz.assessment.class.name} - {quiz.assessment.subject.name}</p><h3 className="mt-1 font-black">{quiz.title}</h3><p className="mt-1 text-xs text-muted">Guru: {quiz.assessment.teacher.name}</p></div>
              <Badge>{quiz.latestAttempt?.status === 'IN_PROGRESS' ? 'Berlangsung' : quiz.latestAttempt?.status === 'SUBMITTED' ? 'Terkumpul' : quiz.available ? 'Tersedia' : 'Belum dibuka'}</Badge>
            </div>
          </Card>
        ))}</div> : <Card><p className="py-4 text-center text-sm text-muted">Belum ada kuis yang ditugaskan untuk akun Anda.</p></Card>}
      </section>
      <section>
        <h2 className="mb-3 text-base font-black">Layanan Siswa</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Link href="/student/quizzes" className="block"><Card className="h-full transition hover:border-blue-300 hover:shadow-md"><p className="text-sm font-black">Kuis Saya</p><p className="mt-1 text-xs leading-5 text-muted">Kerjakan kuis dari guru, lanjutkan percobaan, dan lihat status pengumpulan.</p></Card></Link>
          <Card className="h-full opacity-80"><p className="text-sm font-black">Jadwal & Agenda</p><p className="mt-1 text-xs leading-5 text-muted">Integrasi jadwal pelajaran dan agenda kelas akan ditambahkan pada tahap berikutnya.</p></Card>
          <Link href="/student/rapor" className="block"><Card className="h-full transition hover:border-blue-300 hover:shadow-md"><p className="text-sm font-black">Rapor & Hasil Belajar</p><p className="mt-1 text-xs leading-5 text-muted">Lihat nilai per mata pelajaran, presensi, capaian pembelajaran, dan ekstrakurikuler.</p></Card></Link>
          <Card className="h-full opacity-80"><p className="text-sm font-black">Pengumuman Sekolah</p><p className="mt-1 text-xs leading-5 text-muted">Informasi dan pengumuman sekolah akan diintegrasikan berikutnya.</p></Card>
        </div>
      </section>
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: number }) {
  return <Card className="p-3 sm:p-4"><p className="text-xs font-semibold leading-4 text-muted">{label}</p><p className="mt-2 text-2xl font-black tabular-nums">{value}</p></Card>;
}
