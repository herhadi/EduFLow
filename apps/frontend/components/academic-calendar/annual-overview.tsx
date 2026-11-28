'use client';

import type { AcademicCalendarEvent } from '../../lib/api';
import { eventTypes, formatMonth, isoDate, weekdays } from './shared';

type Props = {
  months: Date[];
  events: AcademicCalendarEvent[];
  schoolYearName?: string;
  monthIndex: number;
  selectedDate: string;
  onSelectMonth: (index: number) => void;
  onSelectDate: (date: string) => void;
};

export function AcademicCalendarAnnualOverview({
  months,
  events,
  schoolYearName,
  monthIndex,
  selectedDate,
  onSelectMonth,
  onSelectDate,
}: Props) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <div className="bg-gradient-to-r from-slate-50 via-white to-sky-50 px-4 py-4 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800 sm:px-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.16em] text-sky-700 dark:text-sky-300">
              Tinjauan Tahunan
            </p>
            <h2 className="mt-1 text-xl font-black text-slate-900 dark:text-slate-100">
              Kalender Pendidikan · 1 Tahun
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Ringkasan 12 bulan tahun ajaran Juli–Juni. Pilih bulan untuk
              membuka kalender detail.
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {schoolYearName ?? 'Tahun ajaran'}
          </span>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 sm:p-5 xl:grid-cols-4">
        {months.map((month, index) => {
          const monthStart = isoDate(month);
          const monthEnd = isoDate(
            new Date(
              Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0, 12)
            )
          );
          const monthDays = new Date(
            Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0, 12)
          ).getUTCDate();
          const monthOffset = new Date(
            Date.UTC(month.getUTCFullYear(), month.getUTCMonth(), 1, 12)
          ).getUTCDay();
          // Keep every annual mini-calendar at exactly six rows so all month cards align.
          const monthCells = Array.from(
            { length: 42 },
            (_, cell) => cell - monthOffset + 1
          );
          const monthEventCount = events.filter(
            (item) =>
              item.startsAt.slice(0, 10) <= monthEnd &&
              item.endsAt.slice(0, 10) >= monthStart
          ).length;
          return (
            <button
              aria-label={'Buka kalender ' + formatMonth(month)}
              aria-pressed={index === monthIndex}
              className={
                'min-w-0 rounded-2xl border p-3 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ' +
                (index === monthIndex
                  ? 'border-sky-400 bg-sky-50 ring-1 ring-sky-200 dark:border-sky-600 dark:bg-sky-950/40 dark:ring-sky-900'
                  : 'border-slate-200 bg-white hover:border-sky-300 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-slate-500')
              }
              key={monthStart}
              onClick={() => {
                onSelectMonth(index);
                onSelectDate('');
              }}
              type="button"
            >
              <span className="flex items-start justify-between gap-1">
                <span className="truncate text-sm font-black capitalize text-slate-900 dark:text-slate-100">
                  {formatMonth(month)}
                </span>
                <span className="shrink-0 rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-700 dark:text-slate-200">
                  {monthEventCount}
                </span>
              </span>
              <span className="mt-2 grid grid-cols-7 gap-y-1.5 text-center">
                {weekdays.map((day, weekdayIndex) => (
                  <span
                    className={
                      'text-[9px] font-bold ' +
                      (weekdayIndex === 0
                        ? 'text-rose-500'
                        : 'text-slate-400 dark:text-slate-500')
                    }
                    key={day}
                  >
                    {day.slice(0, 1)}
                  </span>
                ))}
                {monthCells.map((day, cellIndex) => {
                  if (day < 1 || day > monthDays)
                    return (
                      <span className="h-4 w-full" key={'blank-' + cellIndex} />
                    );
                  const date = isoDate(
                    new Date(
                      Date.UTC(
                        month.getUTCFullYear(),
                        month.getUTCMonth(),
                        day,
                        12
                      )
                    )
                  );
                  const isToday = date === isoDate(new Date());
                  const dayEvents = events.filter(
                    (item) =>
                      item.startsAt.slice(0, 10) <= date &&
                      item.endsAt.slice(0, 10) >= date
                  );
                  const hasActivity = dayEvents.length > 0;
                  const selectedEventType = dayEvents[0]
                    ? eventTypes.find(
                        (item) => item.value === dayEvents[0].type
                      )
                    : undefined;
                  const isSelected = date === selectedDate;
                  const showMarker = isSelected || hasActivity || isToday;
                  const markerColor = hasActivity
                    ? (selectedEventType?.dot ?? 'bg-sky-500') +
                      ' font-bold text-white'
                    : '';
                  const todayOutline = isToday
                    ? 'shadow-[inset_0_0_0_1.5px_#111827] dark:shadow-[inset_0_0_0_1.5px_#f8fafc]'
                    : '';
                  const selectedOutline =
                    isSelected && !isToday
                      ? 'ring-2 ring-slate-500 ring-offset-1 ring-offset-white dark:ring-slate-300 dark:ring-offset-slate-800'
                      : '';
                  return (
                    <span
                      className="flex h-4 w-full items-center justify-center"
                      key={date}
                    >
                      <span
                        className={
                          'flex h-4 w-4 shrink-0 items-center justify-center rounded text-[9px] leading-none ' +
                          (hasActivity
                            ? markerColor
                            : cellIndex % 7 === 0
                              ? 'text-rose-500 dark:text-rose-300'
                              : 'text-slate-600 dark:text-slate-300') +
                          ' ' +
                          todayOutline +
                          ' ' +
                          selectedOutline
                        }
                      >
                        {day}
                      </span>
                    </span>
                  );
                })}
              </span>
              <span className="mt-2 block text-[10px] text-slate-500 dark:text-slate-400">
                {monthEventCount} kegiatan
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
