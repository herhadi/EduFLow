import { RoleDashboard } from '../../../components/role-dashboard';
import { Container } from '../../../components/ui/container';

export default function TeacherDashboardPage() {
  return (
    <main className="py-5 sm:py-7">
      <Container>
        <RoleDashboard dashboardRole="guru" />
      </Container>
    </main>
  );
}
