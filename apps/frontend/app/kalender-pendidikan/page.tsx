import { AcademicCalendarManagement } from '../../components/academic-calendar-management';
import { Container } from '../../components/ui/container';
import { PageHeader } from '../../components/ui/page-header';

export default function SchoolCalendarPage() {
  return (
    <main>
      <Container>
        <PageHeader
          description="Kalender pendidikan sekolah sebagai acuan hari efektif, libur, dan kegiatan akademik."
          eyebrow="Informasi Sekolah"
          title="Kalender Pendidikan"
        />
        <AcademicCalendarManagement readOnly />
      </Container>
    </main>
  );
}
