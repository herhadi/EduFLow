import { Container } from '../../../components/ui/container';
import { PageHeader } from '../../../components/ui/page-header';
import { StudentPromotionManager } from '../../../components/student-promotion-manager';
export default function StudentPromotionPage(){return <main className="py-10"><Container><PageHeader eyebrow="Operator Sekolah" title="Kenaikan Kelas & Kelulusan" description="Catat hasil keputusan rapat dewan guru dan proses siswa ke tahun ajaran berikutnya."/><StudentPromotionManager/></Container></main>}