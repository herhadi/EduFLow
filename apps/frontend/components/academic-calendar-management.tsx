'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  api,
  type AcademicCalendarEvent,
  type AcademicCalendarEventType,
  type SchoolYear,
} from '../lib/api';
import { getUpcomingSchoolYear } from '../lib/school-year';
import { useToast } from './ui/toast';
import { getSchoolDateKey } from '../lib/school-time';

import {
  blankForm,
  eventTypes,
  formatDate,
  formatMonth,
  getCalendarMonths,
  inputClass,
  isoDate,
  labelClass,
  weekdays,
  type DateMode,
} from './academic-calendar/shared';
import { AcademicCalendarAnnualOverview } from './academic-calendar/annual-overview';
import { AcademicCalendarEventList } from './academic-calendar/event-list';
import { AcademicCalendarActivityDialog } from './academic-calendar/activity-dialog';
import { AcademicCalendarWeekManager } from './academic-calendar/week-manager';

export function AcademicCalendarManagement({ readOnly = false }: { readOnly?: boolean }) {
  const toast = useToast();
  const [schoolYears, setSchoolYears] = useState<SchoolYear[]>([]);
  const [events, setEvents] = useState<AcademicCalendarEvent[]>([]);
  const [schoolYearId, setSchoolYearId] = useState('');
  const [selectedDate, setSelectedDate] = useState(isoDate(new Date()));
  const [monthIndex, setMonthIndex] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dateMode, setDateMode] = useState<DateMode>('single');
  const [multipleDates, setMultipleDates] = useState<string[]>([
    isoDate(new Date()),
  ]);
  const [editingEvent, setEditingEvent] =
    useState<AcademicCalendarEvent | null>(null);
  const [saving, setSaving] = useState(false);
  const [savingAssembly, setSavingAssembly] = useState(false);
  const [assembly, setAssembly] = useState({
    enabled: false,
    startsAt: '06:50',
    endsAt: '07:10',
  });
  const [form, setForm] = useState(blankForm(isoDate(new Date())));

  const selectedSchoolYear = useMemo(
    () => schoolYears.find((year) => year.id === schoolYearId),
    [schoolYears, schoolYearId]
  );
  const months = useMemo(
    () => getCalendarMonths(selectedSchoolYear),
    [selectedSchoolYear]
  );
  const activeMonth = months[monthIndex];
  const selectedEvents = events.filter(
    (item) =>
      item.startsAt.slice(0, 10) <= selectedDate &&
      item.endsAt.slice(0, 10) >= selectedDate
  );

  async function loadYears() {
    try {
      const response = await api.getSchoolYears();
      setSchoolYears(response.data);
      setSchoolYearId(
        (current) =>
          current ||
          getUpcomingSchoolYear(response.data)?.id ||
          response.data[0]?.id ||
          ''
      );
    } catch {
      toast.error('Tahun ajaran gagal dimuat.', 'Kaldik');
    }
  }
  async function loadEvents(id: string) {
    if (!id) return;
    try {
      const response = await api.getAcademicCalendarEvents(id);
      setEvents(response.data);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Kegiatan Kaldik gagal dimuat.',
        'Kaldik'
      );
    }
  }
  useEffect(() => {
    void loadYears();
  }, []);
  useEffect(() => {
    void loadEvents(schoolYearId);
  }, [schoolYearId]);
  useEffect(() => {
    if (!selectedSchoolYear) return;
    setAssembly({
      enabled: selectedSchoolYear.morningAssemblyEnabled ?? false,
      startsAt: selectedSchoolYear.morningAssemblyStartsAt ?? '06:50',
      endsAt: selectedSchoolYear.morningAssemblyEndsAt ?? '07:10',
    });
    const allMonths = getCalendarMonths(selectedSchoolYear);
    const today = new Date();
    const todayMonth = getSchoolDateKey(today).slice(0, 7);
    const todayIndex = allMonths.findIndex(
      (month) => getSchoolDateKey(month).slice(0, 7) === todayMonth
    );
    setMonthIndex(todayIndex >= 0 ? todayIndex : 0);
    setSelectedDate(
      todayIndex >= 0 ? isoDate(today) : isoDate(allMonths[0] || today)
    );
  }, [selectedSchoolYear]);

  async function saveAssembly(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!schoolYearId) return;
    setSavingAssembly(true);
    try {
      const response = await api.updateMorningAssemblySettings(
        schoolYearId,
        assembly
      );
      setSchoolYears((current) =>
        current.map((year) => (year.id === schoolYearId ? response.data : year))
      );
      toast.success(
        response.message ?? 'Pengaturan apel pagi disimpan.',
        'Apel Pagi'
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Pengaturan apel pagi gagal disimpan.',
        'Apel Pagi'
      );
    } finally {
      setSavingAssembly(false);
    }
  }

  function openCreate(date: string) {
    setSelectedDate(date);
    setEditingEvent(null);
    setDateMode('single');
    setMultipleDates([date]);
    setForm(blankForm(date));
    setDialogOpen(true);
  }
  function openEdit(item: AcademicCalendarEvent) {
    setSelectedDate(item.startsAt.slice(0, 10));
    setEditingEvent(item);
    setDateMode(
      item.startsAt.slice(0, 10) === item.endsAt.slice(0, 10)
        ? 'single'
        : 'range'
    );
    setMultipleDates([item.startsAt.slice(0, 10)]);
    setForm({
      title: item.title,
      type: item.type,
      startsAt: item.startsAt.slice(0, 10),
      endsAt: item.endsAt.slice(0, 10),
      description: item.description ?? '',
      blocksAgenda: item.blocksAgenda,
    });
    setDialogOpen(true);
  }
  async function submitActivity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      !schoolYearId ||
      !form.title.trim() ||
      !form.startsAt ||
      (dateMode === 'range' && !form.endsAt) ||
      (dateMode === 'multiple' && !multipleDates.some(Boolean))
    ) {
      toast.warning(
        'Lengkapi nama kegiatan dan tanggal pelaksanaan.',
        'Kaldik'
      );
      return;
    }
    if (dateMode === 'range' && form.endsAt < form.startsAt) {
      toast.warning(
        'Tanggal akhir tidak boleh lebih awal dari tanggal mulai.',
        'Kaldik'
      );
      return;
    }
    setSaving(true);
    try {
      const common = {
        schoolYearId,
        title: form.title.trim(),
        type: form.type,
        description: form.description.trim() || undefined,
        blocksAgenda:
          form.type === 'NATIONAL_CEREMONY' ? false : form.blocksAgenda,
      };
      if (editingEvent) {
        const response = await api.updateAcademicCalendarEvent(
          editingEvent.id,
          {
            title: common.title,
            type: common.type,
            description: common.description,
            blocksAgenda: common.blocksAgenda,
            startsAt: form.startsAt,
            endsAt: dateMode === 'single' ? form.startsAt : form.endsAt,
          }
        );
        setEvents((current) =>
          current
            .map((item) => (item.id === editingEvent.id ? response.data : item))
            .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
        );
        toast.success(
          response.message ?? 'Kegiatan Kaldik diperbarui.',
          'Kaldik'
        );
      } else if (dateMode === 'multiple') {
        const dates = [...new Set(multipleDates.filter(Boolean))].sort();
        const created: AcademicCalendarEvent[] = [];
        for (const date of dates) {
          const response = await api.createAcademicCalendarEvent({
            ...common,
            startsAt: date,
            endsAt: date,
          });
          created.push(response.data);
        }
        setEvents((current) =>
          [...current, ...created].sort((a, b) =>
            a.startsAt.localeCompare(b.startsAt)
          )
        );
        toast.success(
          String(created.length) + ' tanggal kegiatan berhasil disimpan.',
          'Kaldik'
        );
      } else {
        const response = await api.createAcademicCalendarEvent({
          ...common,
          startsAt: form.startsAt,
          endsAt: dateMode === 'single' ? form.startsAt : form.endsAt,
        });
        setEvents((current) =>
          [...current, response.data].sort((a, b) =>
            a.startsAt.localeCompare(b.startsAt)
          )
        );
        toast.success(
          response.message ?? 'Kegiatan Kaldik ditambahkan.',
          'Kaldik'
        );
      }
      setDialogOpen(false);
      setEditingEvent(null);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Kegiatan Kaldik gagal disimpan.',
        'Kaldik'
      );
      void loadEvents(schoolYearId);
    } finally {
      setSaving(false);
    }
  }
  async function deleteActivity(item: AcademicCalendarEvent) {
    if (!window.confirm('Hapus kegiatan Kaldik "' + item.title + '"?')) return;
    setDialogOpen(false);
    try {
      const response = await api.deleteAcademicCalendarEvent(item.id);
      setEvents((current) => current.filter((entry) => entry.id !== item.id));
      toast.success(response.message ?? 'Kegiatan Kaldik dihapus.', 'Kaldik');
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Kegiatan Kaldik gagal dihapus.',
        'Kaldik'
      );
    }
  }
  function todayAction() {
    const today = new Date();
    const todayMonth = getSchoolDateKey(today).slice(0, 7);
    const index = months.findIndex(
      (month) => getSchoolDateKey(month).slice(0, 7) === todayMonth
    );
    if (index < 0) {
      toast.warning(
        'Hari ini berada di luar rentang tahun ajaran yang dipilih.',
        'Kaldik'
      );
      return;
    }
    setMonthIndex(index);
    setSelectedDate(isoDate(today));
  }

  const offset = activeMonth
    ? new Date(
        Date.UTC(activeMonth.getUTCFullYear(), activeMonth.getUTCMonth(), 1, 12)
      ).getUTCDay()
    : 0;
  const days = activeMonth
    ? new Date(
        Date.UTC(
          activeMonth.getUTCFullYear(),
          activeMonth.getUTCMonth() + 1,
          0,
          12
        )
      ).getUTCDate()
    : 0;
  const cells = Array.from(
    { length: Math.ceil((offset + days) / 7) * 7 },
    (_, index) => index - offset + 1
  );

  return (
    <div className="mt-6 space-y-5">
      <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <header className="bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-900 px-5 py-6 text-white sm:px-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.16em] text-sky-200">
                {readOnly ? 'Kalender Sekolah' : 'Master Kaldik'}
              </p>
              <h2 className="mt-2 text-2xl font-black sm:text-3xl">
                Kalender Pendidikan
              </h2>
              <p className="mt-2 text-sm leading-6 text-blue-100">
                {readOnly
                  ? 'Lihat kalender pendidikan, hari efektif, libur, dan kegiatan sekolah.'
                  : 'Klik tanggal untuk menambah kegiatan. Rentang tanggal memudahkan input libur beberapa hari.'}
              </p>
            </div>
            {!readOnly && <button
              className="rounded-xl !bg-white px-4 py-2.5 text-sm font-black !text-slate-950 shadow-sm transition hover:!bg-sky-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-blue-950 dark:!bg-white dark:!text-slate-950 dark:hover:!bg-sky-100"
              disabled={!selectedDate}
              onClick={() => openCreate(selectedDate)}
              type="button"
            >
              + Tambah Kegiatan
            </button>}
          </div>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <label className="grid max-w-sm gap-1 text-sm font-semibold text-blue-100">
              Tahun ajaran
              <select
                className="rounded-xl border border-white/20 bg-white/10 px-3 py-2.5 text-sm text-white outline-none"
                onChange={(event) => setSchoolYearId(event.target.value)}
                value={schoolYearId}
              >
                {schoolYears.map((year) => (
                  <option
                    className="bg-slate-900 text-white"
                    key={year.id}
                    value={year.id}
                  >
                    {year.name}
                  </option>
                ))}
              </select>
            </label>
            <span className="rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-sm font-bold">
              {selectedSchoolYear?.name ?? 'Pilih tahun ajaran'} · Juli–Juni
            </span>
          </div>
        </header>
        <div className="grid gap-5 p-4 sm:p-6 xl:grid-cols-[minmax(0,1fr)_320px]">
          <main className="min-w-0">
            <div className="overflow-hidden rounded-2xl bg-gradient-to-r from-blue-950 via-blue-900 to-sky-600 px-4 py-4 text-white shadow-sm sm:px-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.16em] text-amber-300">
                    Kalender Akademik & Nasional
                  </p>
                  <h3 className="mt-1 text-xl font-black capitalize sm:text-2xl">
                    {activeMonth
                      ? formatMonth(activeMonth)
                      : 'Kalender belum tersedia'}
                  </h3>
                  <p className="mt-1 text-[11px] font-medium text-blue-100">
                    Bulan {monthIndex + 1} dari 12 ·{' '}
                    {selectedSchoolYear?.name ?? 'Tahun ajaran'}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    aria-label="Bulan sebelumnya"
                    className="grid size-9 place-items-center rounded-xl border border-white/10 bg-white/15 text-xl font-bold text-white transition hover:bg-white/25 disabled:opacity-35"
                    disabled={monthIndex === 0}
                    onClick={() =>
                      setMonthIndex((value) => Math.max(0, value - 1))
                    }
                    type="button"
                  >
                    ‹
                  </button>
                  <button
                    className="rounded-xl border border-white/10 bg-white/15 px-3 py-2 text-xs font-black text-white transition hover:bg-white/25"
                    onClick={todayAction}
                    type="button"
                  >
                    Hari ini
                  </button>
                  <button
                    aria-label="Bulan berikutnya"
                    className="grid size-9 place-items-center rounded-xl border border-white/10 bg-white/15 text-xl font-bold text-white transition hover:bg-white/25 disabled:opacity-35"
                    disabled={monthIndex === 11}
                    onClick={() =>
                      setMonthIndex((value) => Math.min(11, value + 1))
                    }
                    type="button"
                  >
                    ›
                  </button>
                </div>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-7 gap-1.5 sm:gap-2">
              {weekdays.map((label, weekdayIndex) => (
                <span
                  className={
                    'py-2 text-center text-[10px] font-black sm:text-xs ' +
                    (weekdayIndex === 0
                      ? 'text-rose-500'
                      : 'text-slate-500 dark:text-slate-400')
                  }
                  key={label}
                >
                  {label}
                </span>
              ))}
              {cells.map((day, index) => {
                if (!activeMonth || day < 1 || day > days)
                  return (
                    <span
                      aria-hidden="true"
                      className="calendar-day-cell min-h-0"
                      key={'empty-' + index}
                    />
                  );
                const date = isoDate(
                  new Date(
                    Date.UTC(
                      activeMonth.getUTCFullYear(),
                      activeMonth.getUTCMonth(),
                      day,
                      12
                    )
                  )
                );
                const matches = events.filter(
                  (item) =>
                    item.startsAt.slice(0, 10) <= date &&
                    item.endsAt.slice(0, 10) >= date
                );
                const selected = date === selectedDate;
                const today = date === isoDate(new Date());
                const holiday = matches.some((item) => item.type === 'HOLIDAY');
                return (
                  <button
                    aria-label={'Tambah kegiatan pada ' + formatDate(date)}
                    aria-pressed={selected}
                    className={
                      'flex calendar-day-cell min-h-0 min-w-0 flex-col items-center justify-center rounded-xl border p-1.5 text-center transition sm:p-2 ' +
                      (selected
                        ? 'border-sky-400 bg-sky-50 ring-1 ring-sky-200 dark:border-sky-600 dark:bg-sky-950/45 dark:ring-sky-900'
                        : index % 7 === 0 || holiday
                          ? 'border-rose-100 bg-rose-50/70 hover:border-rose-300 dark:border-rose-900/60 dark:bg-rose-950/25 dark:hover:bg-rose-950/45'
                          : 'border-slate-100 bg-white hover:border-sky-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800') +
                      (today && !selected
                        ? ' border-sky-500 ring-2 ring-sky-200 dark:border-sky-500 dark:ring-sky-900'
                        : '')
                    }
                    key={date}
                    onClick={() => (readOnly ? setSelectedDate(date) : openCreate(date))}
                    title={
                      matches.map((item) => item.title).join(' • ') ||
                      'Tambah kegiatan ' + formatDate(date)
                    }
                    type="button"
                  >
                    <span
                      className={
                        'w-full text-center text-xs font-extrabold sm:text-sm ' +
                        (today
                          ? 'text-sky-700 dark:text-sky-300'
                          : index % 7 === 0 || holiday
                            ? 'text-rose-600 dark:text-rose-300'
                            : 'text-slate-800 dark:text-slate-100')
                      }
                    >
                      {day}
                    </span>
                    <span className="mt-1 flex flex-wrap gap-1">
                      {matches.slice(0, 4).map((item) => (
                        <span
                          className={
                            'h-1.5 w-1.5 rounded-full ' +
                            (eventTypes.find((type) => type.value === item.type)
                              ?.dot ?? 'bg-slate-400')
                          }
                          key={item.id}
                        />
                      ))}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2">
              {eventTypes.map((item) => (
                <span
                  className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300"
                  key={item.value}
                >
                  <span className={'h-2.5 w-2.5 rounded-full ' + item.dot} />
                  {item.label}
                </span>
              ))}
            </div>
            <p className="mt-3 text-xs leading-5 text-slate-500 dark:text-slate-400">
              Titik berwarna menandakan sudah ada kegiatan. Klik tanggal untuk
              menambahkan kegiatan baru.
            </p>
          </main>
          <aside className="space-y-4">
            <section className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800">
              <h3 className="font-black text-slate-900 dark:text-slate-100">
                {selectedDate
                  ? 'Kegiatan pada ' + formatDate(selectedDate)
                  : 'Pilih tanggal'}
              </h3>
              <div className="mt-3 space-y-2">
                {selectedEvents.map((item) => {
                  const type =
                    eventTypes.find((entry) => entry.value === item.type) ??
                    eventTypes[eventTypes.length - 1];
                  return (
                    <button
                      className={
                        'block w-full rounded-xl border p-3 text-left ' +
                        type.color
                      }
                      key={item.id}
                      onClick={() => !readOnly && openEdit(item)}
                      type="button"
                    >
                      <span className="block break-words text-sm font-black">
                        {item.title}
                      </span>
                      <span className="mt-1 block text-xs">
                        {type.label}
                        {item.startsAt.slice(0, 10) !== item.endsAt.slice(0, 10)
                          ? ' · ' +
                            item.startsAt.slice(0, 10) +
                            ' – ' +
                            item.endsAt.slice(0, 10)
                          : ''}
                      </span>
                      {!readOnly && <span className="mt-2 block text-[11px] font-bold underline">Klik untuk mengedit</span>}
                    </button>
                  );
                })}
                {!selectedEvents.length && (
                  <p className="rounded-xl border border-dashed border-slate-300 bg-white p-3 text-sm text-slate-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-400">
                    {selectedDate
                      ? 'Belum ada kegiatan pada tanggal ini.'
                      : readOnly ? 'Pilih tanggal pada kalender untuk melihat kegiatan.' : 'Pilih tanggal pada kalender untuk melihat atau menambahkan kegiatan.'}
                  </p>
                )}
              </div>
              {!readOnly && <button
                className="mt-3 w-full rounded-xl bg-brand-600 px-3 py-2.5 text-sm font-black text-white hover:bg-brand-700"
                disabled={!selectedDate}
                onClick={() => openCreate(selectedDate)}
                type="button"
              >
                + Tambah di tanggal ini
              </button>}
            </section>
            {!readOnly && <form
              className="grid gap-3 rounded-2xl border border-sky-100 bg-sky-50 p-4 dark:border-slate-700 dark:bg-slate-800"
              onSubmit={saveAssembly}
            >
              <div>
                <h3 className="font-black text-sky-950 dark:text-sky-100">
                  Apel Pagi
                </h3>
                <p className="mt-1 text-xs leading-5 text-sky-900 dark:text-slate-300">
                  Jam pelajaran pada tanggal tanpa upacara digeser sesuai durasi
                  apel.
                </p>
              </div>
              <label className="flex items-center gap-3 text-sm font-semibold text-slate-800 dark:text-slate-200">
                <input
                  checked={assembly.enabled}
                  onChange={(event) =>
                    setAssembly((current) => ({
                      ...current,
                      enabled: event.target.checked,
                    }))
                  }
                  type="checkbox"
                />
                Aktifkan apel pagi
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className={labelClass}>
                  Mulai
                  <input
                    className={inputClass}
                    disabled={!assembly.enabled}
                    onChange={(event) =>
                      setAssembly((current) => ({
                        ...current,
                        startsAt: event.target.value,
                      }))
                    }
                    required
                    type="time"
                    value={assembly.startsAt}
                  />
                </label>
                <label className={labelClass}>
                  Selesai
                  <input
                    className={inputClass}
                    disabled={!assembly.enabled}
                    onChange={(event) =>
                      setAssembly((current) => ({
                        ...current,
                        endsAt: event.target.value,
                      }))
                    }
                    required
                    type="time"
                    value={assembly.endsAt}
                  />
                </label>
              </div>
              <button
                className="rounded-xl border border-sky-200 bg-white px-3 py-2.5 text-sm font-black text-sky-900 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-900 dark:text-sky-200"
                disabled={savingAssembly || !schoolYearId}
                type="submit"
              >
                {savingAssembly ? 'Menyimpan...' : 'Simpan Pengaturan Apel'}
              </button>
            </form>}
          </aside>
        </div>
      </section>

      <AcademicCalendarAnnualOverview
        months={months}
        events={events}
        schoolYearName={selectedSchoolYear?.name}
        monthIndex={monthIndex}
        selectedDate={selectedDate}
        onSelectMonth={setMonthIndex}
        onSelectDate={setSelectedDate}
      />

      <AcademicCalendarWeekManager schoolYearId={schoolYearId} readOnly={readOnly} />

      <AcademicCalendarEventList
        events={events}
        schoolYearName={selectedSchoolYear?.name}
        readOnly={readOnly}
        onEdit={openEdit}
        onDelete={(item) => void deleteActivity(item)}
      />

      {!readOnly && <AcademicCalendarActivityDialog
        dialogOpen={dialogOpen}
        setDialogOpen={setDialogOpen}
        schoolYearName={selectedSchoolYear?.name}
        selectedDate={selectedDate}
        editingEvent={editingEvent}
        form={form}
        setForm={setForm}
        dateMode={dateMode}
        setDateMode={setDateMode}
        multipleDates={multipleDates}
        setMultipleDates={setMultipleDates}
        saving={saving}
        submitActivity={submitActivity}
        deleteActivity={deleteActivity}
      />}
    </div>
  );
}
