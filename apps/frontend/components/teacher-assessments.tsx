'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  api,
  type Assessment,
  type AssessmentExcelPreview,
  type DailyAgenda,
  type SchoolClass,
  type SchoolYear,
  type Semester,
  type Subject,
} from '../lib/api';
import { getPreferredSchoolYear, getPreferredSemester } from '../lib/school-year';
import { AssessmentFormCard } from './teacher-assessments/assessment-form-card';
import { AssessmentListCard } from './teacher-assessments/assessment-list-card';
import {
  getEmptyAssessmentForm,
  toScoreDraft,
  type ScoreDraft,
} from './teacher-assessments/teacher-assessment-utils';
import { Button } from './ui/button';
import { SurfaceCard } from './ui/card';
import { LoadingState } from './ui/loading';
import { useToast } from './ui/toast';
import { getSchoolDateKey, getSchoolMonthRange } from '../lib/school-time';
import { PrintPreview } from './print/print-preview';

export function TeacherAssessments() {
  const toast = useToast();
  const [schoolYears, setSchoolYears] = useState<SchoolYear[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [statusFilters, setStatusFilters] = useState<string[]>([]);
  const [agendas, setAgendas] = useState<DailyAgenda[]>([]);
  const [selectedAgendaId, setSelectedAgendaId] = useState<string | null>(null);
  const [selectedAssessment, setSelectedAssessment] = useState<Assessment | null>(null);
  const [scoreDraft, setScoreDraft] = useState<ScoreDraft>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState<'monthly' | 'semester' | null>(null);
  const [previewing, setPreviewing] = useState<'monthly' | 'semester' | null>(null);
  const [exportPreview, setExportPreview] = useState<AssessmentExcelPreview | null>(null);
  const [previewPayload, setPreviewPayload] = useState<ReturnType<typeof getExportPayload> | null>(null);
  const [form, setForm] = useState(getEmptyAssessmentForm);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const statuses = (params.get('status') ?? '').split(',').filter((status) => ['DRAFT', 'REVISION_REQUESTED', 'SUBMITTED', 'LOCKED'].includes(status));
    setStatusFilters(statuses);
  }, []);

  const visibleAssessments = statusFilters.length
    ? assessments.filter((assessment) => statusFilters.includes(assessment.status))
    : assessments;

  const selectedSchoolYearClasses = useMemo(
    () => classes.filter((schoolClass) => schoolClass.schoolYearId === form.schoolYearId),
    [classes, form.schoolYearId],
  );
  const selectedSchoolYearSemesters = useMemo(
    () => semesters.filter((semester) => semester.schoolYearId === form.schoolYearId),
    [semesters, form.schoolYearId],
  );
  const selectedSchoolYear = useMemo(
    () => schoolYears.find((schoolYear) => schoolYear.id === form.schoolYearId),
    [schoolYears, form.schoolYearId],
  );
  const selectedSemester = useMemo(
    () => semesters.find((semester) => semester.id === form.semesterId),
    [semesters, form.semesterId],
  );
  const selectedClass = useMemo(
    () => classes.find((schoolClass) => schoolClass.id === form.classId),
    [classes, form.classId],
  );
  const selectedSubject = useMemo(
    () => subjects.find((subject) => subject.id === form.subjectId),
    [subjects, form.subjectId],
  );

  async function loadInitial() {
    setLoading(true);

    try {
      const [schoolYearResponse, semesterResponse, classResponse, subjectResponse, assessmentResponse, agendaResponse] =
        await Promise.all([
          api.getSchoolYears(),
          api.getSemesters(),
          api.getClasses(),
          api.getMySubjects(),
          api.getMyAssessments(),
          api.getMyAgendas(),
        ]);
      const nextSchoolYears = schoolYearResponse.data;
      const defaultSchoolYear = getPreferredSchoolYear(nextSchoolYears);
      const defaultSemester = defaultSchoolYear
        ? getPreferredSemester(semesterResponse.data, defaultSchoolYear.id)
        : undefined;

      setSchoolYears(nextSchoolYears);
      setSemesters(semesterResponse.data);
      setClasses(classResponse.data);
      setSubjects(subjectResponse.data);
      setAssessments(assessmentResponse.data);
      setAgendas(agendaResponse.data);
      setForm((current) => ({
        ...current,
        schoolYearId: current.schoolYearId || defaultSchoolYear?.id || '',
        semesterId: current.semesterId || defaultSemester?.id || '',
        classId: current.classId || classResponse.data.find((item) => item.schoolYearId === defaultSchoolYear?.id)?.id || '',
        subjectId: current.subjectId || subjectResponse.data[0]?.id || '',
      }));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Data penilaian gagal dimuat.');
    } finally {
      setLoading(false);
    }
  }

  async function refreshAssessments() {
    const response = await api.getMyAssessments();
    setAssessments(response.data);
  }

  async function createAssessment() {
    if (!form.schoolYearId || !form.semesterId || !form.classId || !form.subjectId || !form.title.trim()) {
      toast.warning('Lengkapi tahun ajaran, semester, kelas, mapel, dan judul.', 'Data Belum Lengkap');
      return;
    }

    setSaving(true);
    try {
      const response = await api.createAssessment({
        ...form,
        agendaId: selectedAgendaId ?? undefined,
        title: form.title.trim(),
        notes: form.notes.trim() || undefined,
      });
      toast.success(response.message ?? 'Komponen nilai dibuat.');
      setSelectedAssessment(response.data);
      setScoreDraft(toScoreDraft(response.data.scores ?? []));
      setForm((current) => ({ ...current, title: '', notes: '' }));
      setSelectedAgendaId(null);
      await refreshAssessments();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Komponen nilai gagal dibuat.');
    } finally {
      setSaving(false);
    }
  }

  async function openAssessment(id: string) {
    if (selectedAssessment?.id === id) {
      setSelectedAssessment(null);
      setScoreDraft({});
      return;
    }

    try {
      const response = await api.getAssessment(id);
      setSelectedAssessment(response.data);
      setScoreDraft(toScoreDraft(response.data.scores ?? []));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Detail nilai gagal dimuat.');
    }
  }

  async function saveScores() {
    if (!selectedAssessment) {
      return;
    }

    setSaving(true);
    try {
      const assessment = await persistScores();
      toast.success('Draft nilai disimpan.');
      setSelectedAssessment(assessment);
      setScoreDraft(toScoreDraft(assessment.scores ?? []));
      await refreshAssessments();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Nilai gagal disimpan.');
    } finally {
      setSaving(false);
    }
  }

  async function submitScores() {
    if (!selectedAssessment) {
      return;
    }

    setSaving(true);
    try {
      await persistScores();
      const response = await api.submitAssessment(selectedAssessment.id);
      toast.success(response.message ?? 'Nilai disubmit.');
      setSelectedAssessment(response.data);
      setScoreDraft(toScoreDraft(response.data.scores ?? []));
      await refreshAssessments();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Submit nilai gagal.');
    } finally {
      setSaving(false);
    }
  }

  async function persistScores() {
    if (!selectedAssessment) {
      throw new Error('Pilih komponen nilai terlebih dahulu.');
    }

    const response = await api.saveAssessmentScores(selectedAssessment.id, {
      scores: Object.entries(scoreDraft).map(([scoreId, value]) => ({
        scoreId,
        score: value.score.trim() === '' ? null : Number(value.score),
        notes: value.notes.trim() || null,
      })),
    });

    return response.data;
  }

  function getSelectedExportPayload(period: 'monthly' | 'semester') {
    if (!form.schoolYearId || !form.semesterId || !form.classId || !form.subjectId) {
      return null;
    }

    return getExportPayload({
      classId: form.classId,
      period,
      schoolYearId: form.schoolYearId,
      semesterId: form.semesterId,
      subjectId: form.subjectId,
      valueDate: form.assessmentDate,
    });
  }

  async function previewExcel(period: 'monthly' | 'semester') {
    const payload = getSelectedExportPayload(period);

    if (!payload) {
      toast.warning('Pilih tahun ajaran, semester, kelas, dan mapel sebelum preview.', 'Filter Belum Lengkap');
      return;
    }

    setPreviewing(period);

    try {
      const response = await api.getAssessmentExcelPreview(payload);
      setExportPreview(response.data);
      setPreviewPayload(payload);
      toast.success('Preview rekap nilai siap.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Preview nilai gagal.');
    } finally {
      setPreviewing(null);
    }
  }

  async function exportExcel() {
    if (!previewPayload) {
      toast.warning('Preview rekap terlebih dahulu sebelum download Excel.', 'Preview Belum Ada');
      return;
    }

    setExporting(previewPayload.period);

    try {
      await api.downloadAssessmentExcel(previewPayload);
      toast.success('File Excel nilai harian sedang didownload.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Export nilai gagal.');
    } finally {
      setExporting(null);
    }
  }

  useEffect(() => {
    void loadInitial();
  }, []);

  useEffect(() => {
    const nextSemester = getPreferredSemester(selectedSchoolYearSemesters, form.schoolYearId);
    const nextClass = selectedSchoolYearClasses[0];

    setForm((current) => ({
      ...current,
      semesterId: selectedSchoolYearSemesters.some((semester) => semester.id === current.semesterId)
        ? current.semesterId
        : nextSemester?.id ?? '',
      classId: selectedSchoolYearClasses.some((schoolClass) => schoolClass.id === current.classId)
        ? current.classId
        : nextClass?.id ?? '',
    }));
  }, [form.schoolYearId, selectedSchoolYearClasses, selectedSchoolYearSemesters]);

  if (loading) {
    return (
      <LoadingState className="mt-6" label="Memuat penilaian..." />
    );
  }

  return (
    <section className="mt-4 space-y-3">
      <AssessmentFormCard
        classes={selectedSchoolYearClasses}
        form={form}
        onCreate={() => void createAssessment()}
        saving={saving}
        schoolYears={schoolYears}
        semesters={selectedSchoolYearSemesters}
        setForm={setForm}
        subjects={subjects}
      />

      <SurfaceCard>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-black tracking-[0.12em] text-brand-600 uppercase">Export Excel</p>
            <h2 className="mt-1 text-xl font-black text-slate-900 dark:text-slate-100">Rekap Nilai Harian</h2>
            <p className="mt-1 text-sm text-muted">
              {selectedClass?.name ?? 'Kelas belum dipilih'} · {selectedSubject?.name ?? 'Mapel belum dipilih'} · {selectedSemester ? (selectedSemester.type === 'ODD' ? 'Ganjil' : 'Genap') : 'Semester belum dipilih'} · {selectedSchoolYear?.name ?? 'Tahun ajaran belum dipilih'}
            </p>
            <p className="mt-2 text-xs font-semibold text-muted">
              File berisi sheet Rekap, Komponen, dan Catatan. Export bulanan memakai bulan dari tanggal komponen nilai.
            </p>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:min-w-80">
            <Button
              disabled={Boolean(previewing || exporting)}
              onClick={() => void previewExcel('monthly')}
              variant="outline"
            >
              {previewing === 'monthly' ? 'Memuat...' : 'Preview Bulanan'}
            </Button>
            <Button
              disabled={Boolean(previewing || exporting)}
              onClick={() => void previewExcel('semester')}
            >
              {previewing === 'semester' ? 'Memuat...' : 'Preview Semester'}
            </Button>
          </div>
        </div>
      </SurfaceCard>

      {exportPreview ? (
        <PrintPreview
          title={previewPayload?.period === 'monthly' ? 'Rekap Nilai Harian Bulanan' : 'Rekap Nilai Harian Semester'}
          pages={[<AssessmentExcelPreviewPage key={exportPreview.filename} preview={exportPreview} />]}
          paperSize="A4_LANDSCAPE"
          paperId="teacher-assessment-export-preview"
          footerText="Rekap nilai harian"
          onClose={() => setExportPreview(null)}
          onDownloadExcel={() => void exportExcel()}
          contentFlows
        />
      ) : null}

      {statusFilters.length ? (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm dark:border-amber-400/20 dark:bg-amber-400/10">
          <span className="font-bold text-amber-900 dark:text-amber-100">Menampilkan penilaian: {statusFilters.map((status) => status === 'REVISION_REQUESTED' ? 'Perlu revisi' : status === 'DRAFT' ? 'Draft' : status).join(', ')}</span>
          <a className="font-bold text-brand-700 underline dark:text-blue-200" href="/teacher/assessments">Tampilkan semua</a>
        </div>
      ) : null}
      <AssessmentListCard
        agendas={statusFilters.length ? agendas : agendas.filter((agenda) => agenda.class.id === form.classId && agenda.subject.id === form.subjectId && agenda.semesterId === form.semesterId)}
        assessments={statusFilters.length ? visibleAssessments : visibleAssessments.filter((assessment) => assessment.classId === form.classId && assessment.subjectId === form.subjectId && assessment.semesterId === form.semesterId)}
        onUseAgenda={(agenda) => {
          setSelectedAgendaId(agenda.id);
          setForm((current) => ({ ...current, schoolYearId: agenda.class.schoolYearId, classId: agenda.class.id, subjectId: agenda.subject.id, assessmentDate: agenda.date.slice(0, 10) }));
          toast.success('Agenda dipilih. Buka Atur Komponen untuk mengisi judul dan membuat penilaian.');
        }}
        draft={scoreDraft}
        onDraftChange={setScoreDraft}
        onOpen={(id) => void openAssessment(id)}
        onSave={() => void saveScores()}
        onSubmit={() => void submitScores()}
        saving={saving}
        selectedAssessment={selectedAssessment}
      />
    </section>
  );
}

function AssessmentExcelPreviewPage({ preview }: { preview: AssessmentExcelPreview }) {
  const columns = Object.keys(preview.recap[0] ?? {});
  return (
    <div className="text-slate-900">
      <header className="mb-4 border-b border-slate-300 pb-3">
        <h1 className="text-lg font-black">Rekap Nilai Harian</h1>
        <p className="mt-1 text-xs font-semibold">
          {Object.entries(preview.meta).map(([key, value]) => `${key}: ${value}`).join(' - ')}
        </p>
      </header>
      <table className="w-full border-collapse text-[9px]">
        <thead><tr>{columns.map((column) => <th className="border border-slate-400 bg-slate-100 px-2 py-1 text-left font-black" key={column}>{column}</th>)}</tr></thead>
        <tbody>{preview.recap.map((row, index) => (
          <tr key={index}>{columns.map((column) => <td className="border border-slate-300 px-2 py-1" key={column}>{row[column] ?? '-'}</td>)}</tr>
        ))}</tbody>
      </table>
      <p className="mt-3 text-[9px] font-semibold">
        {preview.recap.length} siswa - Komponen: {preview.components.length} baris - Catatan: {preview.notes.length} baris
      </p>
    </div>
  );
}

function getExportPayload({
  classId,
  period,
  schoolYearId,
  semesterId,
  subjectId,
  valueDate,
}: {
  classId: string;
  period: 'monthly' | 'semester';
  schoolYearId: string;
  semesterId: string;
  subjectId: string;
  valueDate: string;
}) {
  const monthRange = period === 'monthly' ? getMonthRange(valueDate) : undefined;

  return {
    classId,
    from: monthRange?.from,
    period,
    schoolYearId,
    semesterId,
    subjectId,
    to: monthRange?.to,
  };
}

function getMonthRange(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return getSchoolMonthRange();
  const [year, month] = getSchoolDateKey(date).split('-').map(Number);
  return getSchoolMonthRange(new Date(Date.UTC(year, month - 1, 1, 12)));
}

function formatDateInput(date: Date) { return getSchoolDateKey(date); }
