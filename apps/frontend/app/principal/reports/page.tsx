import { ExportReportingCenter } from '../../../components/export-reporting-center';
import { Container } from '../../../components/ui/container';
import { PageHeader } from '../../../components/ui/page-header';

export default function PrincipalReportsPage() {
  return (
    <main className="py-8 sm:py-10">
      <Container>
        <PageHeader
          description="Tinjau laporan operasional sekolah berdasarkan periode harian, bulanan, rentang tanggal, atau semester. Cetak atau unduh setelah memeriksa hasilnya."
          eyebrow="Kepala Sekolah"
          showBackLink
          title="Laporan Sekolah"
        />
        <ExportReportingCenter />
      </Container>
    </main>
  );
}
