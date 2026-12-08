'use client';

import { createPortal } from 'react-dom';
import { Loader2 } from 'lucide-react';
import {
  type ChangeEvent,
  type FormEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  api,
  type SchoolYear,
  type Semester,
  type Subject,
  type TeachingPlan,
  type TeachingPlanType,
} from '../lib/api';
import {
  getPreferredSchoolYear,
  getPreferredSemester,
} from '../lib/school-year';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { CameraCaptureButton } from './ui/camera-capture-button';
import { EmptyState } from './ui/empty-state';
import { fieldClass, FormField } from './ui/form';
import { LoadingState } from './ui/loading';
import { SurfaceCard, SurfaceFormCard } from './ui/card';
import { TeachingPlanStatus } from './teacher-teaching-plans/teaching-plan-status';
import {
  bookPhotoAccept,
  documentAccept,
  formatFileSize,
  getAttachmentAccept,
  getPlanTypeLabel,
  getRevisionPriorityLabel,
  hasPlanAttachment,
  planTypes,
} from './teacher-teaching-plans/teacher-teaching-plan-utils';
import { useToast } from './ui/toast';

export function TeacherTeachingPlans() {
  const toast = useToast();
  const [plans, setPlans] = useState<TeachingPlan[]>([]);
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [schoolYears, setSchoolYears] = useState<SchoolYear[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPlanId, setUploadingPlanId] = useState<string | null>(null);
  const [selectedAttachments, setSelectedAttachments] = useState<
    Record<string, File | null>
  >({});
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [attachment, setAttachment] = useState<File | null>(null);
  const [attachmentPreview, setAttachmentPreview] = useState<{ url: string; name: string; mimeType: string; revokeUrl: boolean } | null>(null);
  const [previewingAttachment, setPreviewingAttachment] = useState(false);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({
    type: 'ANNUAL_PROGRAM' as TeachingPlanType,
    subjectId: '',
    schoolYearId: '',
    semesterId: '',
    title: '',
    description: '',
  });

  async function loadData() {
    setLoading(true);
    try {
      const [
        planResponse,
        subjectResponse,
        schoolYearResponse,
        semesterResponse,
      ] = await Promise.all([
        api.getMyTeachingPlans(),
        api.getMySubjects(),
        api.getSchoolYears(),
        api.getSemesters(),
      ]);
      setPlans(planResponse.data);
      setSubjects(subjectResponse.data);
      setSchoolYears(schoolYearResponse.data);
      setSemesters(semesterResponse.data);
      const defaultSchoolYear = getPreferredSchoolYear(schoolYearResponse.data);
      const defaultSemester = defaultSchoolYear
        ? getPreferredSemester(semesterResponse.data, defaultSchoolYear.id)
        : undefined;

      setForm((current) => ({
        ...current,
        semesterId: current.semesterId || defaultSemester?.id || '',
        subjectId: current.subjectId || subjectResponse.data[0]?.id || '',
        schoolYearId: current.schoolYearId || defaultSchoolYear?.id || '',
      }));
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Data perangkat ajar gagal dimuat.'
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const status = params.get('status');
    setStatusFilter(status && ['DRAFT', 'SUBMITTED', 'REVISION_REQUESTED', 'APPROVED', 'ARCHIVED'].includes(status) ? status : null);
    void loadData();
  }, []);

  const visiblePlans = statusFilter
    ? plans.filter((plan) => plan.status === statusFilter)
    : plans;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      const response = await api.createTeachingPlan({
        ...form,
        semesterId: form.semesterId || undefined,
        description: form.description || undefined,
      });
      const savedPlan = attachment
        ? (await api.uploadTeachingPlanAttachment(response.data.id, attachment))
            .data
        : response.data;
      setPlans((current) => [savedPlan, ...current]);
      setForm((current) => ({ ...current, title: '', description: '' }));
      setAttachment(null);
      setShowCreateForm(false);
      toast.success(
        attachment
          ? 'Draft dan dokumen berhasil disimpan.'
          : (response.message ?? 'Draft berhasil disimpan.')
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Draft gagal disimpan.'
      );
    } finally {
      setSaving(false);
    }
  }

  async function submitPlan(plan: TeachingPlan) {
    setUploadingPlanId(plan.id);
    try {
      const selectedFile = selectedAttachments[plan.id];
      if (selectedFile) {
        await api.uploadTeachingPlanAttachment(plan.id, selectedFile);
      }
      const response = await api.submitTeachingPlan(plan.id);
      setPlans((current) =>
        current.map((item) => (item.id === plan.id ? response.data : item))
      );
      setSelectedAttachments((current) => ({ ...current, [plan.id]: null }));
      toast.success(
        response.message ?? 'Perangkat ajar berhasil dikirim ke Kepala Sekolah.'
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Pengajuan gagal dikirim.'
      );
    } finally {
      setUploadingPlanId(null);
    }
  }

  async function previewSelectedAttachment(file: File) {
    if (file.name.toLowerCase().endsWith('.docx')) {
      if (previewingAttachment) return;
      setPreviewingAttachment(true);
      try {
        const pdf = await api.previewTeachingPlanDocx(file);
        const previewUrl = URL.createObjectURL(pdf);
        setAttachmentPreview({ url: previewUrl, name: file.name, mimeType: 'application/pdf', revokeUrl: true });
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'DOCX gagal dipratinjau.');
      } finally {
        setPreviewingAttachment(false);
      }
      return;
    }
    if (!isInlinePreviewSupported(file.name, file.type)) {
      toast.warning('Format ini belum didukung untuk pratinjau langsung. Gunakan PDF atau gambar JPG, PNG, maupun WebP.', 'Format Pratinjau Tidak Didukung');
      return;
    }
    const previewUrl = URL.createObjectURL(file);
    setAttachmentPreview({ url: previewUrl, name: file.name, mimeType: file.type, revokeUrl: true });
  }

  async function openAttachment(plan: TeachingPlan) {
    try {
      const isDocx = plan.attachmentName?.toLowerCase().endsWith('.docx') || plan.attachmentMimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      if (isDocx) {
        if (previewingAttachment) return;
        setPreviewingAttachment(true);
        try {
          const pdf = await api.getTeachingPlanAttachmentPreview(plan.id);
          const previewUrl = URL.createObjectURL(pdf);
          setAttachmentPreview({ url: previewUrl, name: plan.attachmentName ?? 'Lampiran perangkat ajar', mimeType: 'application/pdf', revokeUrl: true });
        } finally {
          setPreviewingAttachment(false);
        }
        return;
      }
      const response = await api.getTeachingPlanAttachmentUrl(plan.id);
      if (!isInlinePreviewSupported(plan.attachmentName ?? '', plan.attachmentMimeType ?? '')) {
        toast.warning('Berkas ini belum termasuk format yang disetujui untuk pratinjau langsung. Silakan unggah versi PDF atau gambar JPG, PNG maupun WebP.', 'Format Pratinjau Tidak Didukung');
        return;
      }
      setAttachmentPreview({
        url: response.data.url,
        name: plan.attachmentName ?? 'Lampiran perangkat ajar',
        mimeType: isDocx ? 'application/pdf' : plan.attachmentMimeType ?? '',
        revokeUrl: false,
      });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Dokumen gagal dibuka.'
      );
    }
  }

  async function uploadExistingAttachment(
    plan: TeachingPlan,
    file?: File | null
  ) {
    if (!file) return;

    setUploadingPlanId(plan.id);
    try {
      const response = await api.uploadTeachingPlanAttachment(plan.id, file);
      setPlans((current) =>
        current.map((item) => (item.id === plan.id ? response.data : item))
      );
      toast.success(response.message ?? 'Lampiran berhasil diunggah.');
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Lampiran gagal diunggah.'
      );
    } finally {
      setUploadingPlanId(null);
    }
  }

  function selectBookPhoto(event: ChangeEvent<HTMLInputElement>) {
    setAttachment(event.target.files?.[0] ?? null);
  }

  const filteredSemesters = useMemo(
    () =>
      semesters.filter(
        (semester) => semester.schoolYearId === form.schoolYearId
      ),
    [form.schoolYearId, semesters]
  );
  const subjectOptions = useMemo(
    () =>
      subjects.map((subject) => ({ value: subject.id, label: subject.name })),
    [subjects]
  );
  const schoolYearOptions = useMemo(
    () => schoolYears.map((item) => ({ value: item.id, label: item.name })),
    [schoolYears]
  );
  const semesterOptions = useMemo(
    () => [
      { value: '', label: 'Tidak spesifik semester' },
      ...filteredSemesters.map((item) => ({
        value: item.id,
        label: item.type === 'ODD' ? 'Ganjil' : 'Genap',
      })),
    ],
    [filteredSemesters]
  );
  const isTeachingBook = form.type === 'TEACHING_BOOK';

  useEffect(() => {
    setForm((current) => {
      if (!current.schoolYearId) return current;
      if (
        filteredSemesters.some((semester) => semester.id === current.semesterId)
      )
        return current;

      return {
        ...current,
        semesterId:
          getPreferredSemester(filteredSemesters, current.schoolYearId)?.id ??
          '',
      };
    });
  }, [filteredSemesters]);

  return (
    <section className="mt-4 space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-xl font-black tracking-tight text-slate-900 dark:text-slate-100">
            Perangkat Ajar Saya
          </h2>
          <p className="mt-1 text-sm text-muted">
            Pantau draft, pengajuan, revisi, dan persetujuan sebelum membuat
            dokumen baru.
          </p>
        </div>
        <Button
          className="w-full sm:w-auto"
          onClick={() => setShowCreateForm((current) => !current)}
        >
          {showCreateForm ? 'Tutup Form' : 'Buat Perangkat Ajar'}
        </Button>
      </div>

      {showCreateForm ? (
        <SurfaceFormCard onSubmit={handleSubmit}>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-lg font-black">Buat Perangkat Ajar Baru</h2>
              <p className="mt-1 text-sm text-muted">
                Unggah dokumen DOCX/PDF maksimal 10 MB. Buku KBM menggunakan
                foto buku dari kamera atau galeri.
              </p>
            </div>
            <Button
              onClick={() => setShowCreateForm(false)}
              size="sm"
              variant="outline"
            >
              Tutup
            </Button>
          </div>
          <div className="mt-3 grid gap-2 md:grid-cols-2 xl:grid-cols-3">
            <Select
              label="Jenis"
              value={form.type}
              onChange={(value) => {
                setForm({ ...form, type: value as TeachingPlanType });
                setAttachment(null);
              }}
              options={planTypes}
            />
            <Select
              label="Mata Pelajaran"
              value={form.subjectId}
              onChange={(value) => setForm({ ...form, subjectId: value })}
              options={subjectOptions}
            />
            <Select
              label="Tahun Ajaran"
              value={form.schoolYearId}
              onChange={(value) =>
                setForm({ ...form, schoolYearId: value, semesterId: '' })
              }
              options={schoolYearOptions}
            />
            <Select
              label="Semester (opsional)"
              value={form.semesterId}
              onChange={(value) => setForm({ ...form, semesterId: value })}
              options={semesterOptions}
            />
            <Field
              label="Judul"
              value={form.title}
              onChange={(value) => setForm({ ...form, title: value })}
              required
            />
            {isTeachingBook ? (
              <div className="grid gap-2">
                <p className="text-sm font-bold">Foto Buku KBM</p>
                <div className="grid grid-cols-2 gap-2">
                  <CameraCaptureButton
                    onClick={() => cameraInputRef.current?.click()}
                  >
                    Buka Kamera
                  </CameraCaptureButton>
                  <Button
                    onClick={() => galleryInputRef.current?.click()}
                    variant="outline"
                  >
                    Pilih Galeri
                  </Button>
                </div>
                <input
                  accept={bookPhotoAccept}
                  capture="environment"
                  className="sr-only"
                  onChange={selectBookPhoto}
                  ref={cameraInputRef}
                  type="file"
                />
                <input
                  accept={bookPhotoAccept}
                  className="sr-only"
                  onChange={selectBookPhoto}
                  ref={galleryInputRef}
                  type="file"
                />
              </div>
            ) : (
              <FormField label="Dokumen DOCX/PDF (opsional)">
                <input
                  accept={documentAccept}
                  className="min-w-0 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-normal text-slate-900 outline-none file:mr-3 file:rounded-xl file:border-0 file:bg-brand-50 file:px-3 file:py-2 file:font-black file:text-brand-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  onChange={(event) =>
                    setAttachment(event.target.files?.[0] ?? null)
                  }
                  type="file"
                />
              </FormField>
            )}
          </div>
          {attachment ? (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
              <p className="min-w-0 break-words text-xs font-semibold text-muted">
                {attachment.name} · {formatFileSize(attachment.size)}
              </p>
              <Button size="sm" className={previewingAttachment ? 'disabled:border-blue-700 disabled:bg-blue-600 disabled:text-white dark:disabled:border-blue-500 dark:disabled:bg-blue-600 dark:disabled:text-white' : undefined} variant={previewingAttachment ? 'info' : 'outline'} disabled={previewingAttachment} onClick={() => void previewSelectedAttachment(attachment)}>
                {previewingAttachment ? <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Menyiapkan...</> : 'Pratinjau'}
              </Button>
            </div>
          ) : null}
          <p className="mt-2 text-xs text-muted">
            Format pratinjau: <strong>DOCX, PDF, JPG/JPEG, PNG, dan WebP</strong>. DOCX dikonversi sementara saat pratinjau.
          </p>
          <FormField className="mt-3" label="Keterangan">
            <textarea
              className={`${fieldClass} min-h-20 font-normal`}
              value={form.description}
              onChange={(event) =>
                setForm({ ...form, description: event.target.value })
              }
            />
          </FormField>
          <Button
            className="mt-5 w-full sm:w-auto"
            disabled={
              saving ||
              !form.title ||
              !form.subjectId ||
              !form.schoolYearId ||
              (isTeachingBook && !attachment)
            }
            type="submit"
          >
            {saving ? 'Menyimpan...' : 'Simpan Draft'}
          </Button>
        </SurfaceFormCard>
      ) : null}

      <div className="space-y-6">
        {statusFilter ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-sm dark:border-blue-400/20 dark:bg-blue-400/10">
            <span className="font-bold text-blue-800 dark:text-blue-100">Filter: {statusFilter === 'REVISION_REQUESTED' ? 'Perlu revisi' : statusFilter === 'SUBMITTED' ? 'Menunggu Kepala Sekolah' : statusFilter === 'APPROVED' ? 'Disetujui' : statusFilter === 'DRAFT' ? 'Draft' : 'Arsip'}</span>
            <a className="font-bold text-brand-700 underline dark:text-blue-200" href="/teacher/teaching-plans">Tampilkan semua</a>
          </div>
        ) : null}
        {loading ? <LoadingState label="Memuat perangkat ajar..." /> : null}
        {!loading ? (
          <>
            <section className="space-y-3">
              <div>
                <h2 className="text-lg font-black text-slate-900 dark:text-slate-100">
                  Perangkat Ajar Disetujui
                </h2>
                <p className="mt-1 text-sm text-muted">
                  Dokumen yang sudah disetujui Kepala Sekolah dapat dibuka
                  kembali di sini.
                </p>
              </div>
              {visiblePlans
                .filter((plan) => plan.status === 'APPROVED')
                .map((plan) => (
                  <SurfaceCard className="rounded-[1.5rem]" key={plan.id}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-black text-brand-700">
                          {getPlanTypeLabel(plan.type)}
                        </p>
                        <h3 className="mt-1 break-words text-lg font-black text-slate-900 dark:text-slate-100">
                          {plan.title}
                        </h3>
                        <p className="mt-1 text-sm text-muted">
                          {plan.subject.name} · {plan.schoolYear.name}
                          {plan.semester
                            ? ` · ${plan.semester.type === 'ODD' ? 'Ganjil' : 'Genap'}`
                            : ''}
                        </p>
                      </div>
                      <TeachingPlanStatus status={plan.status} />
                    </div>
                    <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-blue-100 bg-blue-50/50 p-3 dark:border-blue-400/20 dark:bg-blue-500/10 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <p className="text-xs font-black uppercase tracking-[0.1em] text-brand-700">
                          Dokumen Terlampir
                        </p>
                        <p className="mt-1 break-words text-sm font-bold text-slate-900 dark:text-slate-100">
                          {plan.attachmentName ??
                            (plan.type === 'TEACHING_BOOK'
                              ? 'Foto Buku KBM'
                              : 'Dokumen perangkat ajar')}
                        </p>
                        {plan.attachmentSize ? (
                          <p className="mt-0.5 text-xs font-semibold text-muted">
                            {formatFileSize(plan.attachmentSize)}
                          </p>
                        ) : null}
                      </div>
                      <Button
                        className={previewingAttachment ? 'w-full sm:w-auto disabled:border-blue-700 disabled:bg-blue-600 disabled:text-white dark:disabled:border-blue-500 dark:disabled:bg-blue-600 dark:disabled:text-white' : 'w-full sm:w-auto'}
                        disabled={!hasPlanAttachment(plan) || previewingAttachment}
                        onClick={() => void openAttachment(plan)}
                        variant={previewingAttachment && (plan.attachmentName?.toLowerCase().endsWith('.docx') || plan.attachmentMimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') ? 'info' : 'outline'}
                      >
                        {previewingAttachment && (plan.attachmentName?.toLowerCase().endsWith('.docx') || plan.attachmentMimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') ? <><Loader2 className="h-4 w-4 animate-spin" /> Menyiapkan pratinjau...</> : plan.type === 'TEACHING_BOOK' ? 'Pratinjau Foto' : 'Pratinjau Dokumen'}
                      </Button>
                    </div>
                    {!hasPlanAttachment(plan) ? (
                      <p className="mt-2 text-xs text-muted">
                        Belum ada lampiran pada perangkat ajar ini.
                      </p>
                    ) : null}
                  </SurfaceCard>
                ))}
              {!visiblePlans.some((plan) => plan.status === 'APPROVED') ? (
                <EmptyState
                  className="py-4"
                  title="Belum ada perangkat ajar yang disetujui."
                />
              ) : null}
            </section>
            <section className="space-y-3">
              <div>
                <h2 className="text-lg font-black text-slate-900 dark:text-slate-100">
                  Riwayat Pengajuan
                </h2>
                <p className="mt-1 text-sm text-muted">
                  Periksa catatan revisi, lampiran, dan kirim kembali dokumen
                  yang perlu diperbaiki.
                </p>
              </div>
              {visiblePlans
                .filter((plan) => plan.status !== 'APPROVED')
                .map((plan) => (
                  <SurfaceCard className="rounded-[1.75rem]" key={plan.id}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-black text-brand-700">
                          {getPlanTypeLabel(plan.type)}
                        </p>
                        <h3 className="mt-1 break-words text-lg font-black text-slate-900 dark:text-slate-100">
                          {plan.title}
                        </h3>
                        <p className="mt-1 text-sm text-muted">
                          {plan.subject.name} · {plan.schoolYear.name}
                          {plan.semester
                            ? ` · ${plan.semester.type === 'ODD' ? 'Ganjil' : 'Genap'}`
                            : ''}
                        </p>
                      </div>
                      <TeachingPlanStatus status={plan.status} />
                    </div>
                    {plan.reviewNote ? (
                      <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm dark:border-amber-400/25 dark:bg-amber-500/10">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge
                            className="bg-white text-amber-800 dark:bg-slate-950 dark:text-amber-100"
                            tone="warning"
                          >
                            Prioritas:{' '}
                            {getRevisionPriorityLabel(plan.reviewPriority)}
                          </Badge>
                          {plan.reviewSection ? (
                            <Badge tone="warning">{plan.reviewSection}</Badge>
                          ) : null}
                        </div>
                        <p className="mt-2 font-semibold text-amber-950 dark:text-amber-100">
                          Catatan KS
                        </p>
                        <p className="mt-1 text-amber-900 dark:text-amber-100">
                          {plan.reviewNote}
                        </p>
                      </div>
                    ) : null}
                    <div className="mt-4 rounded-2xl border border-slate-200 p-4 dark:border-slate-700">
                      <p className="text-xs font-black uppercase tracking-[0.1em] text-slate-600 dark:text-slate-300">
                        Dokumen Terlampir
                      </p>
                      {hasPlanAttachment(plan) ? (
                        <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0">
                            <p className="break-words text-sm font-bold text-slate-900 dark:text-slate-100">
                              {plan.attachmentName ??
                                (plan.type === 'TEACHING_BOOK'
                                  ? 'Foto Buku KBM'
                                  : 'Dokumen perangkat ajar')}
                            </p>
                            {plan.attachmentSize ? (
                              <p className="mt-1 text-xs text-muted">
                                {formatFileSize(plan.attachmentSize)}
                              </p>
                            ) : null}
                          </div>
                          <Button
                            className={previewingAttachment ? 'w-full sm:w-auto disabled:border-blue-700 disabled:bg-blue-600 disabled:text-white dark:disabled:border-blue-500 dark:disabled:bg-blue-600 dark:disabled:text-white' : 'w-full sm:w-auto'}
                            disabled={previewingAttachment}
                            onClick={() => void openAttachment(plan)}
                            size="sm"
                            variant={previewingAttachment && (plan.attachmentName?.toLowerCase().endsWith('.docx') || plan.attachmentMimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') ? 'info' : 'outline'}
                          >
                            {previewingAttachment && (plan.attachmentName?.toLowerCase().endsWith('.docx') || plan.attachmentMimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') ? <><Loader2 className="h-4 w-4 animate-spin" /> Menyiapkan pratinjau...</> : plan.type === 'TEACHING_BOOK' ? 'Pratinjau Foto' : 'Pratinjau Dokumen'}
                          </Button>
                        </div>
                      ) : (
                        <p className="mt-2 text-sm text-muted">
                          Belum ada dokumen yang diunggah.
                        </p>
                      )}
                      {plan.status === 'DRAFT' ||
                      plan.status === 'REVISION_REQUESTED' ? (
                        <div className="mt-4 space-y-3 border-t border-slate-100 pt-4 dark:border-slate-700">
                          <label className="block text-sm font-bold text-slate-800 dark:text-slate-100">
                            {selectedAttachments[plan.id]
                              ? 'Berkas baru dipilih'
                              : 'Pilih dokumen untuk diunggah atau mengganti lampiran'}
                          </label>
                          <input
                            accept={getAttachmentAccept(plan.type)}
                            className="block w-full min-w-0 cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:font-bold file:text-slate-800 hover:file:bg-slate-200 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:file:bg-slate-800 dark:file:text-slate-100"
                            disabled={uploadingPlanId === plan.id}
                            onChange={(event) =>
                              setSelectedAttachments((current) => ({
                                ...current,
                                [plan.id]: event.target.files?.[0] ?? null,
                              }))
                            }
                            type="file"
                          />
                          <p className="text-xs text-muted">
                            Format pratinjau: <strong>{plan.type === 'TEACHING_BOOK' ? 'JPG/JPEG, PNG, WebP' : 'DOCX dan PDF'}</strong>.
                          </p>
                          {selectedAttachments[plan.id] ? (
                            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                              <p className="break-words text-sm font-bold text-slate-900 dark:text-slate-100">
                                {selectedAttachments[plan.id]!.name}
                              </p>
                              <p className="mt-1 text-xs text-muted">
                                {formatFileSize(
                                  selectedAttachments[plan.id]!.size
                                )}{' '}
                                · Belum diunggah
                              </p>
                              <Button
                                className="mt-3 w-full sm:w-auto"
                                onClick={() =>
                                  void previewSelectedAttachment(selectedAttachments[plan.id]!)
                                }
                                disabled={previewingAttachment}
                                size="sm"
                                variant="outline"
                              >
                                {previewingAttachment ? <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Menyiapkan pratinjau...</> : 'Pratinjau berkas terpilih'}
                              </Button>
                            </div>
                          ) : null}
                          <p className="text-xs text-muted">
                            Pilih berkas, periksa pratinjau, lalu tekan tombol
                            kirim. Lampiran baru akan diunggah saat pengajuan
                            dikirim.
                          </p>
                          <Button
                            className="w-full sm:w-auto"
                            disabled={
                              uploadingPlanId === plan.id ||
                              (!selectedAttachments[plan.id] &&
                                !hasPlanAttachment(plan))
                            }
                            onClick={() => void submitPlan(plan)}
                            size="md"
                          >
                            {uploadingPlanId === plan.id
                              ? 'Mengunggah & mengirim...'
                              : 'Kirim ke KS'}
                          </Button>
                        </div>
                      ) : null}
                    </div>
                  </SurfaceCard>
                ))}
              {!visiblePlans.some((plan) => plan.status !== 'APPROVED') ? (
                <EmptyState
                  className="py-4"
                  title="Tidak ada riwayat pengajuan."
                />
              ) : null}
            </section>
          </>
        ) : null}
      </div>
      {attachmentPreview ? createPortal((
        <div className="fixed inset-0 z-[130] flex items-center justify-center bg-slate-950/80 p-2 sm:p-5" role="dialog" aria-modal="true" aria-label="Pratinjau lampiran">
          <div className="relative z-10 flex h-[94dvh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-slate-900">
            <div className="relative z-20 flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-700">
              <div className="min-w-0">
                <p className="text-sm font-black text-slate-900 dark:text-slate-100">Pratinjau Berkas</p>
                <p className="truncate text-xs text-muted">{attachmentPreview.name}</p>
              </div>
              <Button size="sm" variant="outline" onClick={() => {
                if (attachmentPreview.revokeUrl) URL.revokeObjectURL(attachmentPreview.url);
                setAttachmentPreview(null);
              }}>Tutup</Button>
            </div>
            <div className="relative z-0 min-h-0 flex-1 bg-slate-100 dark:bg-slate-950">
              {attachmentPreview.mimeType.startsWith('image/') ? (
                <div className="flex h-full items-center justify-center overflow-auto p-3">
                  <img src={attachmentPreview.url} alt={attachmentPreview.name} className="max-h-full max-w-full object-contain" />
                </div>
              ) : (
                <iframe title={attachmentPreview.name} src={attachmentPreview.url} className="h-full w-full border-0" />
              )}
            </div>
          </div>
        </div>
      ), document.body) : null}
    </section>
  );
}

function isInlinePreviewSupported(fileName: string, mimeType: string) {
  const extension = fileName.toLowerCase().split('.').pop() ?? '';
  return mimeType === 'application/pdf' || extension === 'pdf' || extension === 'docx' ||
    ['image/jpeg', 'image/png', 'image/webp'].includes(mimeType) ||
    ['jpg', 'jpeg', 'png', 'webp'].includes(extension);
}

function Select({
  label,
  onChange,
  options,
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  options: Array<{ label: string; value: string }>;
  value: string;
}) {
  return (
    <FormField label={label}>
      <select
        className={`${fieldClass} font-normal`}
        onChange={(event) => onChange(event.target.value)}
        value={value}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FormField>
  );
}

function Field({
  label,
  onChange,
  placeholder,
  required,
  type = 'text',
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  type?: string;
  value: string;
}) {
  return (
    <FormField label={label}>
      <input
        className={`${fieldClass} font-normal`}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        required={required}
        type={type}
        value={value}
      />
    </FormField>
  );
}
