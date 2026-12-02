'use client';
import { Button } from '../ui/button';
import { OnlineQuizEditor } from './online-quiz-editor';

import { useState } from 'react';
import { type Assessment, type DailyAgenda } from '../../lib/api';
import { formatReadableDate } from '../../lib/format';
import { Badge } from '../ui/badge';
import { Card } from '../ui/card';
import { EmptyState } from '../ui/empty-state';
import { AssessmentScoresEditor } from './assessment-scores-editor';
import {
  assessmentStatusLabels,
  assessmentTypeLabels,
  type ScoreDraft,
} from './teacher-assessment-utils';

type AssessmentListCardProps = {
  agendas: DailyAgenda[];
  assessments: Assessment[];
  draft: ScoreDraft;
  onOpen: (id: string) => void;
  onUseAgenda: (agenda: DailyAgenda) => void;
  onDraftChange: (draft: ScoreDraft) => void;
  onSave: () => void;
  onSubmit: () => void;
  saving: boolean;
  selectedAssessment: Assessment | null;
};

const PAGE_SIZE = 8;

export function AssessmentListCard({
  agendas,
  assessments,
  draft,
  onOpen,
  onUseAgenda,
  onDraftChange,
  onSave,
  onSubmit,
  saving,
  selectedAssessment,
}: AssessmentListCardProps) {
  const [page, setPage] = useState(1);
  const [quizEditorOpen, setQuizEditorOpen] = useState(false);
  const pageCount = Math.max(1, Math.ceil(agendas.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const visibleAgendas = agendas.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const historical = assessments.filter((assessment) => !assessment.agendaId);

  function renderAssessment(assessment: Assessment) {
    const isSelected = selectedAssessment?.id === assessment.id;
    return (
      <div className={`overflow-hidden rounded-xl border transition ${
        isSelected
          ? 'border-brand-300 bg-brand-50 dark:border-blue-400/30 dark:bg-blue-500/15'
          : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900'
      }`} key={assessment.id}>
        <button className="w-full p-3 text-left" onClick={() => onOpen(assessment.id)} type="button">
          <p className="text-sm font-black text-slate-900 dark:text-slate-100">{assessment.title}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Badge>{assessmentTypeLabels[assessment.type]}</Badge>
            <Badge>{assessmentStatusLabels[assessment.status]}</Badge>
            <Badge>{formatReadableDate(assessment.assessmentDate)}</Badge>
          </div>
          {isSelected ? <p className="mt-1 text-[11px] font-black text-brand-700 dark:text-blue-100">Terbuka - klik lagi untuk menutup</p> : null}
        </button>
        {isSelected ? (
          <div className="border-t border-brand-100 p-3 dark:border-blue-400/20">
            <AssessmentScoresEditor assessment={selectedAssessment} draft={draft} embedded onDraftChange={onDraftChange} onSave={onSave} onSubmit={onSubmit} saving={saving} />
            <div className="mt-3 border-t border-slate-200 pt-3 dark:border-slate-700">
              <Button onClick={() => setQuizEditorOpen((open) => !open)} size="sm" variant="outline">{quizEditorOpen ? 'Tutup Kuis Online' : 'Atur Kuis Online'}</Button>
              {quizEditorOpen ? <OnlineQuizEditor assessment={selectedAssessment ?? assessment} /> : null}
            </div>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-black text-slate-900 dark:text-slate-100">Agenda Mengajar & Penilaian</h3>
          <p className="mt-1 text-xs text-muted">Penilaian dikelompokkan berdasarkan agenda. Pilih agenda untuk membuat komponen nilai.</p>
        </div>
        <Badge>{agendas.length} agenda</Badge>
      </div>
      <div className="mt-3 space-y-3">
        {visibleAgendas.map((agenda) => {
          const agendaAssessments = assessments.filter((assessment) => assessment.agendaId === agenda.id);
          const time = agenda.effectiveStartsAt && agenda.effectiveEndsAt
            ? `${agenda.effectiveStartsAt} - ${agenda.effectiveEndsAt}`
            : agenda.schedule?.startsAt && agenda.schedule?.endsAt
              ? `${agenda.schedule.startsAt} - ${agenda.schedule.endsAt}`
              : agenda.effectivePeriodNumber ? `Jam ke-${agenda.effectivePeriodNumber}` : 'Waktu belum diatur';
          return (
            <section className="rounded-2xl border border-slate-200 p-3 dark:border-slate-700" key={agenda.id}>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-black text-slate-900 dark:text-slate-100">{agenda.class.name} - {agenda.subject.name}</p>
                  <p className="mt-1 text-xs font-semibold text-muted">{formatReadableDate(agenda.date)} - {time}</p>
                  <p className="mt-1 text-xs text-muted">Pengampu: {agenda.substituteTeacher?.name ?? agenda.teacher.name}</p>
                </div>
                <button className="shrink-0 rounded-xl border border-brand-300 px-3 py-2 text-xs font-bold text-brand-700 hover:bg-brand-50 dark:border-blue-400/30 dark:text-blue-200 dark:hover:bg-blue-500/10" onClick={() => onUseAgenda(agenda)} type="button">Buat penilaian</button>
              </div>
              <div className="mt-3 space-y-2">
                {agendaAssessments.map(renderAssessment)}
                {!agendaAssessments.length ? <p className="rounded-xl bg-slate-50 px-3 py-3 text-xs font-semibold text-muted dark:bg-slate-800">Belum ada komponen nilai pada agenda ini.</p> : null}
              </div>
            </section>
          );
        })}
        {!agendas.length ? <EmptyState title="Belum ada agenda mengajar pada filter ini." /> : null}
      </div>
      {pageCount > 1 ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-slate-800">
          <p className="text-xs font-semibold text-muted">Halaman {currentPage} dari {pageCount} - {agendas.length} agenda</p>
          <div className="flex gap-2">
            <button className="rounded-lg border px-3 py-2 text-xs font-bold disabled:opacity-40 dark:border-slate-700" disabled={currentPage === 1} onClick={() => setPage((value) => Math.max(1, value - 1))} type="button">Sebelumnya</button>
            <button className="rounded-lg border px-3 py-2 text-xs font-bold disabled:opacity-40 dark:border-slate-700" disabled={currentPage === pageCount} onClick={() => setPage((value) => Math.min(pageCount, value + 1))} type="button">Berikutnya</button>
          </div>
        </div>
      ) : null}
      {historical.length ? (
        <div className="mt-5 border-t border-dashed border-slate-300 pt-4 dark:border-slate-700">
          <h4 className="mb-2 text-xs font-black uppercase tracking-wide text-muted">Penilaian lama - tanpa agenda</h4>
          <div className="space-y-2">{historical.map(renderAssessment)}</div>
        </div>
      ) : null}
    </Card>
  );
}
