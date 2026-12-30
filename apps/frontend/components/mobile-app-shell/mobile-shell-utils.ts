import {
  getCurrentSessionUser,
} from '../../lib/session';
import {
  type NavigationItem,
  type UserRole,
} from '../../lib/navigation.config';

export type ShellUser = {
  name?: string;
  username?: string | null;
  roles?: string[];
} | null;

export function getRequiredRoleForPath(pathname: string): UserRole | null {
  if (pathname.startsWith('/system') || pathname.startsWith('/operations')) return 'root';
  if (pathname.startsWith('/principal')) return 'kepala_sekolah';
  if (pathname.startsWith('/homeroom')) return 'wali_kelas';
  if (pathname.startsWith('/parent')) return 'orang_tua';
  if (pathname.startsWith('/tu')) return 'tu';
  if (pathname.startsWith('/bk')) return 'bk';
  if (pathname.startsWith('/student')) return 'siswa';
  if (pathname.startsWith('/teacher')) return 'guru';
  if (pathname.startsWith('/opsek')) return 'operator_sekolah';
  if (pathname.startsWith('/admin')) return 'admin';
  return null;
}

export function hasRoleNamespaceAccess(
  primaryRole: UserRole,
  requiredRole: UserRole,
) {
  const assignedRoles = getCurrentSessionUser()?.roles ?? [primaryRole];

  // Root is a technical/system role, not an operational school role.
  // It may enter only its own system namespaces; backend KBM exclusions
  // must be reflected in frontend route access as well.
  if (assignedRoles.includes('root')) return requiredRole === 'root';

  // Root-only namespaces remain exclusive to the platform owner/developer.
  if (requiredRole === 'root') return false;

  // Namespace access is granted by any assigned role, not only the primary one.
  if (assignedRoles.includes(requiredRole)) return true;
  // The database role `super_admin` maps to the internal admin namespace.
  if (requiredRole === 'admin' && assignedRoles.some((role) => role.trim().toLowerCase() === 'super_admin')) return true;

  // Wali kelas uses the teacher workspace and receives its additional pages.
  if (requiredRole === 'guru' && assignedRoles.includes('wali_kelas')) return true;
  if (requiredRole === 'wali_kelas' && assignedRoles.includes('guru') && assignedRoles.includes('wali_kelas')) return true;

  return false;
}

export function isBottomNavItemActive({
  children,
  href,
  pathname,
  section,
}: {
  children?: NavigationItem[];
  href: string;
  pathname: string;
  section: string | null;
}) {
  if (children?.some((child) => isBottomNavItemActive({
    children: child.children,
    href: child.href,
    pathname,
    section,
  }))) {
    return true;
  }

  if (href === '/opsek' || href === '/opsek/data') {
    return (
      section === 'opsek' &&
      !pathname.startsWith('/opsek/notifications') &&
      !pathname.startsWith('/opsek/profile') &&
      !pathname.startsWith('/opsek/schedules')
    );
  }

  if (href === '/reports') {
    return section === 'reports';
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}
