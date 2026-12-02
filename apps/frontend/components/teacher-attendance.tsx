'use client';

import { useEffect, useRef, useState } from 'react';
import { api, type Attendance, type AttendanceStatus, type DailyAgenda } from '../lib/api';
import { AgendaCard } from './teacher-attendance/agenda-card';
import {
  AttendanceHeader,
  AttendanceListMode,
  AttendanceQuickMode,
  AttendanceSummary,
} from './teacher-attendance/attendance-editor-sections';
import {
  formatClassPhotoLocation,
  formatClassPhotoSize,
  getClassPhotoMetadata,
  getChecklistLabel,
  groupConsecutiveClassAgendas,
  getToday,
  type ClassPhotoMetadata,
  prepareClassPhotoForUpload,
  type AttendanceMode,
} from './teacher-attendance/teacher-attendance-utils';
import { Button } from './ui/button';
import { SurfaceCard } from './ui/card';
import { EmptyState } from './ui/empty-state';
import { useToast } from './ui/toast';

export function TeacherAttendance() {
  const toast = useToast();
  const cameraRef = useRef<HTMLInputElement>(null);
  const [agendas, setAgendas] = useState<DailyAgenda[]>([]);
  const [attendance, setAttendance] = useState<Attendance | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoInfo, setPhotoInfo] = useState('');
  const [photoMetadata, setPhotoMetadata] = useState<ClassPhotoMetadata | null>(null);
  const [saving, setSaving] = useState(false);
  const [lateSubmitRequired, setLateSubmitRequired] = useState(false);
  const [lateSubmitReason, setLateSubmitReason] = useState('');
  const [lateSubmitSending, setLateSubmitSending] = useState(false);
  const [mode, setMode] = useState<AttendanceMode>('quick');
  const [page, setPage] = useState(1);
  const [selectedItemId, setSelectedItemId] = useState('');
  const [checklist, setChecklist] = useState({
    teacherPresent: true,
    studentAttendanceDone: true,
    classPhotoDone: false,
    issueNotes: '',
    materialNotes: '',
  });

  async function load() {
    try {
      setAgendas((await api.getMyAgendas(getToday())).data);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Agenda hari ini gagal dimuat.');
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function open(agenda: DailyAgenda) {
    try {
      const response = await api.openClass(agenda.id);
      setAttendance(response.data);
      setSelectedItemId(response.data.items[0]?.id ?? '');
      setChecklist({
        teacherPresent: true,
        studentAttendanceDone: true,
        classPhotoDone: Boolean(response.data.classPhotoName),
        issueNotes: '',
        materialNotes: response.data.notes ?? '',
      });
      setLateSubmitRequired(false);
      setLateSubmitReason('');
      setPage(1);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Kelas gagal dibuka.');
    }
  }

  async function submit() {
    if (!attendance) return;

    if (!checklist.materialNotes.trim()) {
      toast.error('Materi/Catatan KBM wajib diisi sebelum presensi diselesaikan.');
      return;
    }

    setSaving(true);
    try {
      let current = attendance;

      if (photo) {
        const uploaded = (await api.uploadAttendanceClassPhoto(current.id, photo, photoMetadata ?? undefined)).data;
        current = {
          ...current,
          ...uploaded,
          items: uploaded.items ?? current.items,
        };
      }

      await api.submitAttendance({
        attendanceId: current.id,
        notes: checklist.materialNotes.trim(),
        teacherPresent: checklist.teacherPresent,
        studentAttendanceDone: checklist.studentAttendanceDone,
        materialFilled: Boolean(checklist.materialNotes.trim()),
        classPhotoDone: checklist.classPhotoDone || Boolean(photo) || Boolean(current.classPhotoName),
        issueNotes: checklist.issueNotes || undefined,
        items: current.items.map((item) => ({
          attendanceItemId: item.id,
          status: item.status,
          notes: item.notes ?? undefined,
        })),
      });
      toast.success('Presensi tersimpan. Ringkasan kehadiran diproses untuk wali murid.');
      setAttendance(null);
      setPhoto(null);
      setPhotoMetadata(null);
      setPhotoInfo('');
      setLateSubmitRequired(false);
      setLateSubmitReason('');
      await load();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Presensi gagal disimpan.';
      if (message.toLowerCase().includes('melewati tanggal agenda')) {
        setLateSubmitRequired(true);
      }
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  async function requestLateSubmit() {
    if (!attendance) return;

    setLateSubmitSending(true);
    try {
      await api.requestLateAttendanceSubmit(attendance.id, lateSubmitReason || checklist.issueNotes || undefined);
      toast.success('Pengajuan presensi terlambat dikirim ke Kepala Sekolah dan operator.');
      setAttendance(null);
      setPhoto(null);
      setPhotoMetadata(null);
      setPhotoInfo('');
      setLateSubmitRequired(false);
      setLateSubmitReason('');
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Pengajuan presensi terlambat gagal dikirim.');
    } finally {
      setLateSubmitSending(false);
    }
  }

  function update(id: string, status: AttendanceStatus) {
    setAttendance((current) =>
      current
        ? {
            ...current,
            items: current.items.map((item) =>
              item.id === id ? { ...item, status } : item,
            ),
          }
        : current,
    );
  }

  async function handlePhotoChange(file?: File) {
    if (!file) {
      setPhoto(null);
      setPhotoMetadata(null);
      setPhotoInfo('');
      setChecklist((current) => ({ ...current, classPhotoDone: false }));
      return;
    }

    try {
      const metadata = await getClassPhotoMetadata();
      const prepared = await prepareClassPhotoForUpload(file, metadata);
      setPhoto(prepared);
      setPhotoMetadata(metadata);
      setPhotoInfo(
        `${prepared.size < file.size
          ? `Dikompresi dari ${formatClassPhotoSize(file.size)} menjadi ${formatClassPhotoSize(prepared.size)}`
          : `Ukuran foto ${formatClassPhotoSize(prepared.size)}`}. ${formatClassPhotoLocation(metadata)}.`,
      );
      setChecklist((current) => ({ ...current, classPhotoDone: true }));
    } catch (error) {
      setPhoto(null);
      setPhotoMetadata(null);
      setPhotoInfo('');
      setChecklist((current) => ({ ...current, classPhotoDone: Boolean(attendance?.classPhotoName) }));
      toast.error(error instanceof Error ? error.message : 'Foto kelas gagal disiapkan.');
    }
  }

  if (attendance) {
    const selectedItem = attendance.items.find((item) => item.id === selectedItemId) ?? attendance.items[0];
    const canSubmit = Boolean(
      !saving &&
      checklist.teacherPresent &&
      checklist.studentAttendanceDone &&
      checklist.classPhotoDone &&
      checklist.materialNotes.trim(),
    );

    return (
      <section className="mt-4 space-y-3">
        <AttendanceHeader
          classPhotoName={attendance.classPhotoName}
          onPickPhoto={() => cameraRef.current?.click()}
          photoName={photo ? `${photo.name} (${formatClassPhotoSize(photo.size)})` : undefined}
        />
        <input
          accept="image/jpeg,image/png,image/webp"
          capture="environment"
          className="sr-only"
          onChange={(event) => {
            void handlePhotoChange(event.target.files?.[0]);
            event.target.value = '';
          }}
          ref={cameraRef}
          type="file"
        />
        {photoInfo ? (
          <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-100">
            {photoInfo}
          </p>
        ) : null}

        <SurfaceCard>
          <div>
            <h3 className="text-base font-black">Checklist KBM</h3>
            <p className="mt-1 text-sm text-muted">
              Tombol selesai aktif setelah materi, presensi siswa, dan foto kelas dilengkapi.
            </p>
          </div>
          <div className="mt-3 grid gap-2 text-sm font-bold text-slate-700 dark:text-[var(--text)] sm:grid-cols-3">
            {(['teacherPresent', 'studentAttendanceDone', 'classPhotoDone'] as const).map((key) => (
              <label
                className="flex items-center gap-2 rounded-2xl border border-blue-100 bg-blue-50/50 px-3 py-2 dark:border-blue-400/20 dark:bg-blue-400/10"
                key={key}
              >
                <input
                  checked={checklist[key]}
                  className="size-4 accent-brand-600"
                  onChange={(event) => setChecklist((current) => ({ ...current, [key]: event.target.checked }))}
                  type="checkbox"
                />
                {getChecklistLabel(key)}
              </label>
            ))}
          </div>
          <label className="mt-3 grid gap-2 text-sm font-bold">
            Materi/Catatan KBM
            <textarea
              className="min-h-24 rounded-2xl border bg-white px-4 py-3 font-normal outline-none focus:border-brand-600 dark:border-[var(--border)] dark:bg-[var(--surface-solid)] dark:text-[var(--text)]"
              onChange={(event) =>
                setChecklist((current) => ({ ...current, materialNotes: event.target.value }))
              }
              placeholder="Contoh: Membahas operasi bilangan bulat dan latihan soal halaman 24."
              value={checklist.materialNotes}
            />
          </label>
          <label className="mt-3 grid gap-2 text-sm font-bold">
            Catatan Kendala
            <textarea
              className="min-h-20 rounded-2xl border bg-white px-4 py-3 font-normal outline-none focus:border-brand-600 dark:border-[var(--border)] dark:bg-[var(--surface-solid)] dark:text-[var(--text)]"
              onChange={(event) =>
                setChecklist((current) => ({ ...current, issueNotes: event.target.value }))
              }
              placeholder="Opsional: kendala kelas, perpindahan ruang, perangkat, atau catatan khusus."
              value={checklist.issueNotes}
            />
          </label>
        </SurfaceCard>

        <SurfaceCard>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h3 className="text-lg font-black">Presensi Siswa</h3>
              <p className="mt-1 text-sm text-muted">
                Default semua siswa Hadir. Pilih mode input yang paling nyaman.
              </p>
            </div>
            <div className="grid grid-cols-2 rounded-2xl border border-blue-100 bg-blue-50 p-1 text-xs font-black dark:border-blue-400/20 dark:bg-blue-400/10">
              <button
                className={`rounded-xl px-3 py-2 ${mode === 'list' ? 'bg-white text-brand-700 shadow-sm dark:bg-[var(--surface-solid)] dark:text-blue-100' : 'text-muted'}`}
                onClick={() => setMode('list')}
                type="button"
              >
                List
              </button>
              <button
                className={`rounded-xl px-3 py-2 ${mode === 'quick' ? 'bg-white text-brand-700 shadow-sm dark:bg-[var(--surface-solid)] dark:text-blue-100' : 'text-muted'}`}
                onClick={() => setMode('quick')}
                type="button"
              >
                Dropdown
              </button>
            </div>
          </div>

          {mode === 'list' ? (
            <AttendanceListMode
              attendance={attendance}
              page={page}
              onPageChange={setPage}
              onUpdate={update}
            />
          ) : (
            <AttendanceQuickMode
              attendance={attendance}
              selectedItemId={selectedItem?.id ?? ''}
              onSelect={setSelectedItemId}
              onUpdate={update}
            />
          )}

          <AttendanceSummary attendance={attendance} />

          <Button
            className="mt-4 w-full"
            disabled={!canSubmit}
            onClick={() => void submit()}
            variant="success"
          >
            {saving ? 'Menyimpan...' : 'Selesaikan Presensi'}
          </Button>
          {!canSubmit ? (
            <p className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-xs font-bold text-amber-700 dark:bg-amber-400/10 dark:text-amber-100">
              Lengkapi checklist wajib dan Materi/Catatan KBM. Catatan Kendala boleh kosong.
            </p>
          ) : null}
          {lateSubmitRequired ? (
            <div className="mt-3 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-sm dark:border-amber-400/20 dark:bg-amber-400/10">
              <p className="font-black text-amber-800 dark:text-amber-100">
                Presensi sudah melewati tanggal agenda.
              </p>
              <p className="mt-1 text-xs font-semibold leading-5 text-amber-700 dark:text-amber-100">
                Kirim pengajuan ke Kepala Sekolah dan operator. Wali kelas tidak menerima pengajuan ini.
              </p>
              <textarea
                className="mt-3 min-h-20 w-full rounded-xl border bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-brand-600 dark:border-[var(--border)] dark:bg-[var(--surface-solid)] dark:text-[var(--text)]"
                onChange={(event) => setLateSubmitReason(event.target.value)}
                placeholder="Opsional: alasan terlambat menyelesaikan presensi."
                value={lateSubmitReason}
              />
              <Button
                className="mt-3 w-full"
                disabled={lateSubmitSending}
                onClick={() => void requestLateSubmit()}
                variant="warning"
              >
                {lateSubmitSending ? 'Mengirim...' : 'Ajukan Presensi Terlambat'}
              </Button>
            </div>
          ) : null}
        </SurfaceCard>
      </section>
    );
  }

  return (
    <section className="mt-4 grid gap-2">
      {groupConsecutiveClassAgendas(agendas).map((group) => (
        <AgendaCard agendas={group} key={group[0].id} onOpen={open} />
      ))}
      {!agendas.length ? (
        <EmptyState
          description="Jika seharusnya ada jadwal, minta operator mengecek generate agenda pada rentang tanggal hari ini."
          title="Tidak ada agenda mengajar hari ini."
        />
      ) : null}
    </section>
  );
}
