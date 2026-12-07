export const roleCards = [
  {
    role: 'kepala_sekolah',
    label: 'Kepala Sekolah',
    description: 'Monitoring sekolah, review perangkat ajar, approval nilai semester, dan audit terbatas.',
    permissions: ['academic-calendar.read', 'teaching-plan.review', 'student-grade.approve', 'reporting.read', 'audit.read'],
  },
  {
    role: 'super_admin',
    label: 'Super Administrator',
    description: 'Admin teknis tingkat sekolah untuk akun, monitoring sistem, helpdesk, audit, dan tindak lanjut operasional. Tidak memiliki kewenangan KBM.',
    permissions: ['academic-calendar.read', 'user.manage', 'notification.manage', 'reporting.manage', 'audit.read', 'system.recovery.manage', 'correspondence.config.manage', 'correspondence.letterhead.manage'],
  },
  {
    role: 'operator_sekolah',
    label: 'Operator Sekolah',
    description: 'Actor utama untuk kalender pendidikan, jadwal, master akademik, import, dan generate agenda.',
    permissions: ['academic.manage', 'academic-calendar.manage', 'schedule.manage', 'agenda.generate', 'correspondence.letterhead.manage'],
  },
  {
    role: 'tu',
    label: 'TU',
    description: 'Administrasi data guru dan siswa melalui import, direktori sekolah, monitoring jurnal, dan laporan. Tidak mengubah master akademik atau mengelola KBM.',
    permissions: ['academic.read', 'academic.import.manage', 'teaching_journal.read_school', 'class_journal.read_school', 'reporting.read'],
  },
  {
    role: 'guru',
    label: 'Guru',
    description: 'Mengajar, submit presensi, upload perangkat ajar, dan input nilai siswa sesuai mapel/kelas.',
    permissions: ['academic-calendar.read', 'attendance.manage', 'teaching-plan.manage', 'student-grade.manage'],
  },
  {
    role: 'bk',
    label: 'Guru BK',
    description: 'Monitoring kehadiran, kedisiplinan, dan tindak lanjut siswa.',
    permissions: ['academic-calendar.read', 'attendance.read', 'student-grade.read', 'class-status.read'],
  },
  {
    role: 'wali_kelas',
    label: 'Wali Kelas',
    description: 'Memantau kelas binaan, presensi, ringkasan siswa, dan laporan kelas.',
    permissions: ['academic-calendar.read', 'attendance.read', 'student-grade.read', 'reporting.read'],
  },
  {
    role: 'root',
    label: 'Root',
    description: 'Akses teknis semua fitur untuk owner/dev/super admin. Tidak dipakai operasional harian.',
    permissions: ['Semua permission', 'Recovery sistem', 'Kelola user dan role'],
  },
];

export const explanationCards = [
  {
    title: 'Nonaktif',
    description:
      'Data disembunyikan dari operasional baru, tetapi histori jadwal, agenda, presensi, audit, dan laporan lama tetap aman.',
    tone: 'bg-blue-50 text-brand-700 border-blue-100 dark:border-blue-400/20 dark:bg-blue-500/15 dark:text-blue-100',
  },
  {
    title: 'Hapus permanen',
    description:
      'Data benar-benar dihapus dari database. Ini rawan merusak relasi dan histori, jadi tidak dipakai untuk entity penting.',
    tone: 'bg-rose-50 text-rose-700 border-rose-100 dark:border-rose-400/20 dark:bg-rose-500/15 dark:text-rose-100',
  },
];

export type NewUserForm = {
  email: string;
  username: string;
  name: string;
  role: string;
};
