import type { AcademicCalendarEventType, SchoolYear } from '../../lib/api';
import { formatSchoolDate, getSchoolDateKey } from '../../lib/school-time';

export const eventTypes: Array<{
  value: AcademicCalendarEventType;
  label: string;
  blocksAgenda: boolean;
  color: string;
  dot: string;
}> = [
  {
    value: 'HOLIDAY',
    label: 'Libur',
    blocksAgenda: true,
    color:
      'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-200',
    dot: 'bg-rose-500',
  },
  {
    value: 'EXAM',
    label: 'Ujian / Asesmen',
    blocksAgenda: true,
    color:
      'border-violet-200 bg-violet-50 text-violet-800 dark:border-violet-900/70 dark:bg-violet-950/40 dark:text-violet-200',
    dot: 'bg-violet-500',
  },
  {
    value: 'SCHOOL_ACTIVITY',
    label: 'Kegiatan Sekolah',
    blocksAgenda: true,
    color:
      'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-900/70 dark:bg-sky-950/40 dark:text-sky-200',
    dot: 'bg-sky-500',
  },
  {
    value: 'NATIONAL_CEREMONY',
    label: 'Upacara Hari Nasional',
    blocksAgenda: false,
    color:
      'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/70 dark:bg-emerald-950/40 dark:text-emerald-200',
    dot: 'bg-emerald-500',
  },
  {
    value: 'NON_TEACHING_DAY',
    label: 'Hari Non-KBM',
    blocksAgenda: true,
    color:
      'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/70 dark:bg-amber-950/40 dark:text-amber-200',
    dot: 'bg-amber-500',
  },
  {
    value: 'OTHER',
    label: 'Lainnya',
    blocksAgenda: false,
    color:
      'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200',
    dot: 'bg-slate-500',
  },
];
export type DateMode = 'single' | 'range' | 'multiple';
export const weekdays = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
export const inputClass =
  'w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal text-slate-900 outline-none focus:border-brand-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100';
export const labelClass =
  'grid gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200';

export function dateInput(value: string) {
  return getSchoolDateKey(value);
}
export function isoDate(date: Date) {
  return getSchoolDateKey(date);
}

export function formatDate(value: string) {
  return formatSchoolDate(value.slice(0, 10));
}
export function formatMonth(date: Date) {
  return new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(date);
}
export function getCalendarMonths(schoolYear?: SchoolYear) {
  if (!schoolYear) return [];
  // Nama tahun ajaran menjadi acuan utama agar data startsAt lama/tidak konsisten
  // tidak membuat tahun ajaran 2026/2027 tampil mulai Juli 2025.
  const match = schoolYear.name.match(/(\d{4})\s*[/-]\s*(\d{4})/);
  const startsKey = getSchoolDateKey(schoolYear.startsAt);
  const [startsYear, startsMonth] = startsKey.split('-').map(Number);
  const firstYear = match
    ? Number(match[1])
    : startsMonth >= 7
      ? startsYear
      : startsYear - 1;
  return Array.from(
    { length: 12 },
    (_, index) => new Date(Date.UTC(firstYear, 6 + index, 1, 12))
  );
}
export function blankForm(date: string) {
  return {
    title: '',
    type: 'HOLIDAY' as AcademicCalendarEventType,
    startsAt: date,
    endsAt: date,
    description: '',
    blocksAgenda: true,
  };
}

export type ActivityForm = ReturnType<typeof blankForm>;
