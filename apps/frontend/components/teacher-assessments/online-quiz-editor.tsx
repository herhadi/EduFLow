'use client';
import { QuizResultsPanel } from './quiz-results-panel';

import { useEffect, useState } from 'react';
import { api, type Assessment } from '../../lib/api';
import type { OnlineQuizDraft, QuizQuestionDraft } from '../../lib/api-modules/quiz-api';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { fieldClass, FormField } from '../ui/form';
import { useToast } from '../ui/toast';

const formatDateTimeLocal = (value?: string | Date | null) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (part: number) => String(part).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

type StudentOverrideDraft = { attemptsAllowed: number; opensAt: string; closesAt: string; reason: string };

const emptyQuestion = (): QuizQuestionDraft => ({
  type: 'SINGLE_CHOICE',
  prompt: '',
  points: 1,
  position: 0,
  options: [{ label: '', isCorrect: true }, { label: '', isCorrect: false }],
});

export function OnlineQuizEditor({ assessment }: { assessment: Assessment }) {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [quizId, setQuizId] = useState<string | null>(null);
  const [published, setPublished] = useState(false);
  const [form, setForm] = useState<OnlineQuizDraft>({
    instructions: '',
    durationMinutes: 30,
    defaultAttempts: 1,
    gradingPolicy: 'HIGHEST',
    shuffleQuestions: false,
    shuffleOptions: false,
    questions: [emptyQuestion()],
  });
  const [studentOverrides, setStudentOverrides] = useState<Record<string, StudentOverrideDraft>>({});
  const [selectedOverrideStudentId, setSelectedOverrideStudentId] = useState('');

  useEffect(() => {
    let active = true;
    api.getAssessmentQuiz(assessment.id).then((response) => {
      if (!active) return;
      const quiz = response.data.quiz;
      if (quiz) {
        setQuizId(quiz.id);
        setPublished(Boolean(quiz.isPublished));
        setForm({
          instructions: quiz.instructions ?? '',
          durationMinutes: quiz.durationMinutes ?? null,
          opensAt: formatDateTimeLocal(quiz.opensAt) || null,
          closesAt: formatDateTimeLocal(quiz.closesAt) || null,
          defaultAttempts: quiz.defaultAttempts,
          gradingPolicy: quiz.gradingPolicy,
          shuffleQuestions: quiz.shuffleQuestions,
          shuffleOptions: quiz.shuffleOptions,
          questions: quiz.questions.map((q: any) => ({
            type: q.type,
            prompt: q.prompt,
            points: Number(q.points),
            position: q.position,
            options: (q.options ?? []).map((o: any) => ({ label: o.label, isCorrect: o.isCorrect })),
          })),
        });
        const next: Record<string, StudentOverrideDraft> = {};
        for (const item of quiz.studentOverrides ?? []) next[item.studentId] = {
          attemptsAllowed: item.attemptsAllowed,
          opensAt: formatDateTimeLocal(item.opensAt),
          closesAt: formatDateTimeLocal(item.closesAt),
          reason: item.reason ?? '',
        };
        setStudentOverrides(next);
        setSelectedOverrideStudentId(Object.keys(next)[0] ?? '');
      }
    }).catch((error) => {
      toast.error(error instanceof Error ? error.message : 'Pengaturan kuis gagal dimuat.');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [assessment.id]);

  function updateQuestion(index: number, patch: Partial<QuizQuestionDraft>) {
    setForm((current) => ({ ...current, questions: current.questions.map((q, i) => i === index ? { ...q, ...patch } : q) }));
  }

  function updateOption(questionIndex: number, optionIndex: number, patch: { label?: string; isCorrect?: boolean }) {
    setForm((current) => ({
      ...current,
      questions: current.questions.map((q, i) => i !== questionIndex ? q : {
        ...q,
        options: q.options.map((option, j) => {
          if (j !== optionIndex) return q.type === 'SINGLE_CHOICE' && patch.isCorrect ? { ...option, isCorrect: false } : option;
          return { ...option, ...patch };
        }),
      }),
    }));
  }

  async function save() {
    if (form.questions.some((q) => !q.prompt.trim())) {
      toast.warning('Isi pertanyaan untuk semua soal terlebih dahulu.');
      return;
    }
    if (form.questions.some((q) => q.type !== 'SHORT_ANSWER' && (q.options.length < 2 || q.options.some((o) => !o.label.trim())))) {
      toast.warning('Setiap soal pilihan harus memiliki minimal dua opsi yang terisi.');
      return;
    }
    setSaving(true);
    try {
      const response = await api.saveAssessmentQuiz(assessment.id, {
        ...form,
        opensAt: form.opensAt ? new Date(form.opensAt).toISOString() : null,
        closesAt: form.closesAt ? new Date(form.closesAt).toISOString() : null,
        questions: form.questions.map((q, i) => ({ ...q, position: i, options: q.type === 'SHORT_ANSWER' ? [] : q.options })),
      });
      setQuizId(response.data.id);
      toast.success('Konfigurasi kuis berhasil disimpan.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Kuis gagal disimpan.');
    } finally {
      setSaving(false);
    }
  }

  async function publish() {
    if (!quizId) return;
    setPublishing(true);
    try {
      await api.publishAssessmentQuiz(assessment.id);
      setPublished(true);
      toast.success('Kuis berhasil dipublikasikan.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Kuis gagal dipublikasikan.');
    } finally {
      setPublishing(false);
    }
  }

  async function saveOverrides() {
    const overrides = (assessment.scores ?? []).flatMap((score) => {
      const item = studentOverrides[score.studentId];
      if (!item) return [];
      const attemptsAllowed = item.attemptsAllowed || form.defaultAttempts;
      const hasOverride = attemptsAllowed !== form.defaultAttempts || Boolean(item.opensAt || item.closesAt);
      if (!hasOverride) return [];
      return [{
        studentId: score.studentId,
        attemptsAllowed,
        opensAt: item.opensAt ? new Date(item.opensAt).toISOString() : null,
        closesAt: item.closesAt ? new Date(item.closesAt).toISOString() : null,
        reason: item.reason.trim() || 'Pengecualian guru',
      }];
    });
    try {
      await api.saveQuizOverrides(assessment.id, overrides);
      toast.success('Pengaturan kesempatan khusus siswa disimpan.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Pengecualian gagal disimpan.');
    }
  }

  if (loading) return <p className="py-4 text-sm text-muted">Memuat pengaturan kuis...</p>;

  return (
    <Card className="mt-3 border border-violet-200 bg-violet-50/40 dark:border-violet-400/20 dark:bg-violet-950/20">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-black text-slate-900 dark:text-slate-100">Kuis Online</h4>
          <p className="mt-1 text-xs text-muted">Alur penilaian manual tetap tersedia. Pengaturan ini menambahkan mode kuis untuk komponen nilai yang sama.</p>
        </div>
        <Badge>{published ? 'Dipublikasikan' : quizId ? 'Draft kuis' : 'Belum disimpan'}</Badge>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <FormField label="Instruksi untuk siswa"><textarea className={fieldClass} rows={2} disabled={published} value={form.instructions ?? ''} onChange={(e) => setForm((s) => ({ ...s, instructions: e.target.value }))} /></FormField>
        <FormField label="Durasi (menit, kosong = tanpa batas)"><input className={fieldClass} type="number" min={1} max={600} disabled={published} value={form.durationMinutes ?? ''} onChange={(e) => setForm((s) => ({ ...s, durationMinutes: e.target.value ? Number(e.target.value) : null }))} /></FormField>
        <FormField label="Mulai tersedia"><input className={fieldClass} type="datetime-local" disabled={published} value={form.opensAt ?? ''} onChange={(e) => setForm((s) => ({ ...s, opensAt: e.target.value || null }))} /></FormField>
        <FormField label="Batas akhir"><input className={fieldClass} type="datetime-local" disabled={published} value={form.closesAt ?? ''} onChange={(e) => setForm((s) => ({ ...s, closesAt: e.target.value || null }))} /></FormField>
        <FormField label="Kesempatan default"><input className={fieldClass} type="number" min={1} max={20} disabled={published} value={form.defaultAttempts} onChange={(e) => setForm((s) => ({ ...s, defaultAttempts: Math.max(1, Number(e.target.value)) }))} /></FormField>
        <FormField label="Nilai yang digunakan"><select className={fieldClass} disabled={published} value={form.gradingPolicy} onChange={(e) => setForm((s) => ({ ...s, gradingPolicy: e.target.value as OnlineQuizDraft['gradingPolicy'] }))}><option value="HIGHEST">Nilai tertinggi</option><option value="LATEST">Percobaan terakhir</option><option value="FIRST">Percobaan pertama</option></select></FormField>
      </div>

      <div className="mt-3 flex flex-wrap gap-4 text-xs font-semibold">
        <label className="flex items-center gap-2"><input type="checkbox" disabled={published} checked={form.shuffleQuestions} onChange={(e) => setForm((s) => ({ ...s, shuffleQuestions: e.target.checked }))} />Acak urutan soal</label>
        <label className="flex items-center gap-2"><input type="checkbox" disabled={published} checked={form.shuffleOptions} onChange={(e) => setForm((s) => ({ ...s, shuffleOptions: e.target.checked }))} />Acak opsi</label>
      </div>

      <div className="mt-4 space-y-3">
        {form.questions.map((question, index) => (
          <section className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900" key={index}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-black">Soal {index + 1}</p>
              <div className="flex gap-2">
                <select className={fieldClass + ' !w-auto !py-1.5 text-xs'} disabled={published} value={question.type} onChange={(e) => updateQuestion(index, { type: e.target.value as QuizQuestionDraft['type'], options: e.target.value === 'SHORT_ANSWER' ? [] : question.options.length ? question.options : [{ label: '', isCorrect: true }, { label: '', isCorrect: false }] })}>
                  <option value="SINGLE_CHOICE">Pilihan tunggal</option><option value="MULTIPLE_CHOICE">Pilihan jamak</option><option value="SHORT_ANSWER">Isian singkat</option>
                </select>
                <button className="text-xs font-bold text-red-600 disabled:opacity-40" disabled={published || form.questions.length === 1} onClick={() => setForm((s) => ({ ...s, questions: s.questions.filter((_, i) => i !== index) }))} type="button">Hapus</button>
              </div>
            </div>
            <textarea className={fieldClass + ' mt-2'} rows={2} disabled={published} placeholder="Tulis pertanyaan..." value={question.prompt} onChange={(e) => updateQuestion(index, { prompt: e.target.value })} />
            <div className="mt-2 flex max-w-40 items-center gap-2"><span className="text-xs text-muted">Bobot</span><input className={fieldClass} type="number" min={0.01} step={0.25} disabled={published} value={question.points} onChange={(e) => updateQuestion(index, { points: Number(e.target.value) })} /></div>
            {question.type !== 'SHORT_ANSWER' ? (
              <div className="mt-3 space-y-2">
                {question.options.map((option, optionIndex) => (
                  <div className="flex items-center gap-2" key={optionIndex}>
                    <input aria-label="Kunci jawaban" type={question.type === 'SINGLE_CHOICE' ? 'radio' : 'checkbox'} checked={option.isCorrect} disabled={published} onChange={(e) => updateOption(index, optionIndex, { isCorrect: e.target.checked })} />
                    <input className={fieldClass} disabled={published} placeholder={'Opsi ' + (optionIndex + 1)} value={option.label} onChange={(e) => updateOption(index, optionIndex, { label: e.target.value })} />
                    <button className="text-xs text-red-600 disabled:opacity-40" disabled={published || question.options.length <= 2} onClick={() => updateQuestion(index, { options: question.options.filter((_, i) => i !== optionIndex) })} type="button">×</button>
                  </div>
                ))}
                <button className="text-xs font-bold text-brand-700 dark:text-blue-300" disabled={published} onClick={() => updateQuestion(index, { options: [...question.options, { label: '', isCorrect: false }] })} type="button">+ Tambah opsi</button>
                <p className="text-[11px] text-muted">Centang jawaban yang benar. Pilihan jamak dapat memiliki lebih dari satu kunci.</p>
              </div>
            ) : <p className="mt-2 text-xs text-muted">Jawaban isian diperiksa oleh guru.</p>}
          </section>
        ))}
        <Button disabled={published} onClick={() => setForm((s) => ({ ...s, questions: [...s.questions, { ...emptyQuestion(), position: s.questions.length }] }))} variant="outline">+ Tambah Soal</Button>
      </div>

      {!published ? (
        <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-slate-200 pt-3 dark:border-slate-700">
          <Button disabled={saving} onClick={() => void save()} variant="outline">{saving ? 'Menyimpan...' : 'Simpan Draft Kuis'}</Button>
          <Button disabled={!quizId || publishing} onClick={() => void publish()}>{publishing ? 'Mempublikasikan...' : 'Publikasikan Kuis'}</Button>
        </div>
      ) : null}

      {quizId ? (
        <div className="mt-4 border-t border-dashed border-slate-300 pt-3 dark:border-slate-700">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h5 className="text-xs font-black">Pengecualian Kesempatan per Siswa</h5>
              <p className="mt-1 text-xs text-muted">Pilih hanya siswa yang membutuhkan kesempatan atau jadwal khusus. Siswa lain tetap mengikuti pengaturan kuis umum.</p>
            </div>
            <Badge>{Object.values(studentOverrides).filter((item) => item.attemptsAllowed !== form.defaultAttempts || item.opensAt || item.closesAt).length} siswa diatur</Badge>
          </div>
          <div className="mt-3 max-w-xl">
            <FormField label="Pilih siswa untuk diberi pengecualian">
              <select className={fieldClass} value={selectedOverrideStudentId} onChange={(e) => setSelectedOverrideStudentId(e.target.value)}>
                <option value="">-- Pilih siswa --</option>
                {(assessment.scores ?? []).map((score) => (
                  <option key={score.studentId} value={score.studentId}>{score.student.name}</option>
                ))}
              </select>
            </FormField>
          </div>
          {selectedOverrideStudentId ? (() => {
            const score = (assessment.scores ?? []).find((item) => item.studentId === selectedOverrideStudentId);
            if (!score) return <p className="mt-2 text-xs text-muted">Data siswa tidak ditemukan.</p>;
            const item = studentOverrides[score.studentId] ?? { attemptsAllowed: form.defaultAttempts, opensAt: '', closesAt: '', reason: '' };
            const hasOverride = item.attemptsAllowed !== form.defaultAttempts || Boolean(item.opensAt || item.closesAt);
            return (
              <div className="mt-3 max-w-3xl rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold">Pengaturan khusus: {score.student.name}</p>
                  {hasOverride ? <Badge>Sudah diatur</Badge> : <Badge>Belum ada pengecualian</Badge>}
                </div>
                <div className="grid gap-2 sm:grid-cols-3">
                  <FormField label="Kesempatan"><input className={fieldClass} type="number" min={1} max={20} value={item.attemptsAllowed} onChange={(e) => setStudentOverrides((current) => ({ ...current, [score.studentId]: { ...item, attemptsAllowed: Math.max(1, Math.min(20, Number(e.target.value) || 1)) } }))} /></FormField>
                  <FormField label="Mulai khusus"><input className={fieldClass} type="datetime-local" value={item.opensAt} onChange={(e) => setStudentOverrides((current) => ({ ...current, [score.studentId]: { ...item, opensAt: e.target.value } }))} /></FormField>
                  <FormField label="Batas akhir khusus"><input className={fieldClass} type="datetime-local" value={item.closesAt} onChange={(e) => setStudentOverrides((current) => ({ ...current, [score.studentId]: { ...item, closesAt: e.target.value } }))} /></FormField>
                </div>
                <div className="mt-2">
                  <FormField label="Alasan (opsional)"><input className={fieldClass} maxLength={500} value={item.reason} placeholder="Contoh: izin sakit / susulan" onChange={(e) => setStudentOverrides((current) => ({ ...current, [score.studentId]: { ...item, reason: e.target.value } }))} /></FormField>
                </div>
                <p className="mt-2 text-[11px] text-muted">Kosongkan waktu khusus agar mengikuti jadwal kuis umum. Untuk menghapus pengecualian, kembalikan kesempatan ke nilai default dan kosongkan kedua waktu khusus.</p>
              </div>
            );
          })() : <p className="mt-2 rounded-lg bg-slate-100 p-3 text-xs text-muted dark:bg-slate-800">Belum memilih siswa. Daftar siswa baru ditampilkan setelah memilih nama di atas.</p>}
          <div className="mt-3 flex justify-end"><Button onClick={() => void saveOverrides()} size="sm" variant="outline">Simpan Pengecualian</Button></div>
        </div>
      ) : null}
      {quizId ? <QuizResultsPanel assessmentId={assessment.id} /> : null}
    </Card>
  );
}
