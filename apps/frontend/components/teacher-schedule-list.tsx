'use client';

import { compareSchoolClasses } from '@eduflow/shared';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { api, type Schedule } from '../lib/api';
import { formatSchoolDate, getSchoolDayOfWeek } from '../lib/school-time';
import { PrintPreview } from './print/print-preview';
import { TeacherWeeklySchedule } from './dashboards/teacher-weekly-schedule';

const days = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character] ?? character);
}

type TeachingScheduleGroup = {
  className: string;
  endsAt: string;
  id: string;
  periodNumbers: number[];
  schedules: Schedule[];
  startsAt: string;
  subjectName: string;
};

function canMergeSchedule(previous: TeachingScheduleGroup, schedule: Schedule) {
  const lastSchedule = previous.schedules[previous.schedules.length - 1];
  const lastPeriod = previous.periodNumbers[previous.periodNumbers.length - 1];
  const nextPeriod = schedule.timeSlot?.periodNumber;

  return (
    lastSchedule.classId === schedule.classId &&
    lastSchedule.subjectId === schedule.subjectId &&
    (lastSchedule.room ?? '') === (schedule.room ?? '') &&
    typeof lastPeriod === 'number' &&
    typeof nextPeriod === 'number' &&
    nextPeriod === lastPeriod + 1
  );
}

function groupTeachingSchedules(schedules: Schedule[]): TeachingScheduleGroup[] {
  return schedules.reduce<TeachingScheduleGroup[]>((groups, schedule) => {
    const latestGroup = groups[groups.length - 1];

    if (latestGroup && canMergeSchedule(latestGroup, schedule)) {
      latestGroup.endsAt = schedule.endsAt;
      latestGroup.periodNumbers.push(schedule.timeSlot?.periodNumber as number);
      latestGroup.schedules.push(schedule);
      return groups;
    }

    groups.push({
      className: schedule.class.name,
      endsAt: schedule.endsAt,
      id: schedule.id,
      periodNumbers: schedule.timeSlot?.periodNumber ? [schedule.timeSlot.periodNumber] : [],
      schedules: [schedule],
      startsAt: schedule.startsAt,
      subjectName: schedule.subject.name,
    });

    return groups;
  }, []);
}

function getPeriodLabel(group: TeachingScheduleGroup) {
  return group.periodNumbers.length ? `Jam ke-${group.periodNumbers.join(', ')}` : 'Jam aktif';
}

function getCurrentDayOfWeek() {
  const day = getSchoolDayOfWeek();

  return day === 0 ? 7 : day;
}

export function TeacherScheduleList() {
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [state, setState] = useState<'loading' | 'success' | 'error'>('loading');
  const [previewOpen, setPreviewOpen] = useState(false);
  const currentDayOfWeek = useMemo(() => getCurrentDayOfWeek(), []);

  useEffect(() => {
    api
      .getMySchedules()
      .then((response) => {
        setSchedules(response.data);
        setState('success');
      })
      .catch(() => setState('error'));
  }, []);

  const schedulesByDay = useMemo(
    () =>
      days.map((label, index) => ({
        dayOfWeek: index + 1,
        label,
        groups: groupTeachingSchedules(
          [...schedules]
            .filter((schedule) => schedule.dayOfWeek === index + 1)
            .sort(
              (first, second) =>
                first.startsAt.localeCompare(second.startsAt) ||
                compareSchoolClasses(first.class, second.class),
            ),
        ),
      })),
    [schedules],
  );
  const activeDays = schedulesByDay.filter((day) => day.groups.length > 0);

  function exportExcel() {
    const rows = [['Hari', 'Jam Mulai', 'Jam Selesai', 'Jam Pelajaran', 'Mata Pelajaran', 'Kelas', 'Ruang']];
    for (const day of schedulesByDay) {
      for (const group of day.groups) {
        rows.push([day.label, group.startsAt, group.endsAt, getPeriodLabel(group), group.subjectName, group.className, group.schedules[0]?.room ?? '-']);
      }
    }
    const csv = '\\uFEFF' + rows.map((row) => row.map((cell) => '"' + String(cell).replace(/"/g, '""') + '"').join(';')).join('\\r\\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'jadwal-mengajar.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  function exportPdf() {
    const rows = schedulesByDay.flatMap((day) => day.groups.map((group) =>
      '<tr><td>' + day.label + '</td><td>' + group.startsAt + '–' + group.endsAt + '</td><td>' + getPeriodLabel(group) + '</td><td>' + escapeHtml(group.subjectName) + '</td><td>' + escapeHtml(group.className) + '</td><td>' + escapeHtml(group.schedules[0]?.room ?? '-') + '</td></tr>',
    )).join('');
    const printWindow = window.open('', '_blank', 'width=900,height=700');
    if (!printWindow) {
      window.alert('Popup diblokir browser. Izinkan popup untuk mencetak jadwal ke PDF.');
      return;
    }
    printWindow.document.write('<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Jadwal Mengajar</title><style>body{font-family:Arial,sans-serif;color:#172033;padding:24px}h1{font-size:22px;margin-bottom:4px}p{color:#475569;font-size:12px;margin-top:0}.print-footer{position:fixed;left:0;bottom:0;color:#64748b;font-size:10px}table{width:100%;border-collapse:collapse;margin-top:20px;font-size:12px}th,td{border:1px solid #cbd5e1;padding:8px;text-align:left}th{background:#eff6ff}tr{break-inside:avoid}@media print{body{padding:0}}</style></head><body><h1>Jadwal Mengajar</h1><table><thead><tr><th>Hari</th><th>Waktu</th><th>Jam Pelajaran</th><th>Mata Pelajaran</th><th>Kelas</th><th>Ruang</th></tr></thead><tbody>' + rows + '</tbody></table><div class="print-footer">EduFlow · Dicetak ' + formatSchoolDate(new Date()) + '</div><script>window.onload=function(){window.print()}<\\/script></body></html>');
    printWindow.document.close();
  }

  if (state === 'loading') {
    return <p className="mt-6 rounded-2xl bg-blue-50 p-4 text-sm font-bold text-brand-700">Memuat jadwal Anda...</p>;
  }

  if (state === 'error') {
    return <p className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-bold text-amber-800">Jadwal pribadi gagal dimuat. Pastikan akun login sudah terhubung ke data guru.</p>;
  }

  return (
    <section className="mt-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 px-1 print:hidden">
        <p className="text-sm font-bold text-muted">Jadwal mengajar mingguan</p>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-black text-brand-700">{schedules.length} sesi</span>
          <button className="rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-bold text-white" disabled={!schedules.length} onClick={() => setPreviewOpen(true)} type="button">Preview &amp; Cetak</button>
        </div>
      </div>

      <TeacherWeeklySchedule days={schedulesByDay} />
      {previewOpen ? <PrintPreview title="Jadwal Mengajar Saya" pages={[<div key="teacher-schedule-preview"><h1 className="mb-4 text-xl font-black">Jadwal Mengajar Mingguan</h1>{activeDays.map((day) => <section className="mb-5" key={day.dayOfWeek}><h2 className="mb-2 border-b pb-1 text-sm font-black">{day.label}</h2><table className="w-full table-fixed border-collapse text-xs"><thead><tr><th className="border p-2 text-left">Waktu</th><th className="border p-2 text-left">Jam Pelajaran</th><th className="border p-2 text-left">Mata Pelajaran</th><th className="border p-2 text-left">Kelas</th><th className="border p-2 text-left">Ruang</th></tr></thead><tbody>{day.groups.map((group) => <tr key={group.id}><td className="break-words border p-2">{group.startsAt}-{group.endsAt}</td><td className="break-words border p-2">{getPeriodLabel(group)}</td><td className="break-words border p-2">{group.subjectName}</td><td className="break-words border p-2">{group.className}</td><td className="break-words border p-2">{group.schedules[0]?.room ?? '-'}</td></tr>)}</tbody></table></section>)}</div>]} paperSize="F4" paperId="teacher-weekly-schedule-preview" onClose={() => setPreviewOpen(false)} onDownloadExcel={exportExcel} /> : null}
    </section>
  );
}
