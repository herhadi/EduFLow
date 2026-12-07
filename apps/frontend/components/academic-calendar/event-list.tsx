'use client';

import type { AcademicCalendarEvent } from '../../lib/api';
import { eventTypes, formatDate } from './shared';

type Props = {
  events: AcademicCalendarEvent[];
  readOnly?: boolean;
  schoolYearName?: string;
  onEdit: (event: AcademicCalendarEvent) => void;
  onDelete: (event: AcademicCalendarEvent) => void;
};

export function AcademicCalendarEventList({
  events,
  readOnly = false,
  schoolYearName,
  onEdit,
  onDelete,
}: Props) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.12em] text-brand-600">
            {schoolYearName ?? 'Tahun Ajaran'}
          </p>
          <h2 className="mt-1 text-xl font-black text-slate-900 dark:text-slate-100">
            Daftar Kegiatan Kaldik
          </h2>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          {events.length} kegiatan
        </span>
      </div>
      <div className="mt-3 grid gap-2 md:grid-cols-2 xl:grid-cols-3">
        {events.map((item) => {
          const type =
            eventTypes.find((entry) => entry.value === item.type) ??
            eventTypes[eventTypes.length - 1];
          return (
            <article
              className="flex min-w-0 items-start gap-2 rounded-lg border border-slate-200 bg-white p-2.5 dark:border-slate-700 dark:bg-slate-800"
              key={item.id}
            >
              <span className={'h-2 w-2 shrink-0 rounded-full ' + type.dot} />
              <button
                className="min-w-0 flex-1 text-left"
                onClick={() => !readOnly && onEdit(item)}
                type="button"
              >
                <span className="block break-words text-sm font-bold text-slate-900 dark:text-slate-100">
                  {item.title}
                </span>
                <span className="mt-0.5 block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {formatDate(item.startsAt)}
                  {item.startsAt.slice(0, 10) !== item.endsAt.slice(0, 10)
                    ? ' – ' + formatDate(item.endsAt)
                    : ''}
                </span>
                <span className="mt-0.5 block text-[10px] text-slate-500 dark:text-slate-400">
                  {type.label}
                </span>
                {item.description ? <span className="mt-1 block whitespace-pre-wrap text-xs leading-relaxed text-slate-600 dark:text-slate-300">{item.description}</span> : <span className="mt-1 block text-[10px] italic text-slate-400">Keterangan belum diisi</span>}
              </button>
              {!readOnly && <button
                aria-label={'Hapus kegiatan ' + item.title}
                className="rounded-md border border-red-700 bg-red-600 px-2 py-1 text-[10px] font-bold text-white hover:bg-red-700 dark:border-red-500 dark:bg-red-600 dark:text-white dark:hover:bg-red-500"
                onClick={() => onDelete(item)}
                type="button"
              >
                Hapus
              </button>}
            </article>
          );
        })}
        {!events.length && (
          <p className="rounded-xl border border-dashed border-slate-300 p-5 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
            Belum ada kegiatan Kaldik pada tahun ajaran ini.
          </p>
        )}
      </div>
    </section>
  );
}
