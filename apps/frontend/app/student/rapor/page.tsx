import { StudentReportCards } from '../../../components/student-report-cards';
import { Container } from '../../../components/ui/container';
import { PageHeader } from '../../../components/ui/page-header';

export default function StudentReportCardsPage() {
  return <main className="py-5 sm:py-6"><Container><PageHeader description="Riwayat hasil belajar berdasarkan tahun ajaran dan semester." eyebrow="Portal Siswa" showBackLink={false} title="Rapor Saya" /><StudentReportCards /></Container></main>;
}
