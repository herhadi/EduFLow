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
  isShuffleable: true,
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
  const [questionEditorOpen, setQuestionEditorOpen] = useState(false);
  const [activeQuestionIndex, setActiveQuestionIndex] = useState(0);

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
            isShuffleable: q.isShuffleable ?? true,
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
        <div className="min-w-48"><FormField label="Urutan soal"><select className={fieldClass} disabled={published} value={form.shuffleQuestions ? "RANDOM" : "NORMAL"} onChange={(e) => setForm((s) => ({ ...s, shuffleQuestions: e.target.value === "RANDOM" }))}><option value="NORMAL">Normal (sama untuk semua siswa)</option><option value="RANDOM">Acak per siswa</option></select></FormField></div><p className="max-w-xl self-end text-xs text-muted">Mode acak mengacak soal di dalam kategori jenis yang sama (pilihan tunggal, pilihan jamak, atau esai/isian). Soal yang saling berkaitan dapat ditandai agar tetap pada posisi aslinya.</p>
        <label className="flex items-center gap-2"><input type="checkbox" disabled={published} checked={form.shuffleOptions} onChange={(e) => setForm((s) => ({ ...s, shuffleOptions: e.target.checked }))} />Acak opsi</label>
      </div>

      <div className="mt-4 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-black">Daftar Soal</p>
            <p className="mt-1 text-xs text-muted">{form.questions.length} soal. Buka editor untuk menambah atau mengubah soal satu per satu.</p>
          </div>
          <Button disabled={published} onClick={() => { setActiveQuestionIndex(0); setQuestionEditorOpen(true); }} variant="outline">Kelola Soal ({form.questions.length})</Button>
        </div>

      </div>

      {questionEditorOpen && form.questions[activeQuestionIndex] ? (() => {
        const question = form.questions[activeQuestionIndex];
        const goTo = (index: number) => setActiveQuestionIndex(Math.max(0, Math.min(form.questions.length - 1, index)));
        return (
          <div className="fixed inset-0 z-[180] flex items-center justify-center bg-black/60 p-3 sm:p-6" role="dialog" aria-modal="true" aria-labelledby="quiz-question-editor-title">
            <section className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
              <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4 dark:border-slate-700">
                <div>
                  <p className="text-xs font-bold text-muted">EDITOR SOAL · {activeQuestionIndex + 1} DARI {form.questions.length}</p>
                  <h3 id="quiz-question-editor-title" className="mt-1 text-lg font-black">Soal {activeQuestionIndex + 1}</h3>
                </div>
                <div className="flex items-center gap-2">
                  <Badge>{question.type === 'SHORT_ANSWER' ? 'Isian singkat' : question.type === 'MULTIPLE_CHOICE' ? 'Pilihan jamak' : 'Pilihan tunggal'}</Badge>
                  <Button size="sm" variant="outline" onClick={() => setQuestionEditorOpen(false)}>Tutup</Button>
                </div>
              </header>
              <div className="flex min-h-0 flex-1 flex-col overflow-hidden md:flex-row">
                <aside className="max-h-36 shrink-0 overflow-y-auto border-b border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950/40 md:max-h-none md:w-64 md:border-b-0 md:border-r">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <p className="text-[11px] font-black uppercase tracking-wide text-muted">Daftar Pertanyaan</p>
                    <span className="text-[11px] font-bold text-muted">{form.questions.length}</span>
                  </div>
                  <div className="flex gap-2 overflow-x-auto pb-1 md:flex-col md:overflow-x-visible">
                    {form.questions.map((item, index) => (
                      <div key={index} className={`flex min-w-44 items-center gap-1 rounded-lg border p-1.5 md:min-w-0 ${activeQuestionIndex === index ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40' : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900'}`}>
                        <button type="button" onClick={() => goTo(index)} className="min-w-0 flex-1 text-left" aria-current={activeQuestionIndex === index ? 'step' : undefined}>
                          <span className="flex items-center gap-2"><span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 text-xs font-black dark:bg-slate-800">{index + 1}</span><span className="truncate text-xs font-bold">{item.prompt.trim() || 'Soal belum diisi'}</span></span>
                          <span className="mt-1 block pl-8 text-[10px] text-muted">{item.type === 'SHORT_ANSWER' ? 'Isian singkat' : item.type === 'MULTIPLE_CHOICE' ? 'Pilihan jamak' : 'Pilihan tunggal'}</span>
                        </button>
                        {!published ? <div className="flex shrink-0 flex-col">
                          <button type="button" aria-label={`Naikkan soal ${index + 1}`} disabled={index === 0} onClick={() => { setForm((current) => { const questions = [...current.questions]; [questions[index - 1], questions[index]] = [questions[index], questions[index - 1]]; return { ...current, questions }; }); if (activeQuestionIndex === index) setActiveQuestionIndex(index - 1); else if (activeQuestionIndex === index - 1) setActiveQuestionIndex(index); }} className="px-1 text-[10px] text-muted disabled:opacity-25">▲</button>
                          <button type="button" aria-label={`Turunkan soal ${index + 1}`} disabled={index === form.questions.length - 1} onClick={() => { setForm((current) => { const questions = [...current.questions]; [questions[index], questions[index + 1]] = [questions[index + 1], questions[index]]; return { ...current, questions }; }); if (activeQuestionIndex === index) setActiveQuestionIndex(index + 1); else if (activeQuestionIndex === index + 1) setActiveQuestionIndex(index); }} className="px-1 text-[10px] text-muted disabled:opacity-25">▼</button>
                        </div> : null}
                      </div>
                    ))}
                  </div>
                  {!published ? <Button className="mt-3 w-full" size="sm" variant="outline" onClick={() => { setForm((current) => ({ ...current, questions: [...current.questions, { ...emptyQuestion(), position: current.questions.length }] })); setActiveQuestionIndex(form.questions.length); }}>+ Tambah Pertanyaan</Button> : null}
                </aside>
                <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
                <FormField label="Jenis soal">
                  <select className={fieldClass} disabled={published} value={question.type} onChange={(e) => updateQuestion(activeQuestionIndex, { type: e.target.value as QuizQuestionDraft['type'], options: e.target.value === 'SHORT_ANSWER' ? [] : question.options.length ? question.options : [{ label: '', isCorrect: true }, { label: '', isCorrect: false }] })}>
                    <option value="SINGLE_CHOICE">Pilihan tunggal</option><option value="MULTIPLE_CHOICE">Pilihan jamak</option><option value="SHORT_ANSWER">Isian singkat</option>
                  </select>
                </FormField>
                <FormField label="Pertanyaan"><textarea className={fieldClass} rows={4} disabled={published} placeholder="Tulis pertanyaan..." value={question.prompt} onChange={(e) => updateQuestion(activeQuestionIndex, { prompt: e.target.value })} /></FormField>
                <div className="max-w-40"><FormField label="Bobot nilai"><input className={fieldClass} type="number" min={0.01} step={0.25} disabled={published} value={question.points} onChange={(e) => updateQuestion(activeQuestionIndex, { points: Number(e.target.value) })} /></FormField></div>
                <label className="flex items-start gap-2 rounded-lg border border-slate-200 p-3 text-xs dark:border-slate-700"><input className="mt-0.5" type="checkbox" disabled={published || !form.shuffleQuestions} checked={question.isShuffleable !== false} onChange={(e) => updateQuestion(activeQuestionIndex, { isShuffleable: e.target.checked })} /><span><strong>Boleh diacak dalam kategori ini</strong><span className="mt-1 block text-muted">Matikan untuk soal yang harus tetap pada urutan tertentu atau berkaitan dengan soal sebelumnya.</span></span></label>
                {question.type !== 'SHORT_ANSWER' ? (
                  <div className="space-y-2">
                    <p className="text-xs font-bold">Pilihan jawaban</p>
                    {question.options.map((option, optionIndex) => (
                      <div className="flex items-center gap-2" key={optionIndex}>
                        <input aria-label="Kunci jawaban" type={question.type === 'SINGLE_CHOICE' ? 'radio' : 'checkbox'} checked={option.isCorrect} disabled={published} onChange={(e) => updateOption(activeQuestionIndex, optionIndex, { isCorrect: e.target.checked })} />
                        <input className={fieldClass} disabled={published} placeholder={'Opsi ' + (optionIndex + 1)} value={option.label} onChange={(e) => updateOption(activeQuestionIndex, optionIndex, { label: e.target.value })} />
                        <button className="text-xs text-red-600 disabled:opacity-40" disabled={published || question.options.length <= 2} onClick={() => updateQuestion(activeQuestionIndex, { options: question.options.filter((_, i) => i !== optionIndex) })} type="button" aria-label={`Hapus opsi ${optionIndex + 1}`}>×</button>
                      </div>
                    ))}
                    <Button size="sm" variant="outline" disabled={published} onClick={() => updateQuestion(activeQuestionIndex, { options: [...question.options, { label: '', isCorrect: false }] })}>+ Tambah Opsi</Button>
                    <p className="text-[11px] text-muted">Centang jawaban yang benar. Pilihan jamak dapat memiliki lebih dari satu kunci.</p>
                  </div>
                ) : <p className="rounded-lg bg-slate-50 p-3 text-xs text-muted dark:bg-slate-800">Jawaban isian singkat diperiksa oleh guru.</p>}
                </div>
              </div>
              <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 p-4 dark:border-slate-700">
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" disabled={published || form.questions.length <= 1} onClick={() => { setForm((current) => ({ ...current, questions: current.questions.filter((_, i) => i !== activeQuestionIndex) })); setActiveQuestionIndex(Math.max(0, activeQuestionIndex - 1)); }}>Hapus Soal</Button>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" disabled={activeQuestionIndex === 0} onClick={() => goTo(activeQuestionIndex - 1)}>Sebelumnya</Button>
                  {activeQuestionIndex < form.questions.length - 1 ? <Button size="sm" onClick={() => goTo(activeQuestionIndex + 1)}>Berikutnya</Button> : <Button size="sm" onClick={() => setQuestionEditorOpen(false)}>Selesai</Button>}
                </div>
              </footer>
            </section>
          </div>
        );
      })() : null}

      {!published ? (
        <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-slate-200 pt-3 dark:border-slate-700">
          <Button disabled={saving} onClick={() => void save()} variant="outline">{saving ? 'Menyimpan...' : 'Simpan Draft Kuis'}</Button>
          <Button disabled={!quizId || publishing} onClick={() => void publish()}>{publishing ? 'Mempublikasikan...' : 'Publikasikan Kuis'}</Button>
        </div>
      ) : null}

      {quizId ? (
        <details className="mt-4 border-t border-dashed border-slate-300 pt-3 dark:border-slate-700">
          <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2 rounded-xl px-1 py-2">
            <div>
              <h5 className="text-xs font-black">Pengecualian Kesempatan per Siswa <span className="font-semibold text-muted">(opsional)</span></h5>
              <p className="mt-1 text-xs text-muted">Buka jika ada siswa yang memerlukan kesempatan atau jadwal khusus.</p>
            </div>
            <div className="flex items-center gap-2"><Badge>{Object.values(studentOverrides).filter((item) => item.attemptsAllowed !== form.defaultAttempts || item.opensAt || item.closesAt).length} siswa diatur</Badge><span className="text-xs font-bold text-brand-700 dark:text-blue-300">Atur ▾</span></div>
          </summary>
          <div className="pt-2">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <p className="text-xs text-muted">Siswa lain tetap mengikuti pengaturan kuis umum.</p>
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
        </details>
      ) : null}
      {quizId ? <QuizResultsPanel assessmentId={assessment.id} /> : null}
    </Card>
  );
}
