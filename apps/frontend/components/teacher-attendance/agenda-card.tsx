import { type DailyAgenda } from '../../lib/api';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';

type AgendaCardProps = {
  agendas: DailyAgenda[];
  onOpen: (agenda: DailyAgenda) => void;
};

export function AgendaCard({ agendas, onOpen }: AgendaCardProps) {
  const agenda = agendas[0];
  const firstPeriod = agenda.effectivePeriodNumber;
  const lastPeriod = agendas[agendas.length - 1].effectivePeriodNumber;
  const periodLabel = firstPeriod ? 'Jam ke-' + firstPeriod + (lastPeriod && lastPeriod > firstPeriod ? '-' + lastPeriod : '') + ' - ' : '';
  const subjects = [...new Set(agendas.map((item) => item.subject.name))].join(', ');
  const isSubmitted =
    agenda.status === 'COMPLETED' ||
    Boolean(agenda.attendance?.submittedAt) ||
    ['SUBMITTED', 'APPROVED', 'CORRECTED', 'LOCKED'].includes(agenda.attendance?.state ?? '');
  const canOpen = !isSubmitted && agenda.canManageAttendance !== false;

  return (
    <article className="surface-card flex flex-wrap items-center justify-between gap-3 rounded-[2rem] p-5">
      <div>
        <p className="text-xs font-black text-brand-700">
          {agenda.effectivePeriodNumber ? `Jam ke-${agenda.effectivePeriodNumber} · ` : ''}{agenda.effectiveStartsAt ?? agenda.schedule?.startsAt ?? 'Jam belum diatur'}{agenda.effectiveEndsAt ? `–${agenda.effectiveEndsAt}` : agenda.schedule?.endsAt ? `–${agenda.schedule.endsAt}` : ''} · {agenda.class.name}
        </p>
        <h2 className="mt-1 text-lg font-black">{subjects}</h2>
        {agenda.substituteTeacher ? (
          <p className="mt-1 text-xs font-black text-amber-700">
            Guru pengganti: {agenda.substituteTeacher.name}
          </p>
        ) : null}
        {isSubmitted ? (
          <Badge className="mt-2" tone="success">
            Presensi sudah selesai
          </Badge>
        ) : null}
        {!isSubmitted && agenda.canManageAttendance === false ? (
          <Badge className="mt-2" tone="warning">
            Presensi dialihkan ke guru pengganti
          </Badge>
        ) : null}
      </div>
      <Button disabled={!canOpen} onClick={() => void onOpen(agenda)}>
        {isSubmitted
          ? 'Sudah Submit'
          : agenda.canManageAttendance === false
            ? 'Dialihkan'
            : 'Buka Presensi'}
      </Button>
    </article>
  );
}
