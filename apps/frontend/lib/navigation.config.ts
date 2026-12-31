export type UserRole =
  | 'root'
  | 'admin'
  | 'operator_sekolah'
  | 'kepala_sekolah'
  | 'guru'
  | 'wali_kelas'
  | 'tu'
  | 'bk'
  | 'orang_tua'
  | 'siswa';

export interface NavigationItem {
  href: string;
  label: string;
  icon?: string;
  badge?: 'notifications';
  children?: NavigationItem[];
  roles?: UserRole[];
  group?: string;
}

export type NotificationAccess =
  | { mode: 'personal'; audience: 'teacher' | 'principal' | 'parent' }
  | { mode: 'operational'; canRetry: boolean };

const rootNavigation: NavigationItem[] = [
  { href: '/system/dashboard', label: 'Sistem', icon: 'home' },
  { href: '/operations', label: 'Ops', icon: 'activity' },
  { href: '/system/access', label: 'Akses', icon: 'access' },
  { href: '/system/notifications', label: 'Pesan', icon: 'message', badge: 'notifications' },
  {
    href: '/system/profile', label: 'Lainnya', icon: 'more',
    children: [
      { href: '/system/correspondence-settings', label: 'Tanda Tangan Surat', icon: 'document' },
      { href: '/system/telegram', label: 'Telegram', icon: 'telegram' },
      { href: '/system/audit', label: 'Audit', icon: 'audit' },
      { href: '/system/profile', label: 'Profil', icon: 'profile' },
    ],
  },
];

const operatorNavigation: NavigationItem[] = [
  { href: '/opsek/dashboard', label: 'Beranda', icon: 'home' },
  { href: '/opsek/data', label: 'Master', icon: 'database' },
  { href: '/opsek/schedules', label: 'Jadwal', icon: 'schedule' },
  { href: '/opsek/extracurricular', label: 'Ekskul', icon: 'students' },
  { href: '/opsek/promotion', label: 'Kenaikan & Kelulusan', icon: 'grades' },
  {
    href: '/opsek/profile', label: 'Lainnya', icon: 'more',
    children: [
      { href: '/opsek/active-accounts', label: 'Akun & Akses', icon: 'access' },
      { href: '/opsek/parent-portal-activation', label: 'Aktivasi Portal Wali', icon: 'telegram' },
      { href: '/opsek/notifications', label: 'Pesan', icon: 'message', badge: 'notifications' },
      { href: '/opsek/profile', label: 'Profil', icon: 'profile' },
    ],
  },
];

const adminNavigation: NavigationItem[] = [
  { href: '/admin/dashboard', label: 'Beranda', icon: 'home' },
  { href: '/admin/access', label: 'Akun & Akses', icon: 'access' },
  { href: '/admin/operations', label: 'Monitoring Sistem', icon: 'activity' },
  { href: '/admin/notifications', label: 'Helpdesk', icon: 'message', badge: 'notifications' },
  {
    href: '/admin/profile', label: 'Lainnya', icon: 'more',
    children: [
      { href: '/admin/correspondence-settings', label: 'Tanda Tangan Surat', icon: 'document' },
      { href: '/admin/letterhead-settings', label: 'Kop Surat', icon: 'document' },
      { href: '/admin/audit', label: 'Audit', icon: 'audit' },
      { href: '/admin/profile', label: 'Profil', icon: 'profile' },
    ],
  },
];

const principalNavigation: NavigationItem[] = [
  { href: '/principal/dashboard', label: 'Beranda', icon: 'home' },
  { href: '/principal/kbm', label: 'KBM', icon: 'kbm' },
  { href: '/principal/teacher-performance', label: 'Performa Guru', icon: 'teacher' },
  { href: '/principal/student-reports', label: 'Monitoring Siswa', icon: 'students' },
  {
    href: '/principal/profile', label: 'Lainnya', icon: 'more',
    children: [
      { href: '/principal/counseling', label: 'Layanan BK', icon: 'heart-handshake', group: 'Pembinaan & Evaluasi' },
      { href: '/principal/academic-evaluation', label: 'Evaluasi Akademik', icon: 'grades', group: 'Pembinaan & Evaluasi' },
      { href: '/principal/review', label: 'Review Perangkat Ajar', icon: 'review', group: 'Pembinaan & Evaluasi' },
      { href: '/principal/journals', label: 'Jurnal Kelas', icon: 'document', group: 'Pembinaan & Evaluasi' },
      { href: '/principal/persuratan', label: 'Persetujuan Surat', icon: 'document', group: 'Laporan & Administrasi' },
      { href: '/principal/reports', label: 'Laporan Sekolah', icon: 'document', group: 'Laporan & Administrasi' },
      { href: '/principal/audit', label: 'Jejak Aktivitas', icon: 'audit', group: 'Laporan & Administrasi' },
      { href: '/principal/notifications', label: 'Pesan', icon: 'message', badge: 'notifications', group: 'Komunikasi & Akun' },
      { href: '/principal/profile', label: 'Profil', icon: 'profile', group: 'Komunikasi & Akun' },
    ],
  },
];

const teacherNavigation: NavigationItem[] = [
  { href: '/teacher/dashboard', label: 'Beranda', icon: 'home' },
  { href: '/teacher/schedules', label: 'Jadwal', icon: 'schedule' },
  { href: '/teacher/attendance', label: 'Agenda', icon: 'attendance' },
  { href: '/teacher/assessments', label: 'Nilai', icon: 'grades' },
  {
    href: '/teacher/profile',
    label: 'Lainnya',
    icon: 'more',
    badge: 'notifications',
    children: [
      { href: '/teacher/journals', label: 'Jurnal Harian', icon: 'document', group: 'Kegiatan Pembelajaran' },
      { href: '/teacher/teaching-plans', label: 'Perangkat Ajar', icon: 'document', group: 'Kegiatan Pembelajaran' },
      { href: '/teacher/notifications', label: 'Pesan', icon: 'message', badge: 'notifications', group: 'Komunikasi & Akun' },
      { href: '/teacher/profile', label: 'Profil', icon: 'profile', group: 'Komunikasi & Akun' },
    ],
  },
];

const homeroomNavigation: NavigationItem[] = [
  { href: '/teacher/dashboard', label: 'Beranda', icon: 'home' },
  { href: '/teacher/schedules', label: 'Jadwal', icon: 'schedule' },
  { href: '/teacher/attendance', label: 'Presensi', icon: 'attendance' },
  { href: '/teacher/assessments', label: 'Nilai', icon: 'grades' },
  {
    href: '/teacher/profile',
    label: 'Lainnya',
    icon: 'more',
    badge: 'notifications',
    children: [
      { href: '/homeroom/students', label: 'Kelas Binaan', icon: 'students', group: 'Pengelolaan Kelas' },
      { href: '/homeroom/journals', label: 'Jurnal Kelas', icon: 'document', group: 'Pengelolaan Kelas' },
      { href: '/homeroom/leave-requests', label: 'Izin/Sakit', icon: 'permit', group: 'Pengelolaan Kelas' },
      { href: '/homeroom/counseling-referrals', label: 'Rujukan BK', icon: 'heart-handshake', group: 'Tindak Lanjut Siswa' },
      { href: '/homeroom/promotion', label: 'Rekomendasi Kenaikan', icon: 'grades', group: 'Tindak Lanjut Siswa' },
      { href: '/teacher/teaching-plans', label: 'Perangkat Ajar', icon: 'document', group: 'Administrasi & Akun' },
      { href: '/teacher/notifications', label: 'Pesan', icon: 'message', badge: 'notifications', group: 'Administrasi & Akun' },
      { href: '/teacher/profile', label: 'Profil', icon: 'profile', group: 'Administrasi & Akun' },
    ],
  },
];

const parentNavigation: NavigationItem[] = [
  { href: '/parent/dashboard', label: 'Beranda', icon: 'home' },
  { href: '/parent/reports', label: 'Riwayat', icon: 'history' },
  { href: '/parent/permits', label: 'Izin', icon: 'permit' },
  { href: '/parent/notifications', label: 'Pesan', icon: 'message', badge: 'notifications' },
  { href: '/parent/profile', label: 'Profil', icon: 'profile' },
];

const studentNavigation: NavigationItem[] = [{ href: '/student/dashboard', label: 'Beranda', icon: 'home' }, { href: '/student/quizzes', label: 'Kuis Saya', icon: 'grades' }, { href: '/student/rapor', label: 'Rapor Saya', icon: 'report' }];

const roleNavigation: Record<UserRole, NavigationItem[]> = {
  root: rootNavigation,
  admin: adminNavigation,
  operator_sekolah: operatorNavigation,
  kepala_sekolah: principalNavigation,
  guru: teacherNavigation,
  wali_kelas: homeroomNavigation,
  tu: [
    { href: '/tu/dashboard', label: 'Beranda', icon: 'home' },
    { href: '/tu/data', label: 'Direktori Data', icon: 'database' },
    { href: '/tu/journals', label: 'Monitoring Jurnal', icon: 'document' },
    {
      href: '/tu/profile', label: 'Lainnya', icon: 'more',
      children: [
        { href: '/tu/persuratan', label: 'Persuratan', icon: 'document', group: 'Administrasi & Pelaporan' },
        { href: '/tu/letterhead-settings', label: 'Kop Surat', icon: 'document', group: 'Administrasi & Pelaporan' },
        { href: '/tu/reports', label: 'Laporan', icon: 'report', group: 'Administrasi & Pelaporan' },
        { href: '/tu/notifications', label: 'Pesan', icon: 'message', badge: 'notifications', group: 'Komunikasi & Akun' },
        { href: '/tu/profile', label: 'Profil', icon: 'profile', group: 'Komunikasi & Akun' },
      ],
    },
  ],
  bk: [
    { href: '/bk/dashboard', label: 'Beranda BK', icon: 'home' },
    { href: '/bk/referrals', label: 'Rujukan Siswa', icon: 'clipboard-list' },
    { href: '/bk/cases', label: 'Penanganan Konseling', icon: 'heart-handshake' },
    { href: '/bk/notifications', label: 'Pesan', icon: 'message', badge: 'notifications' },
    { href: '/bk/profile', label: 'Profil', icon: 'profile' },
  ],
  orang_tua: parentNavigation,
  siswa: studentNavigation,
};

export const sectionSubNavigation: Array<NavigationItem & { section: string }> = [
  { section: 'opsek', href: '/opsek/dashboard', label: 'Dashboard' },
  { section: 'opsek', href: '/opsek/data', label: 'Master' },
  { section: 'opsek', href: '/opsek/guru', label: 'Guru' },
  { section: 'opsek', href: '/opsek/siswa-aktif', label: 'Siswa Aktif' },
  { section: 'opsek', href: '/opsek/active-accounts', label: 'Akun & Akses' },
  { section: 'opsek', href: '/opsek/parent-portal-activation', label: 'Aktivasi Portal Wali' },
  { section: 'tu', href: '/tu/letterhead-settings', label: 'Kop Surat' },
  { section: 'opsek', href: '/opsek/akademik', label: 'Akademik' },
  { section: 'opsek', href: '/opsek/schedules', label: 'Jadwal' },
  { section: 'opsek', href: '/opsek/extracurricular', label: 'Ekstrakurikuler' },
  { section: 'opsek', href: '/opsek/promotion', label: 'Kenaikan & Kelulusan' },
  { section: 'opsek', href: '/opsek/import-data', label: 'Import' },
  { section: 'opsek', href: '/opsek/audit', label: 'Audit' },
  { section: 'opsek', href: '/opsek/leave-requests', label: 'Izin/Sakit' },
  { section: 'admin', href: '/admin/dashboard', label: 'Dashboard' },
  { section: 'admin', href: '/admin/access', label: 'Akun & Akses' },
  { section: 'admin', href: '/admin/operations', label: 'Monitoring Sistem' },
  { section: 'admin', href: '/admin/notifications', label: 'Helpdesk' },
  { section: 'admin', href: '/admin/audit', label: 'Audit' },
  { section: 'admin', href: '/admin/profile', label: 'Profil' },
  { section: 'schedules', href: '/opsek/schedules', label: 'Setup Jadwal' },
  { section: 'schedules', href: '/opsek/guru', label: 'Mapel Guru' },
  { section: 'schedules', href: '/opsek/akademik', label: 'Kelas & Mapel' },
  { section: 'schedules', href: '/opsek/akademik/kalender', label: 'Kaldik' },
  { section: 'operations', href: '/system/dashboard', label: 'Sistem' },
  { section: 'operations', href: '/operations', label: 'Health' },
  { section: 'operations', href: '/system/access', label: 'Akses' },
  { section: 'operations', href: '/system/telegram', label: 'Telegram' },
  { section: 'operations', href: '/system/notifications', label: 'Notifikasi' },
  { section: 'operations', href: '/system/audit', label: 'Audit' },
  { section: 'reports', href: '/reports', label: 'Export' },
  { section: 'reports', href: '/teacher-performance', label: 'Performa Guru' },
  { section: 'reports', href: '/parent-portal', label: 'Parent Portal' },
  { section: 'profile', href: '/profile', label: 'Profil' },
  { section: 'profile', href: '/notifications', label: 'Notifikasi' },
  { section: 'student', href: '/student/dashboard', label: 'Beranda' },
  { section: 'student', href: '/student/quizzes', label: 'Kuis Saya' },
  { section: 'student', href: '/student/rapor', label: 'Rapor Saya' },
  { section: 'teacher', href: '/teacher/schedules', label: 'Jadwal Saya' },
  { section: 'teacher', href: '/teacher/attendance', label: 'Agenda' },
  { section: 'teacher', href: '/teacher/assessments', label: 'Penilaian' },
  { section: 'teacher', href: '/teacher/journals', label: 'Jurnal Harian' },
  { section: 'teacher', href: '/teacher/teaching-plans', label: 'Perangkat Ajar' },
  { section: 'teacher', href: '/teacher/dashboard', label: 'Hari Ini' },
  { section: 'teacher', href: '/teacher/notifications', label: 'Notifikasi' },
  { section: 'homeroom', href: '/homeroom/dashboard', label: 'Hari Ini' },
  { section: 'homeroom', href: '/homeroom/schedules', label: 'Jadwal Saya' },
  { section: 'homeroom', href: '/homeroom/attendance', label: 'Presensi' },
  { section: 'homeroom', href: '/homeroom/students', label: 'Kelas Binaan' },
  { section: 'homeroom', href: '/homeroom/counseling-referrals', label: 'Rujukan BK' },
  { section: 'homeroom', href: '/homeroom/promotion', label: 'Rekomendasi Kenaikan' },
  { section: 'homeroom', href: '/homeroom/journals', label: 'Jurnal Kelas' },
  { section: 'homeroom', href: '/homeroom/leave-requests', label: 'Izin/Sakit' },
  { section: 'homeroom', href: '/homeroom/notifications', label: 'Notifikasi' },
  { section: 'principal', href: '/principal/dashboard', label: 'Dashboard' },
  { section: 'principal', href: '/principal/kbm', label: 'KBM Hari Ini' },
  { section: 'principal', href: '/principal/student-reports', label: 'Monitoring Siswa' },
  { section: 'principal', href: '/principal/counseling', label: 'Layanan BK' },
  { section: 'principal', href: '/principal/academic-evaluation', label: 'Evaluasi Akademik' },
  { section: 'principal', href: '/principal/teacher-performance', label: 'Performa Guru' },
  { section: 'principal', href: '/principal/review', label: 'Review Perangkat Ajar' },
  { section: 'principal', href: '/principal/reports', label: 'Laporan Sekolah' },
  { section: 'principal', href: '/principal/journals', label: 'Jurnal Kelas' },
  { section: 'principal', href: '/principal/audit', label: 'Jejak Aktivitas' },
  { section: 'parent', href: '/parent/dashboard', label: 'Anak' },
  { section: 'parent', href: '/parent/reports', label: 'Riwayat' },
  { section: 'parent', href: '/parent/permits', label: 'Izin' },
  { section: 'parent', href: '/parent/notifications', label: 'Notifikasi' },
  { section: 'tu', href: '/tu/dashboard', label: 'Home' },
  { section: 'tu', href: '/tu/data', label: 'Direktori Data' },
  { section: 'tu', href: '/tu/journals', label: 'Monitoring Jurnal' },
  { section: 'tu', href: '/tu/persuratan', label: 'Persuratan' },
  { section: 'tu', href: '/tu/reports', label: 'Laporan' },
  { section: 'tu', href: '/tu/notifications', label: 'Notifikasi' },
  { section: 'bk', href: '/bk/dashboard', label: 'Home' },
  { section: 'bk', href: '/bk/referrals', label: 'Rujukan Siswa' },
  { section: 'bk', href: '/bk/cases', label: 'Penanganan Konseling' },
  { section: 'bk', href: '/bk/notifications', label: 'Notifikasi' },
];

const rolePriority: UserRole[] = [
  'root',
  'admin',
  'operator_sekolah',
  'kepala_sekolah',
  'guru',
  'wali_kelas',
  'tu',
  'bk',
  'orang_tua',
  'siswa',
];

function getNavigationRole(role: string): UserRole | null {
  const normalizedRole = role.trim().toLowerCase().replace(/[\s-]+/g, '_');
  // Accept both database role keys and the labels shown in the account greeting.
  const roleAliases: Record<string, UserRole> = {
    super_admin: 'admin',
    super_administrator: 'admin',
    superadministrator: 'admin',
    opsek: 'operator_sekolah',
    tata_usaha: 'tu',
  };
  const mappedRole = roleAliases[normalizedRole] ?? normalizedRole;
  return rolePriority.includes(mappedRole as UserRole)
    ? (mappedRole as UserRole)
    : null;
}

function getNavigationRoles(roles: string[] = []) {
  const mappedRoles = roles.map(getNavigationRole).filter((role): role is UserRole => role !== null);
  // Root is a technical/system role. If it is assigned, do not merge school
  // operational navigation from any additional roles on the same account.
  if (mappedRoles.includes('root')) return new Set<UserRole>(['root']);
  return new Set(mappedRoles);
}

export function getOrderedRoleNames(roles: string[] = []): string[] {
  return [...roles].filter(Boolean).sort((a, b) => {
    const roleA = getNavigationRole(a);
    const roleB = getNavigationRole(b);
    const priorityA = roleA ? rolePriority.indexOf(roleA) : Number.MAX_SAFE_INTEGER;
    const priorityB = roleB ? rolePriority.indexOf(roleB) : Number.MAX_SAFE_INTEGER;
    return priorityA - priorityB || a.localeCompare(b);
  });
}

export function getPrimaryRole(roles: string[] = []): UserRole {
  const navigationRoles = getNavigationRoles(roles);
  return rolePriority.find((role) => navigationRoles.has(role)) ?? 'guru';
}

const navigationDestinationAliases: Record<string, string> = {
  '/admin/audit': '/audit',
  '/admin/notifications': '/notifications',
  '/admin/operations': '/operations',
  '/admin/profile': '/profile',
  '/bk/notifications': '/notifications',
  '/bk/profile': '/profile',
  '/bk/reports': '/reports',
  '/bk/students': '/master-data',
  '/homeroom/notifications': '/notifications',
  '/homeroom/profile': '/profile',
  '/opsek/audit': '/audit',
  '/opsek/active-accounts': '/admin/active-accounts',
  '/opsek/import-data': '/import-data',
  '/opsek/notifications': '/notifications',
  '/opsek/profile': '/profile',
  '/parent/notifications': '/notifications',
  '/parent/profile': '/profile',
  '/principal/notifications': '/notifications',
  '/principal/profile': '/profile',
  '/system/audit': '/audit',
  '/system/notifications': '/notifications',
  '/system/profile': '/profile',
  '/teacher/notifications': '/notifications',
  '/teacher/profile': '/profile',
  '/tu/import-data': '/import-data',
  '/tu/notifications': '/notifications',
  '/tu/profile': '/profile',
  '/tu/reports': '/reports',
};

function getNavigationDestinationKey(item: NavigationItem) {
  return navigationDestinationAliases[item.href] ?? item.href;
}

function uniqueNavigationItems(items: NavigationItem[]) {
  const seen = new Set<string>();
  return items.filter((item) => {
    // Keep role-specific routes even when they resolve to the same shared
    // destination (for example, teacher and principal message inboxes).
    if (seen.has(item.href)) return false;
    seen.add(item.href);
    return true;
  });
}

/**
 * Build one compact navigation for multi-role accounts.
 * All role destinations are appended role-by-role in priority order; the
 * first four become main navigation and the remainder stay under Lainnya.
 */
export interface NavigationRoleGroup {
  role: UserRole | 'shared';
  label: string;
  items: NavigationItem[];
}
const navigationRoleLabels: Record<UserRole, string> = {
  root: 'Root', admin: 'Super Administrator', operator_sekolah: 'Operator Sekolah',
  kepala_sekolah: 'Kepala Sekolah', guru: 'Guru', wali_kelas: 'Wali Kelas',
  tu: 'Tata Usaha (TU)', bk: 'Bimbingan Konseling (BK)', orang_tua: 'Orang Tua', siswa: 'Siswa',
};
export function getNavigationRoleGroups(roles: string[] = []): NavigationRoleGroup[] {
  const navigationRoles = getNavigationRoles(roles);
  const assignedRoles = rolePriority.filter((role) => navigationRoles.has(role));
  const groups: NavigationRoleGroup[] = assignedRoles.map((role) => {
    const source = roleNavigation[role];
    const items = source.flatMap((item) => item.children?.length ? item.children : [item]).map((item) =>
      item.href === getDashboardPathForRole(role)
        ? { ...item, label: `Beranda ${navigationRoleLabels[role]}` }
        : item,
    );
    // Remove duplicates within this role before merging role groups.
    const uniqueItems = uniqueNavigationItems(items);
    return { role, label: navigationRoleLabels[role], items: uniqueItems };
  }).filter((group) => group.items.length > 0);
  // Deduplicate shared destinations across roles, retaining the item from
  // the highest-priority role. This also handles route aliases such as inbox.
  const seenDestinations = new Set<string>();
  for (const group of groups) {
    group.items = group.items.filter((item) => {
      const destination = getNavigationDestinationKey(item);
      if (seenDestinations.has(destination)) return false;
      seenDestinations.add(destination);
      return true;
    });
  }

  const visibleGroups = groups.filter((group) => group.items.length > 0);
  if (assignedRoles.some((role) => role !== 'root')) {
    visibleGroups.push({
      role: 'shared',
      label: 'Fitur Sekolah',
      items: [
        { href: '/kalender-pendidikan', label: 'Kalender Pendidikan', icon: 'calendar' },
        { href: '/school-profile/organization-structure', label: 'Bagan Organisasi', icon: 'school' },
      ],
    });
  }
  return visibleGroups;
}

export function getPrimaryNavigation(roles: string[] = []) {
  const navigationRoles = getNavigationRoles(roles);
  const assignedRoles = rolePriority.filter((role) => navigationRoles.has(role));
  const roleSources = assignedRoles.map((role) => ({
    role,
    items: roleNavigation[role],
  }));
  const destinationRoleCounts = new Map<string, number>();
  roleSources.forEach(({ items }) => {
    const flattened = items.flatMap((item) => item.children?.length ? item.children : [item]);
    const seenInRole = new Set<string>();
    flattened.forEach((item) => {
      const key = getNavigationDestinationKey(item);
      if (seenInRole.has(key)) return;
      seenInRole.add(key);
      destinationRoleCounts.set(key, (destinationRoleCounts.get(key) ?? 0) + 1);
    });
  });
  const qualifyRoleItems = (role: UserRole, items: NavigationItem[]) =>
    items.map((item) => {
      const key = getNavigationDestinationKey(item);
      const label = assignedRoles.length > 1 && item.href === getDashboardPathForRole(role)
        ? `Beranda ${navigationRoleLabels[role]}`
        : assignedRoles.length > 1 && (destinationRoleCounts.get(key) ?? 0) > 1
          ? `${item.label} ${navigationRoleLabels[role]}`
          : item.label;
      return {
        ...item,
        label,
        children: item.children?.map((child) => {
          const childKey = getNavigationDestinationKey(child);
          return {
            ...child,
            label: assignedRoles.length > 1 && (destinationRoleCounts.get(childKey) ?? 0) > 1
              ? `${child.label} ${navigationRoleLabels[role]}`
              : child.label,
          };
        }),
      };
    });
  // Gabungkan seluruh menu role berdasarkan urutan rolePriority. Menu global
  // selalu ditambahkan paling akhir, setelah semua menu dari role pengguna.
  const roleOrderedItems = roleSources.flatMap(({ role, items }) =>
    qualifyRoleItems(role, items).flatMap((item) =>
      item.children?.length ? item.children : [item],
    ),
  );

  const canViewSchoolProfile = assignedRoles.some((role) => role !== 'root');
  const globalItems: NavigationItem[] = canViewSchoolProfile ? [{
    href: '/kalender-pendidikan', label: 'Kalender Pendidikan', icon: 'calendar',
  }, { href: '/school-profile/organization-structure', label: 'Bagan Organisasi', icon: 'school' }] : [];

  // Keep role sections intact: a role-specific page must not disappear just
  // because another role has a similar shared alias (e.g. inbox or profile).
  // Only repeated exact routes are removed; global features remain last.
  const seenHrefs = new Set<string>();
  const orderedItems = [...roleOrderedItems, ...globalItems].filter((item) => {
    if (seenHrefs.has(item.href)) return false;
    seenHrefs.add(item.href);
    return true;
  });

  // Four first destinations are main items; all remaining items stay
  // accessible in Lainnya without changing their role-priority order.
  const mainItems = orderedItems.slice(0, 4);
  const overflowItems = orderedItems.slice(4);
  return [
    ...mainItems,
    {
      href: '/more',
      label: 'Lainnya',
      icon: 'more',
      children: overflowItems,
    },
  ];
}

export function getNotificationAccess(roles: string[] = []): NotificationAccess {
  switch (getPrimaryRole(roles)) {
    case 'guru':
    case 'wali_kelas':
      return { mode: 'personal', audience: 'teacher' };
    case 'kepala_sekolah':
      return { mode: 'personal', audience: 'principal' };
    case 'orang_tua':
      return { mode: 'personal', audience: 'parent' };
    case 'root':
    case 'admin':
    case 'operator_sekolah':
      return { mode: 'operational', canRetry: true };
    case 'tu':
    case 'bk':
    case 'siswa':
      return { mode: 'operational', canRetry: false };
  }
}

export function getDashboardPathForRole(role: UserRole) {
  const paths: Record<UserRole, string> = {
    root: '/system/dashboard',
    admin: '/admin/dashboard',
    operator_sekolah: '/opsek/dashboard',
    kepala_sekolah: '/principal/dashboard',
    wali_kelas: '/teacher/dashboard',
    guru: '/teacher/dashboard',
    tu: '/tu/dashboard',
    bk: '/bk/dashboard',
    orang_tua: '/parent/dashboard',
    siswa: '/student/dashboard',
  };

  return paths[role];
}

export function getDashboardPathForRoles(roles: string[] = []) {
  return getDashboardPathForRole(getPrimaryRole(roles));
}

export function getSectionFromPath(pathname: string) {
  if (pathname.startsWith('/schedules') || pathname.startsWith('/opsek/schedules')) {
    return 'schedules';
  }

  if (pathname.startsWith('/opsek') || pathname === '/import-data') {
    return 'opsek';
  }

  if (pathname.startsWith('/admin')) {
    return 'admin';
  }

  if (pathname.startsWith('/student')) return 'student';
  if (pathname.startsWith('/teacher/')) {
    return 'teacher';
  }

  if (pathname.startsWith('/homeroom')) {
    return 'homeroom';
  }

  if (pathname.startsWith('/principal')) {
    return 'principal';
  }

  if (pathname.startsWith('/parent')) {
    return 'parent';
  }

  if (pathname.startsWith('/tu')) {
    return 'tu';
  }

  if (pathname.startsWith('/bk')) {
    return 'bk';
  }

  if (
    pathname.startsWith('/system') ||
    pathname.startsWith('/operations') ||
    pathname.startsWith('/notifications') ||
    pathname.startsWith('/system/notifications')
  ) {
    return 'operations';
  }

  if (
    pathname.startsWith('/reports') ||
    pathname.startsWith('/teacher-performance') ||
    pathname.startsWith('/parent-portal')
  ) {
    return 'reports';
  }

  if (
    pathname.startsWith('/profile') ||
    pathname.endsWith('/profile') ||
    pathname.endsWith('/notifications')
  ) {
    return 'profile';
  }

  return null;
}

export function getSubNavigation(pathname: string, roles: string[] = []) {
  const section = getSectionFromPath(pathname);

  if (!section) {
    return [];
  }

  const primaryRole = getPrimaryRole(roles);

  return sectionSubNavigation.filter(
    (item) => item.section === section && (!item.roles?.length || item.roles.includes(primaryRole)),
  );
}
