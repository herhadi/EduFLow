import type { ClassJournal } from '../lib/api';

function formatDate(value: string) {
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' }).format(new Date(`${value.slice(0, 10)}T00:00:00`));
}

function statusLabel(status: string) {
  if (status === 'SUBMITTED') return 'Terkirim';
  if (status === 'LOCKED') return 'Terkunci';
  if (status === 'DRAFT') return 'Draft';
  return 'Belum diisi';
}

function attendanceLabel(value: string) {
  if (value === 'NOT_STARTED') return 'Belum ada';
  if (value === 'SUBMITTED') return 'Terkirim';
  if (value === 'DRAFT') return 'Draft';
  return value.replaceAll('_', ' ').toLocaleLowerCase('id-ID').replace(/^./, (char) => char.toUpperCase());
}

function timeRange(agenda: ClassJournal['agendas'][number]) {
  const start = agenda.effectiveStartsAt ?? agenda.schedule?.startsAt ?? '--:--';
  const end = agenda.effectiveEndsAt ?? agenda.schedule?.endsAt ?? '--:--';
  return `${start.slice(0, 5)}–${end.slice(0, 5)}`;
}

export function ClassJournalPrintDocument({
  journal,
  schoolYearName,
  dateFrom,
  dateTo,
}: {
  journal: ClassJournal;
  schoolYearName: string;
  dateFrom: string;
  dateTo: string;
}) {
  return (
    <div className="text-[10pt] leading-snug text-slate-900">
      <header className="mb-5 border-b-2 border-slate-800 pb-3 text-center">
        <p className="text-[9pt] font-bold uppercase tracking-[0.16em]">Dokumen Administrasi Pembelajaran</p>
        <h1 className="mt-1 text-xl font-black uppercase tracking-wide">Jurnal Kelas</h1>
        <p className="mt-1 text-sm font-semibold">{journal.class.name}</p>
      </header>

      <table className="mb-4 w-full border-collapse text-[9pt]">
        <tbody>
          <tr>
            <td className="w-[22%] py-1 font-semibold">Tahun Ajaran</td>
            <td className="w-[3%] py-1">:</td>
            <td className="py-1">{schoolYearName || '—'}</td>
            <td className="w-[16%] py-1 font-semibold">Tanggal</td>
            <td className="w-[3%] py-1">:</td>
            <td className="py-1">{dateFrom === dateTo ? formatDate(dateFrom) : `${formatDate(dateFrom)} – ${formatDate(dateTo)}`}</td>
          </tr>
          <tr>
            <td className="py-1 font-semibold">Kelas / Rombel</td>
            <td className="py-1">:</td>
            <td className="py-1">{journal.class.name}</td>
            <td className="py-1 font-semibold">Jumlah Hari</td>
            <td className="py-1">:</td>
            <td className="py-1">{new Set(journal.agendas.map((agenda) => agenda.date.slice(0, 10))).size}</td>
          </tr>
        </tbody>
      </table>

      {journal.agendas.length ? (() => {
        const grouped = journal.agendas.reduce<Array<{ date: string; agendas: typeof journal.agendas }>>((groups, agenda) => {
          const dateKey = agenda.date.slice(0, 10);
          const current = groups[groups.length - 1];
          if (current?.date === dateKey) current.agendas.push(agenda);
          else groups.push({ date: dateKey, agendas: [agenda] });
          return groups;
        }, []);
        let rowNumber = 0;
        return grouped.map((group) => (
          <section className="mb-4" key={group.date}>
            <h2 className="mb-1 border-b border-slate-500 pb-1 text-[9pt] font-bold">{formatDate(group.date)}</h2>
            <table className="w-full table-fixed border-collapse text-[8pt]">
              <colgroup>
                <col style={{ width: '6%' }} />
                <col style={{ width: '15%' }} />
                <col style={{ width: '23%' }} />
                <col style={{ width: '34%' }} />
                <col style={{ width: '11%' }} />
                <col style={{ width: '11%' }} />
              </colgroup>
              <thead>
                <tr className="bg-slate-100">
                  {['No.', 'Waktu', 'Mata Pelajaran / Guru', 'Materi dan Kegiatan', 'Jurnal', 'Presensi'].map((label) => (
                    <th className="border border-slate-500 px-1.5 py-2 text-left font-bold" key={label}>{label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {group.agendas.map((agenda) => {
                  rowNumber += 1;
                  const teacherName = agenda.substituteTeacher?.name ?? agenda.teacher.name;
                  const journalData = agenda.teachingJournal;
                  const details = [
                    journalData?.material ? ['Materi', journalData.material] : null,
                    journalData?.learningActivities ? ['Kegiatan', journalData.learningActivities] : null,
                    journalData?.learningOutcome ? ['Hasil', journalData.learningOutcome] : null,
                    journalData?.reflection ? ['Refleksi', journalData.reflection] : null,
                    journalData?.issueNotes ? ['Kendala', journalData.issueNotes] : null,
                  ].filter((item): item is [string, string] => Boolean(item));
                  return (
                    <tr className="align-top" key={agenda.id}>
                      <td className="border border-slate-400 px-1.5 py-2 text-center">{rowNumber}</td>
                      <td className="border border-slate-400 px-1.5 py-2">
                        <p className="font-semibold">{timeRange(agenda)}</p>
                        {agenda.effectivePeriodNumber != null && <p>JP ke-{agenda.effectivePeriodNumber}</p>}
                      </td>
                      <td className="border border-slate-400 px-1.5 py-2">
                        <p className="font-bold">{agenda.subject.name}</p>
                        <p className="mt-1">{teacherName}</p>
                      </td>
                      <td className="whitespace-pre-wrap break-words border border-slate-400 px-1.5 py-2">
                        {details.length ? details.map(([label, value]) => (
                          <p className="mb-1 last:mb-0" key={label}><strong>{label}:</strong> {value}</p>
                        )) : 'Belum ada rincian jurnal.'}
                      </td>
                      <td className="border border-slate-400 px-1.5 py-2">{statusLabel(agenda.journalStatus)}</td>
                      <td className="border border-slate-400 px-1.5 py-2">{attendanceLabel(agenda.attendanceState)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        ));
      })() : (
        <table className="w-full border-collapse text-[8pt]">
          <tbody><tr><td className="border border-slate-400 px-2 py-5 text-center">Tidak ada agenda pada rentang tanggal ini.</td></tr></tbody>
        </table>
      )}

      <section className="mt-5">
        <h2 className="mb-2 border-b border-slate-500 pb-1 text-[9pt] font-black uppercase">Catatan Wali Kelas</h2>
        {journal.notes.length ? journal.notes.map((note) => (
          <article className="mb-2 break-inside-avoid border border-slate-300 p-2" key={note.id}>
            <p className="mb-1 text-[8pt] font-semibold">{formatDate(note.date)} · {note.authorTeacher.name}</p>
            <p className="whitespace-pre-wrap">{note.content}</p>
          </article>
        )) : <p className="text-[9pt] italic">Belum ada catatan wali kelas pada rentang tanggal ini.</p>}
      </section>

      <div className="mt-8 grid grid-cols-2 gap-10 text-center text-[9pt]">
        <div>
          <p>Mengetahui,</p>
          <p className="font-semibold">Kepala Sekolah</p>
          <div className="h-16" />
          <p className="font-semibold">( ........................................ )</p>
        </div>
        <div>
          <p>{formatDate(dateTo)}</p>
          <p className="font-semibold">Wali Kelas</p>
          <div className="h-16" />
          <p className="font-semibold">( ........................................ )</p>
        </div>
      </div>
    </div>
  );
}
