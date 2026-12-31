import { ParentPortal } from '../../components/parent-portal';
import { LoginLayout } from '../../components/auth/login-layout';

export default function ParentPortalPage() {
  return (
    <LoginLayout
      portalLabel="Portal Orang Tua"
      asideEyebrow="Akses Wali Murid"
      asideTitle="Pantau perkembangan anak dengan mudah."
      asideDescription="Akses informasi kehadiran dan aktivitas harian anak melalui Portal Orang Tua yang aman."
      features={[
        ['Kehadiran', 'Pantau presensi'],
        ['Aktivitas', 'Ringkasan harian'],
        ['Riwayat', 'Rekap anak'],
      ]}
      footerText="© 2026 EduFlow. Portal Orang Tua."
    >
      <div className="surface-card rounded-[2rem] p-5 sm:p-7">
        <div className="mb-5">
          <p className="text-xs font-black uppercase tracking-[0.12em] text-brand-600">Akun Wali Murid</p>
          <h2 className="mt-2 text-3xl font-black tracking-tight text-ink">Masuk Portal Orang Tua</h2>
          <p className="mt-2 text-sm leading-6 text-muted">Verifikasi akun menggunakan Telegram untuk melihat informasi anak.</p>
        </div>
        <ParentPortal title="Pantau Kehadiran Anak" />
      </div>
    </LoginLayout>
  );
}
