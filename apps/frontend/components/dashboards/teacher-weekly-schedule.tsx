"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "../../lib/api";
import type { Schedule } from "../../lib/api-types";
import { getSchoolDateKey, getSchoolDayOfWeek } from "../../lib/school-time";

const WEEK_DAYS = [
  { value: 1, label: "Senin" },
  { value: 2, label: "Selasa" },
  { value: 3, label: "Rabu" },
  { value: 4, label: "Kamis" },
  { value: 5, label: "Jumat" },
  { value: 6, label: "Sabtu" },
];

export function TeacherWeeklySchedule() {
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [status, setStatus] = useState<"loading" | "success" | "error">(
    "loading",
  );
  const today = getSchoolDateKey();
  const todayDay = getSchoolDayOfWeek(today);

  useEffect(() => {
    let active = true;
    api
      .getMySchedules()
      .then((response) => {
        if (active) {
          setSchedules(response.data);
          setStatus("success");
        }
      })
      .catch(() => {
        if (active) setStatus("error");
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="mt-4 border-t border-slate-100 pt-3 dark:border-[var(--border)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-black text-slate-900 dark:text-[var(--text)]">
            Jadwal Mengajar Mingguan
          </h3>
          <p className="mt-1 text-sm text-muted">
            Jadwal rutin Senin–Sabtu. Hari ini diberi penanda.
          </p>
        </div>
        <Link
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-700 transition hover:border-brand-300 dark:border-[var(--border)] dark:bg-[var(--surface-solid)] dark:text-[var(--text)]"
          href="/teacher/schedules"
        >
          Lihat jadwal
        </Link>
      </div>

      {status === "loading" ? (
        <p className="mt-3 rounded-xl bg-slate-50 p-3 text-sm text-muted dark:bg-[var(--surface-soft)]">
          Memuat jadwal mingguan…
        </p>
      ) : null}
      {status === "error" ? (
        <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-100">
          Jadwal mingguan belum bisa dimuat.
        </p>
      ) : null}

      {status === "success" ? (
        <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200 dark:border-[var(--border)]">
          <table className="w-full min-w-[720px] border-collapse text-left text-sm">
            <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wide text-muted dark:bg-[var(--surface-soft)]">
              <tr>
                <th className="px-3 py-2.5">Hari</th>
                <th className="px-3 py-2.5">Waktu</th>
                <th className="px-3 py-2.5">Jam</th>
                <th className="px-3 py-2.5">Mata Pelajaran</th>
                <th className="px-3 py-2.5">Kelas</th>
                <th className="px-3 py-2.5">Ruang</th>
              </tr>
            </thead>
            {WEEK_DAYS.map((day) => {
              const items = schedules
                .filter((schedule) => schedule.dayOfWeek === day.value)
                .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
              const isToday = todayDay === day.value;
              const dayClass = isToday
                ? "bg-blue-50/80 dark:bg-blue-400/10"
                : "bg-white dark:bg-[var(--surface-solid)]";
              const labelClass = isToday
                ? "text-brand-700 dark:text-blue-100"
                : "text-slate-700 dark:text-[var(--text)]";

              return (
                <tbody key={day.value} className={dayClass}>
                  {items.length ? (
                    items.map((schedule, index) => (
                      <tr
                        key={schedule.id}
                        className="border-t border-slate-100 dark:border-[var(--border)]"
                      >
                        {index === 0 ? (
                          <td
                            rowSpan={items.length}
                            className={
                              "px-3 py-2.5 align-top font-bold " + labelClass
                            }
                          >
                            <span className="inline-flex items-center gap-1.5">
                              {day.label}
                              {isToday ? (
                                <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-black text-white">
                                  Hari ini
                                </span>
                              ) : null}
                            </span>
                          </td>
                        ) : null}
                        <td className="whitespace-nowrap px-3 py-2.5 tabular-nums text-slate-700 dark:text-[var(--text)]">
                          {schedule.startsAt.slice(0, 5)}–
                          {schedule.endsAt.slice(0, 5)}
                        </td>
                        <td className="px-3 py-2.5 text-muted">
                          {schedule.timeSlot?.periodNumber
                            ? "Ke-" + schedule.timeSlot.periodNumber
                            : "—"}
                        </td>
                        <td className="px-3 py-2.5 font-semibold text-slate-900 dark:text-[var(--text)]">
                          {schedule.subject.name}
                        </td>
                        <td className="px-3 py-2.5 text-slate-700 dark:text-[var(--text)]">
                          {schedule.class.name}
                        </td>
                        <td className="px-3 py-2.5 text-muted">
                          {schedule.room || "—"}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr className="border-t border-slate-100 dark:border-[var(--border)]">
                      <td className={"px-3 py-2.5 font-bold " + labelClass}>
                        <span className="inline-flex items-center gap-1.5">
                          {day.label}
                          {isToday ? (
                            <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-black text-white">
                              Hari ini
                            </span>
                          ) : null}
                        </span>
                      </td>
                      <td colSpan={5} className="px-3 py-2.5 text-muted">
                        Tidak ada jadwal mengajar
                      </td>
                    </tr>
                  )}
                </tbody>
              );
            })}
          </table>
        </div>
      ) : null}
    </section>
  );
}
