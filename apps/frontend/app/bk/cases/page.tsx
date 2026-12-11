import { Container } from '../../../components/ui/container';
import { PageHeader } from '../../../components/ui/page-header';
import { BkCases } from '../../../components/bk-counseling';

export default function BkCasesPage() {
  return <main className="py-5 sm:py-6"><Container>
    <PageHeader backHref="/bk/dashboard" eyebrow="Bimbingan Konseling" title="Penanganan Konseling" description="Kelola kasus yang ditugaskan kepada Anda. Catatan sesi bersifat rahasia." />
    <BkCases />
  </Container></main>;
}
