import { BadRequestException, Injectable } from '@nestjs/common';
import { ok } from '../../core/response/api-response';
import { PrismaService } from '../../prisma/prisma.service';
import { getSchoolTimezoneOffsetMinutes } from '../../common/utils/school-timezone';

export interface ActivityItem {
  id: string;
  time: string;
  action: string;
  entityType: string;
  entityId: string;
  description: string;
  source: 'audit' | 'notification';
  actor?: string | null;
  metadata?: unknown;
  notification?: {
    channel: string;
    status: string;
    recipient: string;
    recipientName?: string | null;
    subject?: string | null;
    message: string;
    templateKey?: string | null;
    attempts: number;
    lastError?: string | null;
    sentAt?: string | null;
    failedAt?: string | null;
    createdAt: string;
  };
}

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async getAuditCalendar(month: string) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month ?? '')) {
      throw new BadRequestException('Format bulan harus YYYY-MM');
    }

    const [year, monthNumber] = month.split('-').map(Number);
    const offsetMinutes = this.getSchoolTimezoneOffsetMinutes();
    const offsetMs = offsetMinutes * 60 * 1000;
    const start = new Date(Date.UTC(year, monthNumber - 1, 1) - offsetMs);
    const end = new Date(Date.UTC(year, monthNumber, 1) - offsetMs);

    // DateTime columns are TIMESTAMPTZ; derive calendar days explicitly in WIB.
    const rows = await this.prisma.$queryRaw<Array<{
      day: string;
      audit_count: number;
      login_count: number;
      notification_count: number;
    }>>`
      WITH audit_days AS (
        SELECT TO_CHAR("createdAt" AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD') AS day, COUNT(*)::int AS audit_count
        FROM "AuditLog"
        WHERE "createdAt" >= ${start} AND "createdAt" < ${end}
        GROUP BY 1
      ),
      login_days AS (
        SELECT TO_CHAR("createdAt" AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD') AS day, COUNT(*)::int AS login_count
        FROM "LoginAudit"
        WHERE "createdAt" >= ${start} AND "createdAt" < ${end}
        GROUP BY 1
      ),
      notification_days AS (
        SELECT TO_CHAR(COALESCE("sentAt", "failedAt", "createdAt") AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD') AS day, COUNT(*)::int AS notification_count
        FROM "NotificationLog"
        WHERE COALESCE("sentAt", "failedAt", "createdAt") >= ${start}
          AND COALESCE("sentAt", "failedAt", "createdAt") < ${end}
        GROUP BY 1
      )
      SELECT
        COALESCE(a.day, l.day, n.day) AS day,
        COALESCE(a.audit_count, 0)::int AS audit_count,
        COALESCE(l.login_count, 0)::int AS login_count,
        COALESCE(n.notification_count, 0)::int AS notification_count
      FROM audit_days a
      FULL OUTER JOIN login_days l ON l.day = a.day
      FULL OUTER JOIN notification_days n ON n.day = COALESCE(a.day, l.day)
      ORDER BY day
    `;

    return ok(rows.map((row) => {
      const auditCount = Number(row.audit_count);
      const loginCount = Number(row.login_count);
      const notificationCount = Number(row.notification_count);
      return {
        date: row.day,
        count: auditCount + loginCount + notificationCount,
        auditCount,
        loginCount,
        notificationCount,
      };
    }));
  }

  async getActivityTrail(date?: string, isRoot = false) {
    const dateRange = this.getDateRange(date);
    const [auditLogs, notifications] = await Promise.all([
      this.prisma.auditLog.findMany({
        ...(dateRange ? { where: { createdAt: dateRange } } : {}),
        orderBy: { createdAt: 'desc' },
        take: dateRange ? 500 : 100,
      }),
      this.prisma.notificationLog.findMany({
        ...(dateRange ? {
          where: {
            OR: [
              { sentAt: dateRange },
              { sentAt: null, failedAt: dateRange },
              { sentAt: null, failedAt: null, createdAt: dateRange },
            ],
          },
        } : {}),
        orderBy: { createdAt: 'desc' },
        take: dateRange ? 500 : 100,
      }),
    ]);

    const actorIds = [...new Set(auditLogs.map((log) => log.userId).filter((id): id is string => Boolean(id)))];
    const actors = actorIds.length ? await this.prisma.user.findMany({ where: { id: { in: actorIds } }, select: { id: true, name: true } }) : [];
    const actorById = new Map(actors.map((actor) => [actor.id, actor]));

    const activities: ActivityItem[] = [
      ...auditLogs.map((log) => ({
        id: `audit:${log.id}`,
        time: log.createdAt.toISOString(),
        action: log.action,
        entityType: log.entityType,
        entityId: log.entityId,
        description: this.describeAudit(log.action, log.entityType),
        source: 'audit' as const,
        actor: log.userId ? (isRoot ? log.userId : actorById.get(log.userId)?.name ?? 'Akun tidak ditemukan') : 'Sistem',
        metadata: { before: log.before, after: log.after },
      })),
      ...notifications.map((notification) => ({
        id: `notification:${notification.id}`,
        time: (notification.sentAt ?? notification.failedAt ?? notification.createdAt).toISOString(),
        action: notification.status === 'SENT' ? 'notification.sent' : notification.status === 'FAILED' ? 'notification.failed' : 'notification.pending',
        entityType: notification.entityType ?? 'Notification',
        entityId: notification.entityId ?? notification.id,
        description: notification.status === 'SENT'
          ? `${this.friendlyTemplate(notification.templateKey)} dikirim ke ${notification.recipientName ?? notification.recipient}`
          : notification.status === 'FAILED'
            ? `${this.friendlyTemplate(notification.templateKey)} gagal dikirim ke ${notification.recipientName ?? notification.recipient}`
            : `${this.friendlyTemplate(notification.templateKey)} menunggu diproses`,
        source: 'notification' as const,
        actor: null,
        metadata: { channel: notification.channel, status: notification.status, attempts: notification.attempts, lastError: notification.lastError },
        notification: {
          channel: notification.channel,
          status: notification.status,
          recipient: notification.recipient,
          recipientName: notification.recipientName,
          subject: notification.subject,
          message: notification.message,
          templateKey: notification.templateKey,
          attempts: notification.attempts,
          lastError: notification.lastError,
          sentAt: notification.sentAt?.toISOString() ?? null,
          failedAt: notification.failedAt?.toISOString() ?? null,
          createdAt: notification.createdAt.toISOString(),
        },
      })),
    ];

    activities.sort((first, second) => new Date(second.time).getTime() - new Date(first.time).getTime());
    return ok(activities.slice(0, dateRange ? 500 : 100));
  }

  async getLoginAudit(date?: string) {
    const logs = await this.prisma.loginAudit.findMany({
      ...(this.getDateRange(date) ? { where: { createdAt: this.getDateRange(date)! } } : {}),
      orderBy: { createdAt: 'desc' },
      take: date ? 500 : 200,
      include: {
        user: {
          select: {
            id: true, username: true, name: true,
            roles: { select: { role: { select: { name: true } } } },
          },
        },
      },
    });

    return ok(logs.map((log) => ({
      id: log.id, email: log.email, status: log.status, ipAddress: log.ipAddress,
      userAgent: log.userAgent, reason: log.reason, createdAt: log.createdAt.toISOString(),
      user: log.user ? {
        id: log.user.id, username: log.user.username, name: log.user.name,
        roles: log.user.roles.map(({ role }) => role.name),
      } : null,
    })));
  }

  async record(data: {
    userId?: string | null; action: string; entityType: string; entityId: string;
    before?: unknown; after?: unknown;
  }) {
    return this.prisma.auditLog.create({
      data: {
        userId: data.userId, action: data.action, entityType: data.entityType, entityId: data.entityId,
        before: data.before === undefined ? undefined : JSON.parse(JSON.stringify(data.before)),
        after: data.after === undefined ? undefined : JSON.parse(JSON.stringify(data.after)),
      },
    });
  }

  private getSchoolTimezoneOffsetMinutes() {
    return getSchoolTimezoneOffsetMinutes(process.env.SCHOOL_TIMEZONE_OFFSET_MINUTES);
  }

  private getDateRange(date?: string) {
    if (!date) return null;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      throw new BadRequestException('Format tanggal harus YYYY-MM-DD');
    }

    const [year, month, day] = date.split('-').map(Number);
    const calendarDate = new Date(Date.UTC(year, month - 1, day));
    if (
      calendarDate.getUTCFullYear() !== year ||
      calendarDate.getUTCMonth() !== month - 1 ||
      calendarDate.getUTCDate() !== day
    ) {
      throw new BadRequestException('Tanggal tidak valid');
    }

    const offsetMs = this.getSchoolTimezoneOffsetMinutes() * 60 * 1000;
    const start = new Date(Date.UTC(year, month - 1, day) - offsetMs);
    const end = new Date(Date.UTC(year, month - 1, day + 1) - offsetMs);
    return { gte: start, lt: end };
  }

  private describeAudit(action: string, entityType: string) {
    const entity = this.friendlyEntity(entityType);
    const known: Record<string, string> = {
      'attendance.submitted': 'Presensi dikirim',
      'attendance.opened': 'Presensi dibuka',
      'attendance.approved': 'Presensi disetujui',
      'schedule.created': 'Jadwal ditambahkan',
      'schedule.updated': 'Jadwal diperbarui',
      'schedule.deleted': 'Jadwal dihapus',
      'agenda.generated': 'Agenda harian dibuat',
      'user.username.updated': 'Nama pengguna akun diperbarui',
      'counseling.case.updated': 'Status kasus Bimbingan Konseling diperbarui',
      'notification.retry': 'Pengiriman notifikasi dicoba ulang',
      'teaching-plan.approved': 'Rencana Mengajar disetujui',
      'teaching-plan.revision-requested': 'Rencana Mengajar diminta untuk diperbaiki',
    };
    if (known[action]) return known[action];
    const verb = action.split('.').pop() ?? action;
    const verbs: Record<string, string> = {
      created: 'ditambahkan', updated: 'diperbarui', deleted: 'dihapus', removed: 'dihapus',
      submitted: 'dikirim untuk diperiksa', approved: 'disetujui', rejected: 'ditolak',
      'revision-requested': 'diminta untuk diperbaiki', 'attachment-uploaded': 'lampiran diunggah',
      uploaded: 'diunggah', downloaded: 'diunduh', generated: 'dibuat', saved: 'disimpan',
      restored: 'dipulihkan', started: 'dimulai', completed: 'diselesaikan',
      assigned: 'ditetapkan', imported: 'diimpor', exported: 'diekspor', registered: 'didaftarkan',
      finalized: 'ditetapkan', locked: 'dikunci', unlocked: 'dibuka kembali',
    };
    return entity + ' ' + (verbs[verb] ?? this.humanize(verb));
  }

  private friendlyEntity(value: string) {
    const labels: Record<string, string> = {
      TeachingPlan: 'Rencana Mengajar', TeachingJournal: 'Jurnal Mengajar', CounselingCase: 'Kasus Bimbingan Konseling',
      ClassJournalNote: 'Catatan Jurnal Kelas', Attendance: 'Presensi',
      Schedule: 'Jadwal Pelajaran', Student: 'Peserta Didik', Teacher: 'Guru',
      User: 'Akun Pengguna', SchoolYear: 'Tahun Ajaran', Semester: 'Semester',
      AcademicCalendarWeek: 'Kalender Pendidikan', AcademicCalendar: 'Kalender Pendidikan',
      Assessment: 'Penilaian', Quiz: 'Kuis', Class: 'Rombongan Belajar',
      Subject: 'Mata Pelajaran', OutgoingLetter: 'Surat Keluar', IncomingLetter: 'Surat Masuk',
      SystemSetting: 'Pengaturan Sistem', Backup: 'Cadangan Data', Notification: 'Notifikasi',
      TeacherAssignment: 'Penugasan Guru', StudentLeave: 'Izin Peserta Didik',
      Promotion: 'Kenaikan Kelas', SchoolOrganization: 'Struktur Organisasi',
    };
    return labels[value] ?? this.humanize(value);
  }

  private friendlyTemplate(value?: string | null) {
    if (!value) return 'Notifikasi';
    const labels: Record<string, string> = {
      'teaching-plan.approved': 'Persetujuan Rencana Mengajar',
      'teaching-plan.revision-requested': 'Permintaan Perbaikan Rencana Mengajar',
      'attendance.reminder': 'Pengingat Presensi',
    };
    return labels[value] ?? this.humanize(value);
  }

  private humanize(value: string) {
    return value.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[._-]+/g, ' ').trim().toLowerCase().replace(/^./, (letter) => letter.toUpperCase());
  }
}
