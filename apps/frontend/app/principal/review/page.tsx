import { PrincipalTeachingPlanReview } from '../../../components/principal-teaching-plan-review';
import { Container } from '../../../components/ui/container';
import { PageHeader } from '../../../components/ui/page-header';

export default function PrincipalReviewPage() {
  return (
    <main className="py-8 sm:py-12">
      <Container>
        <PageHeader
          description="Antrean perangkat ajar yang benar-benar diajukan guru. KS memeriksa, menyetujui, atau meminta revisi; pemantauan KBM dan tindak lanjut tersedia di menu KBM."
          eyebrow="Kepala Sekolah"
          title="Review & Persetujuan"
        />

        <PrincipalTeachingPlanReview />


      </Container>
    </main>
  );
}
