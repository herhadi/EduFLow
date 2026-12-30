import Link from 'next/link';
import { cn } from '../../lib/cn';

/**
 * Kartu prioritas dengan tema warna tertentu (misalnya emerald untuk operator).
 * Digunakan untuk menyorot tugas-tugas penting yang perlu segera ditindaklanjuti.
 *
 * @example
 * <PriorityCard
 *   label="Jadwal & Agenda"
 *   description="Pastikan jadwal tahun ajaran aktif sudah benar"
 *   href="/opsek/schedules"
 *   tone="emerald"
 * />
 */
export function PriorityCard({
  label,
  description,
  href,
  tone = 'emerald',
}: {
  label: string;
  description: string;
  href?: string;
  tone?: 'emerald' | 'blue' | 'amber';
}) {
  const toneClass = {
    emerald:
      'border-emerald-100 bg-white text-emerald-950 dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-50',
    blue: 'border-blue-100 bg-white text-blue-950 dark:border-blue-400/20 dark:bg-blue-400/10 dark:text-blue-50',
    amber:
      'border-amber-100 bg-white text-amber-950 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-50',
  }[tone];

  const content = (
    <>
      <p className="text-sm font-black">{label}</p>
      <p className="mt-2 text-sm leading-6 opacity-80">{description}</p>
      {href ? (
        <span className="mt-3 inline-flex text-xs font-black opacity-90">
          Buka
        </span>
      ) : null}
    </>
  );

  const hoverToneClass = {
    emerald: 'hover:border-emerald-300',
    blue: 'hover:border-blue-300',
    amber: 'hover:border-amber-300',
  }[tone];
  const className = cn('rounded-2xl border p-4', toneClass);

  return href ? (
    <Link
      className={cn(className, 'transition hover:-translate-y-0.5', hoverToneClass)}
      href={href}
    >
      {content}
    </Link>
  ) : (
    <div className={className}>{content}</div>
  );
}

/**
 * Kartu langkah/proses dengan nomor urut.
 * Digunakan untuk menampilkan alur kerja atau langkah-langkah yang harus diikuti.
 *
 * @example
 * <StepCard number="1" text="Salin master dari tahun berjalan" />
 */
export function StepCard({ number, text }: { number: string; text: string }) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4 dark:border-[var(--border)] dark:bg-[var(--surface-soft)]">
      <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-600 text-sm font-black text-white">
        {number}
      </span>
      <p className="mt-3 text-sm font-semibold leading-6 text-slate-900 dark:text-[var(--text)]">
        {text}
      </p>
    </div>
  );
}
