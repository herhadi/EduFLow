'use client';

import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { LoadingState } from './ui/loading';
import { useToast } from './ui/toast';

type QuizCard = {
  id: string; title: string; instructions?: string | null; durationMinutes?: number | null;
  questionCount: number; attemptsAllowed: number; opensAt?: string | null; closesAt?: string | null;
  available: boolean; latestAttempt?: { id: string; attemptNo: number; status: string; score?: number | null } | null;
  assessment: { class: { name: string }; subject: { name: string }; teacher: { name: string } };
};
type Attempt = any;

const formatQuizDate = (value?: string | null) => value ? new Date(value).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : null;

export function StudentOnlineQuizzes() {
  const toast = useToast();
  const [quizzes, setQuizzes] = useState<QuizCard[]>([]);
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [answers, setAnswers] = useState<Record<string, { optionIds: string[]; answerText: string }>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);

  async function loadQuizzes() {
    try { const response = await api.getMyOnlineQuizzes(); setQuizzes(response.data ?? []); }
    catch (error) { toast.error(error instanceof Error ? error.message : 'Daftar kuis gagal dimuat.'); }
    finally { setLoading(false); }
  }
  useEffect(() => { void loadQuizzes(); }, []);

  async function openAttempt(attemptId: string) {
    try {
      const response = await api.getOnlineQuizAttempt(attemptId);
      setAttempt(response.data);
      setCurrentQuestionIndex(0);
      const next: Record<string, { optionIds: string[]; answerText: string }> = {};
      for (const answer of response.data.answers ?? []) {
        const current = next[answer.questionId] ?? { optionIds: [], answerText: '' };
        if (answer.optionId) current.optionIds.push(answer.optionId);
        if (answer.answerText) current.answerText = answer.answerText;
        next[answer.questionId] = current;
      }
      setAnswers(next);
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Percobaan kuis gagal dibuka.'); }
  }

  async function startQuiz(quizId: string) {
    try {
      const response = await api.startOnlineQuiz(quizId);
      await openAttempt(response.data.id);
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Kuis gagal dimulai.'); }
  }

  function updateAnswer(questionId: string, patch: Partial<{ optionIds: string[]; answerText: string }>) {
    setAnswers((current) => ({ ...current, [questionId]: { ...(current[questionId] ?? { optionIds: [], answerText: "" }), ...patch } }));
  }

  async function saveAnswers() {
    if (!attempt) return;
    setSaving(true);
    try {
      await api.saveOnlineQuizAnswers(attempt.id, Object.entries(answers).map(([questionId, answer]) => ({ questionId, optionIds: answer.optionIds, answerText: answer.answerText })));
      toast.success('Jawaban tersimpan.');
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Jawaban gagal disimpan.'); }
    finally { setSaving(false); }
  }

  async function submitAttempt() {
    if (!attempt) return;
    setSaving(true);
    try {
      await api.saveOnlineQuizAnswers(attempt.id, Object.entries(answers).map(([questionId, answer]) => ({ questionId, optionIds: answer.optionIds, answerText: answer.answerText })));
      const response = await api.submitOnlineQuizAttempt(attempt.id);
      toast.success(response.message ?? 'Jawaban dikirim.');
      setAttempt(null);
      setAnswers({});
      setCurrentQuestionIndex(0);
      await loadQuizzes();
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Kuis gagal dikirim.'); }
    finally { setSaving(false); }
  }

  if (loading) return <LoadingState className="mt-5" label="Memuat kuis..." />;

  if (attempt) {
    const submitted = attempt.status !== 'IN_PROGRESS';
    return (
      <section className="mt-4 space-y-3">
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div><p className="text-xs font-bold text-muted">{attempt.quiz.assessment.class.name} · {attempt.quiz.assessment.subject.name}</p><h2 className="mt-1 text-xl font-black">{attempt.quiz.assessment.title}</h2></div>
            <Badge>{submitted ? 'Sudah dikirim' : 'Percobaan ' + attempt.attemptNo}</Badge>
          </div>
          {attempt.quiz.instructions ? <p className="mt-3 rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800">{attempt.quiz.instructions}</p> : null}
          {attempt.expiresAt && !submitted ? <p className="mt-3 text-xs font-bold text-amber-700 dark:text-amber-300">Batas pengerjaan: {new Date(attempt.expiresAt).toLocaleString('id-ID')}</p> : null}
        </Card>
        {(() => {
          const questions = attempt.quiz.questions ?? [];
          const question = questions[currentQuestionIndex];
          if (!question) return <Card><p className="text-sm text-muted">Soal belum tersedia.</p></Card>;
          const value = answers[question.id] ?? { optionIds: [], answerText: '' };
          return (
            <Card key={question.id}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div><p className="text-xs font-bold text-muted">SOAL {currentQuestionIndex + 1} DARI {questions.length}</p><div className="mt-2 h-1.5 w-40 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className="h-full rounded-full bg-brand-600" style={{ width: `${((currentQuestionIndex + 1) / Math.max(questions.length, 1)) * 100}%` }} /></div></div>
                <Badge>{question.points} poin</Badge>
              </div>
              <h3 className="text-base font-black leading-relaxed">{question.prompt}</h3>
              {question.type === 'SHORT_ANSWER' ? (
                <textarea className="mt-4 w-full rounded-xl border border-slate-300 bg-transparent p-3 text-sm dark:border-slate-700" rows={4} disabled={submitted} value={value.answerText} onChange={(e) => updateAnswer(question.id, { answerText: e.target.value })} placeholder="Tulis jawaban..." />
              ) : (
                <div className="mt-4 space-y-2">
                  {question.options.map((option: any) => <label className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-700" key={option.id}>
                    <input type={question.type === 'SINGLE_CHOICE' ? 'radio' : 'checkbox'} disabled={submitted} checked={value.optionIds.includes(option.id)} onChange={(e) => {
                      const ids = question.type === 'SINGLE_CHOICE' ? (e.target.checked ? [option.id] : []) : e.target.checked ? [...value.optionIds, option.id] : value.optionIds.filter((id) => id !== option.id);
                      updateAnswer(question.id, { optionIds: ids });
                    }} />
                    <span>{option.label}</span>
                  </label>)}
                </div>
              )}
              <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                <Button variant="outline" disabled={currentQuestionIndex === 0} onClick={() => setCurrentQuestionIndex((index) => Math.max(0, index - 1))}>Sebelumnya</Button>
                {currentQuestionIndex < questions.length - 1 ? <Button onClick={() => setCurrentQuestionIndex((index) => Math.min(questions.length - 1, index + 1))}>Berikutnya</Button> : <Badge>Soal terakhir</Badge>}
              </div>
            </Card>
          );
        })()}
        {!submitted ? <div className="flex flex-wrap justify-end gap-2"><Button disabled={saving} onClick={() => void saveAnswers()} variant="outline">{saving ? 'Menyimpan...' : 'Simpan Jawaban'}</Button><Button disabled={saving} onClick={() => void submitAttempt()}>{saving ? 'Mengirim...' : 'Kirim Jawaban'}</Button></div> : <Button onClick={() => { setAttempt(null); void loadQuizzes(); }} variant="outline">Kembali ke Daftar Kuis</Button>}
      </section>
    );
  }

  return (
    <section className="mt-4 space-y-3">
      {quizzes.map((quiz) => {
        const latest = quiz.latestAttempt;
        const active = latest?.status === 'IN_PROGRESS';
        const remaining = Math.max(0, quiz.attemptsAllowed - (latest?.attemptNo ?? 0));
        return <Card key={quiz.id}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0"><p className="text-xs font-bold text-brand-700 dark:text-blue-300">{quiz.assessment.class.name} · {quiz.assessment.subject.name}</p><h2 className="mt-1 text-lg font-black">{quiz.title}</h2><p className="mt-1 text-xs text-muted">Guru: {quiz.assessment.teacher.name} · {quiz.questionCount} soal · {quiz.durationMinutes ? quiz.durationMinutes + ' menit' : 'Tanpa batas durasi'}</p>{quiz.instructions ? <p className="mt-2 text-sm text-muted">{quiz.instructions}</p> : null}</div>
            <Badge>{active ? 'Sedang dikerjakan' : latest?.status === 'SUBMITTED' ? 'Sudah dikerjakan' : 'Belum dikerjakan'}</Badge>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800"><div className="text-xs font-semibold text-muted"><p>Kesempatan: {latest?.attemptNo ?? 0} / {quiz.attemptsAllowed}{latest?.score !== null && latest?.score !== undefined ? ' · Skor: ' + latest.score : ''}</p>{quiz.opensAt || quiz.closesAt ? <p className="mt-1 font-normal">Jadwal: {formatQuizDate(quiz.opensAt) ?? 'Sesuai pengaturan guru'} – {formatQuizDate(quiz.closesAt) ?? 'Tidak dibatasi'}</p> : null}</div><Button disabled={!active && (!quiz.available || remaining <= 0)} onClick={() => void startQuiz(quiz.id)}>{active ? 'Lanjutkan' : 'Mulai Kuis'}</Button></div>
        </Card>;
      })}
      {!quizzes.length ? <Card><p className="py-6 text-center text-sm text-muted">Belum ada kuis online yang tersedia untuk kelas Anda.</p></Card> : null}
    </section>
  );
}
