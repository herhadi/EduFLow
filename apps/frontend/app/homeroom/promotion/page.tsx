import { Container } from '../../../components/ui/container';
import { PageHeader } from '../../../components/ui/page-header';
import { HomeroomPromotion } from '../../../components/homeroom-promotion';
export default function HomeroomPromotionPage(){return <main className="py-10"><Container><PageHeader eyebrow="Wali Kelas" title="Rekomendasi Kenaikan Kelas" description="Susun rekomendasi berdasarkan penilaian dan perkembangan siswa untuk dibahas dalam rapat dewan guru."/><HomeroomPromotion/></Container></main>}