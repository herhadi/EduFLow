import { SchoolOverview } from './school-overview';
import { getRoleGreeting, type CurrentUser } from './dashboard-types';
import { RoleActionCard, RoleHero, RoleSection } from './role-dashboard-shared';
import { PriorityCard, StepCard } from '../ui/priority-card';

export function OperatorHome({ currentUser }: { currentUser: CurrentUser | null }) {
  const displayName = currentUser?.name ?? currentUser?.username ?? 'Operator';

  return (
    <>
      <RoleHero
        description="Kelola data akademik, susun jadwal, dan pastikan kebutuhan operasional sekolah siap digunakan."
        eyebrow="Operator Sekolah"
        title={`Selamat bekerja, ${displayName}${getRoleGreeting(currentUser?.roles)}`}
      />

      <SchoolOverview audience="operator" />

      <section className="mt-7 rounded-[2rem] border border-emerald-100 bg-emerald-50/70 p-5 shadow-sm dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:shadow-none">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-xl font-black tracking-tight text-emerald-950 dark:text-emerald-50">
              Prioritas Operasional
            </h2>
            <p className="mt-1 text-sm text-emerald-900/75 dark:text-emerald-100/75">
              Urutan cek harian agar jadwal, agenda, izin, dan data master siap dipakai guru.
            </p>
          </div>
          <span className="w-fit rounded-full bg-white px-3 py-1 text-xs font-black text-emerald-800 shadow-sm dark:bg-emerald-400/15 dark:text-emerald-100">
            Operator
          </span>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <PriorityCard
            description="Pastikan jadwal tahun ajaran aktif sudah benar dan agenda periode berjalan sudah dibuat."
            href="/opsek/schedules"
            label="Jadwal & Agenda"
            tone="emerald"
          />
          <PriorityCard
            description="Cek request izin/sakit yang menunggu tindakan operator atau wali kelas."
            href="/opsek/leave-requests"
            label="Izin/Sakit"
            tone="emerald"
          />
          <PriorityCard
            description="Lengkapi guru, mapel ampu, wali kelas, akun login, dan data siswa."
            href="/opsek/guru"
            label="Data Guru"
            tone="emerald"
          />
          <PriorityCard
            description="Cek tahun ajaran, rombel, mapel, jam pelajaran, dan Kaldik."
            href="/opsek/akademik"
            label="Master Akademik"
            tone="emerald"
          />
        </div>
      </section>

      <section className="mt-7 rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm dark:border-[var(--border)] dark:bg-[var(--surface-solid)] dark:shadow-none">
        <h2 className="text-xl font-black tracking-tight text-slate-900 dark:text-[var(--text)]">
          Alur Setup Tahun Ajaran
        </h2>
        <p className="mt-1 text-sm text-muted">
          Dipakai saat sekolah mulai menyiapkan tahun ajaran baru atau menyalin master lama.
        </p>
        <div className="mt-4 grid gap-3 md:grid-cols-5">
          <StepCard number="1" text="Salin master dari tahun berjalan ke tahun ajaran target." />
          <StepCard number="2" text="Periksa Kaldik, hari libur, dan tanggal efektif sekolah." />
          <StepCard number="3" text="Lengkapi guru, penugasan mapel, wali kelas, dan akun login." />
          <StepCard number="4" text="Susun jam pelajaran dan jadwal kelas tanpa bentrok." />
          <StepCard number="5" text="Generate agenda untuk rentang tanggal yang akan dipakai." />
        </div>
      </section>

      <RoleSection description="Akses pendukung ketika perlu melengkapi data atau menelusuri perubahan." title="Aksi Lanjutan">
        <RoleActionCard href="/opsek/import-data" label="Import Data" description="Upload data guru dan siswa dari file sekolah." />
        <RoleActionCard href="/opsek/audit" label="Audit Aktivitas" description="Telusuri perubahan data penting oleh operator." />
      </RoleSection>
    </>
  );
}
