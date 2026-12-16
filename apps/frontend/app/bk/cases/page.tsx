import { Container } from '../../../components/ui/container';
import { PageHeader } from '../../../components/ui/page-header';
import { BkCases } from '../../../components/bk-counseling';

export default function BkCasesPage() {
  return <main className="py-5 sm:py-6"><Container>
    <PageHeader eyebrow="Bimbingan Konseling" title="Penanganan Konseling" description="Kelola dan pantau kasus konseling. Pilih kasus untuk melihat detail penanganannya." showBackLink={false} />
    <BkCases />
  </Container></main>;
}
