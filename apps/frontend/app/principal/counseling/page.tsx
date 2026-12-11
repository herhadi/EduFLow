import { BkCounselingAggregate } from '../../../components/bk-counseling-aggregate';
import { Container } from '../../../components/ui/container';
import { PageHeader } from '../../../components/ui/page-header';

export default function PrincipalCounselingPage() {
  return <main className="py-5 sm:py-6"><Container>
    <PageHeader backHref="/principal/dashboard" eyebrow="Monitoring Layanan" title="Layanan Bimbingan Konseling" description="Ringkasan pelaksanaan layanan BK tanpa membuka identitas dan catatan konseling pribadi." />
    <BkCounselingAggregate />
  </Container></main>;
}
