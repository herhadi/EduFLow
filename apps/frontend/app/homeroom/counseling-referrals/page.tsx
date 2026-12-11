import { HomeroomCounselingReferral } from '../../../components/homeroom-counseling-referral';
import { Container } from '../../../components/ui/container';
import { PageHeader } from '../../../components/ui/page-header';

export default function HomeroomCounselingReferralPage() {
  return <main className="py-5 sm:py-6"><Container>
    <PageHeader backHref="/homeroom/students" eyebrow="Wali Kelas" title="Rujukan Bimbingan Konseling" description="Ajukan pendampingan BK untuk siswa di kelas binaan Anda." />
    <HomeroomCounselingReferral />
  </Container></main>;
}
