import { Container } from '../../../components/ui/container';
import { PageHeader } from '../../../components/ui/page-header';
import { TeacherScheduleList } from '../../../components/teacher-schedule-list';

export default function TeacherSchedulesPage() {
  return (
    <main className="py-5 sm:py-6">
      <Container>
        <PageHeader backHref="/teacher/dashboard"
          description="Lihat jadwal mengajar mingguan yang ditugaskan kepada Anda. Pengaturan jadwal sekolah dikelola operator sekolah."
          eyebrow="Guru"
          title="Jadwal Saya"
        />

        <TeacherScheduleList />
      </Container>
    </main>
  );
}
