'use client';

import { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { fieldClass } from '../ui/form';
import { useToast } from '../ui/toast';

export function QuizResultsPanel({ assessmentId }: { assessmentId: string }) {
  const toast = useToast();
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [grades, setGrades] = useState<Record<string, string>>({});
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;
  const pageCount = Math.max(1, Math.ceil(results.length / pageSize));
  const visibleResults = results.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  async function load() {
    setLoading(true);
    try {
      const response = await api.getAssessmentQuizResults(assessmentId);
      setResults(response.data ?? []);
      setCurrentPage(1);
      const next: Record<string, string> = {};
      for (const attempt of response.data ?? []) {
        for (const answer of attempt.answers ?? []) {
          if (answer.question.type === 'SHORT_ANSWER') next[attempt.id + ':' + answer.questionId] = answer.awarded == null ? '' : String(answer.awarded);
        }
      }
      setGrades(next);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Hasil kuis gagal dimuat.');
    } finally { setLoading(false); }
  }

  useEffect(() => { void load(); }, [assessmentId]);

  async function grade(attempt: any) {
    const shortAnswers = (attempt.answers ?? []).filter((answer: any) => answer.question.type === 'SHORT_ANSWER');
    if (!shortAnswers.length) return;
    if (shortAnswers.some((answer: any) => grades[attempt.id + ':' + answer.questionId] === undefined || grades[attempt.id + ':' + answer.questionId].trim() === '')) {
      toast.error('Isi nilai semua jawaban uraian terlebih dahulu. Gunakan 0 jika jawaban tidak mendapat nilai.');
      return;
    }
    setSavingId(attempt.id);
    try {
      await api.gradeOnlineQuizAttempt(assessmentId, attempt.id, shortAnswers.map((answer: any) => ({
        questionId: answer.questionId,
        awarded: Number(grades[attempt.id + ':' + answer.questionId] || 0),
      })));
      toast.success('Nilai isian tersimpan.');
      await load();
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Nilai isian gagal disimpan.'); }
    finally { setSavingId(null); }
  }

  return (
    <div className="mt-4 border-t border-slate-200 pt-3 dark:border-slate-700">
      <div className="flex items-center justify-between gap-2"><h5 className="text-xs font-black">Hasil dan Pemeriksaan Jawaban</h5><Button size="sm" variant="outline" onClick={() => void load()} disabled={loading}>{loading ? 'Memuat...' : 'Muat Ulang'}</Button></div>
      {loading ? <p className="mt-2 text-xs text-muted">Memuat hasil kuis...</p> : null}
      {!loading && !results.length ? <p className="mt-2 text-xs text-muted">Belum ada percobaan siswa.</p> : null}
      <div className="mt-2 space-y-2">
        {visibleResults.map((attempt) => {
          const shortAnswers = (attempt.answers ?? []).filter((answer: any) => answer.question.type === 'SHORT_ANSWER');
          return (
            <details className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900" key={attempt.id}>
              <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold">{attempt.student.name} · Percobaan {attempt.attemptNo}</span>
                <span className="flex items-center gap-2"><Badge>{attempt.status}</Badge><strong>{attempt.score == null ? 'Menunggu koreksi' : Number(attempt.score).toFixed(2) + ' / ' + Number(attempt.maxScore).toFixed(2)}</strong></span>
              </summary>
              {shortAnswers.length ? (
                <div className="mt-3 space-y-3 border-t border-slate-100 pt-3 dark:border-slate-800">
                  {shortAnswers.map((answer: any) => (
                    <div key={answer.id}>
                      <p className="text-xs font-bold">{answer.question.prompt} ({answer.question.points} poin)</p>
                      <p className="mt-1 rounded-lg bg-slate-50 p-2 text-sm dark:bg-slate-800">{answer.answerText || 'Tidak dijawab'}</p>
                      <div className="mt-2 flex items-center gap-2"><label className="text-xs text-muted">Nilai</label><input className={fieldClass + ' !w-24 !py-1.5'} type="number" min={0} max={Number(answer.question.points)} step={0.25} value={grades[attempt.id + ':' + answer.questionId] ?? ''} onChange={(e) => setGrades((current) => ({ ...current, [attempt.id + ':' + answer.questionId]: e.target.value }))} /></div>
                    </div>
                  ))}
                  <p className="text-xs text-muted">Nilai semua jawaban uraian sebelum disimpan. Masukkan 0 jika jawaban tidak mendapat nilai.</p>
                  <div className="flex justify-end"><Button size="sm" disabled={savingId === attempt.id || shortAnswers.some((answer: any) => grades[attempt.id + ':' + answer.questionId] === undefined || grades[attempt.id + ':' + answer.questionId].trim() === '')} onClick={() => void grade(attempt)}>{savingId === attempt.id ? 'Menyimpan...' : 'Simpan Koreksi Isian'}</Button></div>
                </div>
              ) : <p className="mt-2 text-xs text-muted">Semua soal objektif dinilai otomatis.</p>}
            </details>
          );
        })}
      </div>
      {!loading && results.length > pageSize ? (
        <div className="mt-3 flex flex-col gap-2 border-t border-slate-200 pt-3 dark:border-slate-700 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted">
            Menampilkan {((currentPage - 1) * pageSize) + 1}–{Math.min(currentPage * pageSize, results.length)} dari {results.length} percobaan
          </p>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" disabled={currentPage <= 1} onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}>Sebelumnya</Button>
            <span className="min-w-16 text-center text-xs font-semibold text-muted">Halaman {currentPage} / {pageCount}</span>
            <Button size="sm" variant="outline" disabled={currentPage >= pageCount} onClick={() => setCurrentPage((page) => Math.min(pageCount, page + 1))}>Berikutnya</Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
