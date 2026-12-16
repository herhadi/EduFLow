import { Container } from '../../../components/ui/container';
import { PageHeader } from '../../../components/ui/page-header';
import { BkReferrals } from '../../../components/bk-counseling';

export default function BkReferralsPage() {
  return <main className="py-5 sm:py-6"><Container>
    <PageHeader backHref="/bk/dashboard" eyebrow="Bimbingan Konseling" title="Rujukan Siswa" description="Tinjau rujukan dari wali kelas dan guru sebelum membuka penanganan konseling." />
    <div className="mt-5"><BkReferrals /></div>
  </Container></main>;
}
