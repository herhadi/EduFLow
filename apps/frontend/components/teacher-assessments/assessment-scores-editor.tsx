'use client';

import { useEffect, useState } from 'react';
import { type Assessment } from '../../lib/api';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { EmptyState } from '../ui/empty-state';
import { fieldClass } from '../ui/form';
import {
  isAssessmentEditable,
  type ScoreDraft,
} from './teacher-assessment-utils';

type AssessmentScoresEditorProps = {
  assessment: Assessment | null;
  draft: ScoreDraft;
  embedded?: boolean;
  onDraftChange: (draft: ScoreDraft) => void;
  onSave: () => void;
  onSubmit: () => void;
  saving: boolean;
};

export function AssessmentScoresEditor({
  assessment,
  draft,
  embedded = false,
  onDraftChange,
  onSave,
  onSubmit,
  saving,
}: AssessmentScoresEditorProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;
  const scores = assessment?.scores ?? [];
  const pageCount = Math.max(1, Math.ceil(scores.length / pageSize));
  const visibleScores = scores.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  useEffect(() => {
    setCurrentPage(1);
  }, [assessment?.id]);

  useEffect(() => {
    if (currentPage > pageCount) setCurrentPage(pageCount);
  }, [currentPage, pageCount]);

  if (!assessment) {
    if (embedded) {
      return null;
    }

    return (
      <EmptyState title="Pilih atau buat komponen nilai untuk mulai input skor siswa." />
    );
  }

  const editable = isAssessmentEditable(assessment.status);
  const content = (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-lg font-black text-slate-900 dark:text-slate-100">{assessment.title}</h3>
          <p className="mt-1 text-sm font-semibold text-muted">
            {assessment.class.name} · {assessment.subject.name} · Maks. {Number(assessment.maxScore)}
          </p>
        </div>
        <div className="flex gap-2">
          <Button disabled={!editable || saving} onClick={onSave} size="sm" variant="outline">
            Simpan
          </Button>
          <Button disabled={!editable || saving} onClick={onSubmit} size="sm">
            Submit
          </Button>
        </div>
      </div>

      <div className="mt-4 grid gap-2">
        {visibleScores.map((score) => (
          <div className="grid gap-2 rounded-2xl border border-blue-50 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-900 md:grid-cols-[1.3fr_120px_1fr]" key={score.id}>
            <div className="min-w-0">
              <p className="truncate text-sm font-black text-slate-900 dark:text-slate-100">{score.student.name}</p>
              <p className="mt-1 text-xs font-semibold text-muted">NIS: {score.student.nis ?? '-'}</p>
            </div>
            <input
              className={`${fieldClass} rounded-xl py-2 font-black disabled:bg-slate-100 dark:disabled:bg-slate-800`}
              disabled={!editable}
              max={Number(assessment.maxScore)}
              min={0}
              onChange={(event) => onDraftChange({ ...draft, [score.id]: { ...(draft[score.id] ?? { notes: '' }), score: event.target.value } })}
              placeholder="Nilai"
              type="number"
              value={draft[score.id]?.score ?? ''}
            />
            <input
              className={`${fieldClass} rounded-xl py-2 disabled:bg-slate-100 dark:disabled:bg-slate-800`}
              disabled={!editable}
              onChange={(event) => onDraftChange({ ...draft, [score.id]: { ...(draft[score.id] ?? { score: '' }), notes: event.target.value } })}
              placeholder="Catatan"
              value={draft[score.id]?.notes ?? ''}
            />
          </div>
        ))}
      </div>
      {scores.length > pageSize ? (
        <div className="mt-3 flex flex-col gap-2 border-t border-slate-200 pt-3 dark:border-slate-700 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted">
            Menampilkan {((currentPage - 1) * pageSize) + 1}–{Math.min(currentPage * pageSize, scores.length)} dari {scores.length} siswa
          </p>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" disabled={currentPage <= 1} onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}>Sebelumnya</Button>
            <span className="min-w-16 text-center text-xs font-semibold text-muted">Halaman {currentPage} / {pageCount}</span>
            <Button size="sm" variant="outline" disabled={currentPage >= pageCount} onClick={() => setCurrentPage((page) => Math.min(pageCount, page + 1))}>Berikutnya</Button>
          </div>
        </div>
      ) : null}
    </>
  );

  if (embedded) {
    return (
      <div className="rounded-2xl border border-brand-100 bg-white p-3 dark:border-blue-400/20 dark:bg-slate-950">
        {content}
      </div>
    );
  }

  return (
    <Card>
      {content}
    </Card>
  );
}
