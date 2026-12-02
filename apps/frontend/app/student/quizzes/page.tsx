import { StudentOnlineQuizzes } from '../../../components/student-online-quizzes';
import { Container } from '../../../components/ui/container';
import { PageHeader } from '../../../components/ui/page-header';
export default function StudentQuizzesPage() {
  return <main className="py-5 sm:py-6"><Container><PageHeader description="Kerjakan kuis online dari guru dan pantau kesempatan pengerjaan." eyebrow="Siswa" title="Kuis Saya" /><StudentOnlineQuizzes /></Container></main>;
}
