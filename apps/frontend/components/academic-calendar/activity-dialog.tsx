'use client';

import type { Dispatch, FormEvent, SetStateAction } from 'react';
import type {
  AcademicCalendarEvent,
  AcademicCalendarEventType,
} from '../../lib/api';
import {
  eventTypes,
  formatDate,
  inputClass,
  labelClass,
  type ActivityForm,
  type DateMode,
} from './shared';

type Props = {
  dialogOpen: boolean;
  setDialogOpen: (open: boolean) => void;
  schoolYearName?: string;
  selectedDate: string;
  editingEvent: AcademicCalendarEvent | null;
  form: ActivityForm;
  setForm: Dispatch<SetStateAction<ActivityForm>>;
  dateMode: DateMode;
  setDateMode: Dispatch<SetStateAction<DateMode>>;
  multipleDates: string[];
  setMultipleDates: Dispatch<SetStateAction<string[]>>;
  saving: boolean;
  submitActivity: (event: FormEvent<HTMLFormElement>) => void;
  deleteActivity: (event: AcademicCalendarEvent) => void;
};

export function AcademicCalendarActivityDialog({
  dialogOpen,
  setDialogOpen,
  schoolYearName,
  selectedDate,
  editingEvent,
  form,
  setForm,
  dateMode,
  setDateMode,
  multipleDates,
  setMultipleDates,
  saving,
  submitActivity,
  deleteActivity,
}: Props) {
  return (
    <>
      {dialogOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setDialogOpen(false);
          }}
        >
          <section
            aria-labelledby="kaldik-dialog-title"
            aria-modal="true"
            className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900 sm:rounded-3xl sm:p-6"
            role="dialog"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.12em] text-brand-600">
                  Kaldik · {schoolYearName}
                </p>
                <h2
                  className="mt-1 text-xl font-black text-slate-900 dark:text-slate-100"
                  id="kaldik-dialog-title"
                >
                  {editingEvent ? 'Edit Kegiatan' : 'Tambah Kegiatan'}
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  {editingEvent
                    ? 'Perbarui detail kegiatan yang dipilih.'
                    : 'Tanggal pilihan: ' + formatDate(form.startsAt)}
                </p>
              </div>
              <button
                aria-label="Tutup dialog"
                className="rounded-xl border border-slate-200 px-3 py-2 text-slate-600 dark:border-slate-700 dark:text-slate-200"
                onClick={() => setDialogOpen(false)}
                type="button"
              >
                ✕
              </button>
            </div>
            <form
              className="mt-6 grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2"
              onSubmit={submitActivity}
            >
              <label className={labelClass}>
                Jenis kegiatan
                <select
                  className={inputClass}
                  onChange={(event) => {
                    const type = event.target
                      .value as AcademicCalendarEventType;
                    setForm((current) => ({
                      ...current,
                      type,
                      blocksAgenda:
                        eventTypes.find((item) => item.value === type)
                          ?.blocksAgenda ?? current.blocksAgenda,
                    }));
                  }}
                  value={form.type}
                >
                  {eventTypes.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className={labelClass}>
                Nama kegiatan
                <input
                  autoFocus
                  className={inputClass}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      title: event.target.value,
                    }))
                  }
                  placeholder="Contoh: Hari Pahlawan atau Libur Idulfitri"
                  required
                  value={form.title}
                />
              </label>
              {!editingEvent && (
                <fieldset className="grid gap-2 sm:col-span-2">
                  <legend className="mb-1 text-sm font-semibold text-slate-700 dark:text-slate-200">
                    Pola tanggal
                  </legend>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { value: 'single', label: 'Satu hari' },
                        { value: 'range', label: 'Rentang' },
                        { value: 'multiple', label: 'Beberapa tanggal' },
                      ] as const
                    ).map((item) => (
                      <button
                        className={
                          'rounded-xl border px-2 py-2.5 text-xs font-bold sm:text-sm ' +
                          (dateMode === item.value
                            ? 'border-brand-600 bg-brand-50 text-brand-700 dark:bg-brand-950/40 dark:text-sky-200'
                            : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300')
                        }
                        key={item.value}
                        onClick={() => {
                          setDateMode(item.value);
                          if (item.value === 'single')
                            setForm((current) => ({
                              ...current,
                              endsAt: current.startsAt,
                            }));
                          if (item.value === 'multiple')
                            setMultipleDates((current) =>
                              current.length ? current : [form.startsAt]
                            );
                        }}
                        type="button"
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </fieldset>
              )}
              {dateMode === 'multiple' && !editingEvent ? (
                <div className="grid gap-2 sm:col-span-2">
                  <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">
                    Setiap tanggal disimpan sebagai kegiatan satu hari dengan
                    nama yang sama.
                  </p>
                  {multipleDates.map((date, index) => (
                    <div
                      className="flex items-center gap-2"
                      key={'date-' + index}
                    >
                      <input
                        aria-label={'Tanggal pilihan ' + (index + 1)}
                        className={inputClass}
                        onChange={(event) =>
                          setMultipleDates((current) =>
                            current.map((value, i) =>
                              i === index ? event.target.value : value
                            )
                          )
                        }
                        required
                        type="date"
                        value={date}
                      />
                      <button
                        aria-label="Hapus tanggal pilihan"
                        className="rounded-lg border border-red-700 bg-red-600 px-3 py-2 text-sm font-bold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40 dark:border-red-500 dark:bg-red-600 dark:text-white dark:hover:bg-red-500"
                        disabled={multipleDates.length === 1}
                        onClick={() => {
                          if (
                            window.confirm(
                              'Hapus tanggal ' +
                                formatDate(date) +
                                ' dari daftar pilihan?'
                            )
                          )
                            setMultipleDates((current) =>
                              current.filter((_, i) => i !== index)
                            );
                        }}
                        type="button"
                      >
                        −
                      </button>
                    </div>
                  ))}
                  <button
                    className="justify-self-start rounded-lg border border-dashed border-brand-300 px-3 py-2 text-xs font-bold text-brand-700 dark:border-slate-600 dark:text-sky-200"
                    onClick={() =>
                      setMultipleDates((current) => [
                        ...current,
                        current[current.length - 1] || form.startsAt,
                      ])
                    }
                    type="button"
                  >
                    + Tambah tanggal
                  </button>
                </div>
              ) : (
                <div className="grid gap-3 sm:col-span-2 sm:grid-cols-2">
                  <label className={labelClass}>
                    {dateMode === 'single' ? 'Tanggal' : 'Mulai'}
                    <input
                      className={inputClass}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          startsAt: event.target.value,
                          endsAt:
                            dateMode === 'single'
                              ? event.target.value
                              : current.endsAt,
                        }))
                      }
                      required
                      type="date"
                      value={form.startsAt}
                    />
                  </label>
                  {dateMode === 'range' && (
                    <label className={labelClass}>
                      Sampai
                      <input
                        className={inputClass}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            endsAt: event.target.value,
                          }))
                        }
                        required
                        type="date"
                        value={form.endsAt}
                      />
                    </label>
                  )}
                </div>
              )}
              <label className={labelClass + ' sm:col-span-2'}>
                Keterangan / rincian kegiatan
                <span className="text-xs font-normal text-slate-500">Tuliskan tujuan, sasaran/peserta, dan rincian pelaksanaan agar informasi Kaldik mudah dipahami guru dan warga sekolah.</span>
                <textarea
                  className={inputClass + ' min-h-20 resize-y'}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                  placeholder="Contoh: ASAS Gasal untuk seluruh siswa kelas VII–IX. Pelaksanaan mengikuti jadwal asesmen yang ditetapkan sekolah."
                  value={form.description}
                />
              </label>
              {form.type !== 'NATIONAL_CEREMONY' ? (
                <label className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-3 text-sm font-semibold text-amber-900 dark:border-amber-900/70 dark:bg-amber-950/40 dark:text-amber-200 sm:col-span-2">
                  <input
                    checked={form.blocksAgenda}
                    className="mt-0.5"
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        blocksAgenda: event.target.checked,
                      }))
                    }
                    type="checkbox"
                  />
                  <span>Blokir pembuatan agenda pada tanggal kegiatan</span>
                </label>
              ) : (
                <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-3 text-sm text-emerald-900 dark:border-emerald-900/70 dark:bg-emerald-950/40 dark:text-emerald-200 sm:col-span-2">
                  Upacara Hari Nasional dikenali berdasarkan jenis kegiatan dan
                  menerapkan penyesuaian jadwal otomatis.
                </p>
              )}
              <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 dark:border-slate-700 sm:col-span-2 sm:flex-row sm:items-center sm:justify-end">
                {editingEvent && (
                  <button
                    className="mr-auto rounded-xl border border-red-700 bg-red-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-red-700 dark:border-red-500 dark:bg-red-600 dark:text-white dark:hover:bg-red-500"
                    onClick={() => void deleteActivity(editingEvent)}
                    type="button"
                  >
                    Hapus kegiatan
                  </button>
                )}
                <button
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                  onClick={() => setDialogOpen(false)}
                  type="button"
                >
                  Batal
                </button>
                <button
                  className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-black text-white disabled:opacity-50"
                  disabled={saving}
                  type="submit"
                >
                  {saving
                    ? 'Menyimpan...'
                    : editingEvent
                      ? 'Simpan Perubahan'
                      : 'Simpan Kegiatan'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
