"use client";

import { getSchoolDateKey, getSchoolDayOfWeek } from "../../lib/school-time";

const WEEK_DAYS = [
  { value: 1, label: "Senin" },
  { value: 2, label: "Selasa" },
  { value: 3, label: "Rabu" },
  { value: 4, label: "Kamis" },
  { value: 5, label: "Jumat" },
  { value: 6, label: "Sabtu" },
];

type DayGroup = {
  id: string;
  startsAt: string;
  endsAt: string;
  periodNumbers: number[];
  subjectName: string;
  className: string;
  schedules: { room?: string | null }[];
};

type ScheduleDay = {
  dayOfWeek: number;
  label: string;
  groups: DayGroup[];
};

export function TeacherWeeklySchedule({ days }: { days: ScheduleDay[] }) {
  const today = getSchoolDateKey();
  const todayDay = getSchoolDayOfWeek(today);
  const weekDays = WEEK_DAYS.map((weekday) => ({
    dayOfWeek: weekday.value,
    label: weekday.label,
    groups: days.find((day) => day.dayOfWeek === weekday.value)?.groups ?? [],
  }));
  const totalSessions = weekDays.reduce((total, day) => total + day.groups.length, 0);

  return (
    <section className="mt-2 dark:border-[var(--border)]">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-base font-black text-slate-900 dark:text-[var(--text)]">Jadwal Mengajar Mingguan</h2><p className="mt-1 text-sm text-muted">Seluruh hari sekolah ditampilkan Senin–Sabtu, termasuk hari tanpa jadwal.</p></div><span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-black text-brand-700">{totalSessions} sesi</span></div>

      {weekDays.length ? (
        <div className="grid auto-rows-fr gap-4 md:grid-cols-2">
          {weekDays.map((day) => {
            const isToday = todayDay === day.dayOfWeek;
            return (
              <section
                key={day.dayOfWeek}
                className={
                  "flex flex-col overflow-hidden rounded-xl border dark:border-[var(--border)] " +
                  (isToday
                    ? "border-blue-300 bg-blue-50/50 dark:border-blue-800 dark:bg-blue-950/20"
                    : "border-slate-200 bg-white dark:bg-[var(--surface-solid)]")
                }
              >
                <div
                  className={
                    "flex items-center justify-between gap-2 px-3 py-2 " +
                    (isToday
                      ? "bg-blue-100/80 dark:bg-blue-900/40"
                      : "bg-slate-50 dark:bg-[var(--surface-soft)]")
                  }
                >
                  <h3 className="text-sm font-black text-slate-900 dark:text-[var(--text)]">
                    {day.label}
                  </h3>
                  <div className="flex items-center gap-2">
                    {isToday ? (
                      <span className="rounded-full bg-blue-600 px-2.5 py-1 text-[10px] font-black text-white">
                        Hari ini
                      </span>
                    ) : null}
                    <span className="text-xs font-semibold text-muted">
                      {day.groups.length} sesi
                    </span>
                  </div>
                </div>
                <div className="flex-1 overflow-x-auto">
                  <table className={"w-full min-w-[620px] border-collapse text-sm " + (day.groups.length === 0 ? "h-full" : "")}>
                    <thead className="bg-slate-50/70 text-[11px] font-bold uppercase tracking-wide text-muted dark:bg-[var(--surface-soft)]">
                      <tr>
                        <th className="w-32 px-3 py-2 text-left">Waktu</th>
                        <th className="w-32 px-3 py-2 text-left">Jam Pelajaran</th>
                        <th className="px-3 py-2 text-left">Mata Pelajaran</th>
                        <th className="w-28 px-3 py-2 text-left">Kelas</th>
                        <th className="w-24 px-3 py-2 text-left">Ruang</th>
                      </tr>
                    </thead>
                    <tbody>
                      {day.groups.map((group) => (
                        <tr key={group.id} className="border-t border-slate-100 dark:border-[var(--border)]">
                          <td className="whitespace-nowrap px-3 py-2.5 tabular-nums text-slate-700 dark:text-[var(--text)]">
                            {group.startsAt.slice(0, 5)}–{group.endsAt.slice(0, 5)}
                          </td>
                          <td className="px-3 py-2.5 text-muted">
                            {group.periodNumbers.length
                              ? "Ke-" + group.periodNumbers.join(", ")
                              : "Jam aktif"}
                          </td>
                          <td className="px-3 py-2.5 font-semibold text-slate-900 dark:text-[var(--text)]">
                            {group.subjectName}
                          </td>
                          <td className="px-3 py-2.5 text-slate-700 dark:text-[var(--text)]">
                            {group.className}
                          </td>
                          <td className="px-3 py-2.5 text-muted">
                            {group.schedules[0]?.room || "—"}
                          </td>
                        </tr>
                      ))}
                      {day.groups.length === 0 ? (
                        <tr className="h-full">
                          <td className="h-full px-3 py-5 text-center align-middle text-sm italic text-muted" colSpan={5}>
                            Tidak ada jadwal mengajar
                          </td>
                        </tr>
                      ) : null}
                    </tbody>
                  </table>
                </div>
              </section>
            );
          })}
        </div>
      ) : null}
    </section>
  );
}
