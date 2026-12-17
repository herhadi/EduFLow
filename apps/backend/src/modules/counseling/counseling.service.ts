import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { CounselingCaseStatus, CounselingReferralStatus } from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateCounselingReferralDto } from './dto/create-counseling-referral.dto';
import { CreateCounselingNoteDto } from './dto/create-counseling-note.dto';
import { UpdateCounselingCaseDto } from './dto/update-counseling-case.dto';

@Injectable()
export class CounselingService {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}

  async getOpenReferrals() {
    const referrals = await this.prisma.counselingReferral.findMany({
      where: { status: { in: [CounselingReferralStatus.OPEN, CounselingReferralStatus.REVIEWED] } },
      select: {
        id: true, reason: true, summary: true, status: true, createdAt: true,
        student: { select: { id: true, name: true, nis: true, enrollments: {
          where: { isActive: true, deletedAt: null }, take: 1,
          select: { class: { select: { name: true } } },
        } } },
        createdBy: { select: { name: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
    return { data: referrals };
  }

  async createReferral(userId: string, roles: string[], dto: CreateCounselingReferralDto) {
    if (!roles.includes('wali_kelas')) {
      throw new ForbiddenException('Rujukan BK hanya dapat dibuat oleh wali kelas.');
    }
    const student = await this.prisma.student.findFirst({
      where: { id: dto.studentId, deletedAt: null, isActive: true, academicStatus: 'ACTIVE' },
      select: { id: true },
    });
    if (!student) throw new NotFoundException('Siswa aktif tidak ditemukan');

    // A wali kelas may only refer students enrolled in their own homeroom class.
    if (roles.includes('wali_kelas')) {
      const teacher = await this.prisma.teacher.findFirst({
        where: { userId, deletedAt: null, isActive: true },
        select: { id: true },
      });
      if (!teacher) throw new ForbiddenException('Akun wali kelas belum terhubung dengan data guru');
      const enrollment = await this.prisma.studentEnrollment.findFirst({
        where: {
          studentId: student.id, isActive: true, deletedAt: null,
          class: { homeroomTeacherId: teacher.id, deletedAt: null },
        },
        select: { id: true },
      });
      if (!enrollment) throw new ForbiddenException('Rujukan hanya dapat dibuat untuk siswa di kelas binaan sendiri');
    }

    const referral = await this.prisma.counselingReferral.create({
      data: {
        studentId: student.id, createdById: userId,
        reason: dto.reason.trim(), summary: dto.summary.trim(),
      },
      select: { id: true, status: true, createdAt: true },
    });
    await this.audit.record({
      userId, action: 'counseling.referral.created', entityType: 'CounselingReferral',
      entityId: referral.id, after: { studentId: student.id, status: referral.status },
    });
    return { data: referral, message: 'Rujukan BK berhasil dikirim.' };
  }

  async convertReferral(id: string, counselorId: string) {
    const referral = await this.prisma.counselingReferral.findUnique({ where: { id } });
    if (!referral) throw new NotFoundException('Rujukan BK tidak ditemukan');
    if (referral.status === CounselingReferralStatus.CONVERTED) {
      const existing = await this.prisma.counselingCase.findUnique({ where: { referralId: id }, select: { id: true } });
      if (existing) return { data: existing, message: 'Rujukan sudah menjadi kasus konseling.' };
    }
    const result = await this.prisma.$transaction(async (tx) => {
      const counselingCase = await tx.counselingCase.create({
        data: { studentId: referral.studentId, referralId: referral.id, counselorId },
        select: { id: true, studentId: true, status: true, openedAt: true },
      });
      await tx.counselingReferral.update({
        where: { id }, data: { status: CounselingReferralStatus.CONVERTED },
      });
      return counselingCase;
    });
    await this.audit.record({
      userId: counselorId, action: 'counseling.case.opened', entityType: 'CounselingCase',
      entityId: result.id, after: { referralId: id, studentId: referral.studentId },
    });
    return { data: result, message: 'Kasus konseling ditetapkan kepada Anda.' };
  }

  async getMyCases(counselorId: string) {
    const cases = await this.prisma.counselingCase.findMany({
      where: { counselorId },
      select: {
        id: true, status: true, openedAt: true, updatedAt: true,
        student: { select: {
          id: true, name: true, nis: true,
          enrollments: {
            where: { isActive: true, deletedAt: null },
            orderBy: { startedAt: 'desc' },
            take: 1,
            select: { class: { select: { name: true, grade: true } } },
          },
        } },
        _count: { select: { sessionNotes: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });
    return { data: cases };
  }

  async getCase(id: string, counselorId: string) {
    const counselingCase = await this.prisma.counselingCase.findFirst({
      where: { id, counselorId },
      select: {
        id: true, status: true, openedAt: true, closedAt: true,
        student: { select: {
          id: true, name: true, nis: true, gender: true,
          enrollments: {
            where: { isActive: true, deletedAt: null },
            orderBy: { startedAt: 'desc' },
            take: 1,
            select: { class: { select: { name: true, grade: true } } },
          },
        } },
        sessionNotes: {
          select: { id: true, sessionDate: true, content: true, createdAt: true },
          orderBy: { sessionDate: 'desc' },
        },
      },
    });
    if (!counselingCase) throw new NotFoundException('Kasus konseling tidak ditemukan atau bukan kewenangan Anda');
    return { data: counselingCase };
  }

  async getCaseHistory(id: string, counselorId: string) {
    const ownCase = await this.prisma.counselingCase.findFirst({ where: { id, counselorId }, select: { id: true } });
    if (!ownCase) throw new NotFoundException('Kasus konseling tidak ditemukan atau bukan kewenangan Anda');
    const logs = await this.prisma.auditLog.findMany({
      where: { entityType: 'CounselingCase', entityId: id }, orderBy: { createdAt: 'asc' },
      select: { id: true, userId: true, action: true, before: true, after: true, createdAt: true },
    });
    const ids = [...new Set(logs.map((log) => log.userId).filter((v): v is string => Boolean(v)))];
    const users = ids.length ? await this.prisma.user.findMany({ where: { id: { in: ids } }, select: { id: true, name: true } }) : [];
    const names = new Map(users.map((user) => [user.id, user.name]));
    const labels: Record<string, string> = { ACTIVE: 'Dalam penanganan', FOLLOW_UP: 'Perlu tindak lanjut', CLOSED: 'Ditutup' };
    return { data: logs.map((log) => {
      const before = log.before && typeof log.before === 'object' && !Array.isArray(log.before) ? log.before as Record<string, unknown> : {};
      const after = log.after && typeof log.after === 'object' && !Array.isArray(log.after) ? log.after as Record<string, unknown> : {};
      const fromStatus = typeof before.status === 'string' ? before.status : null;
      const toStatus = typeof after.status === 'string' ? after.status : log.action === 'counseling.case.opened' ? 'ACTIVE' : null;
      return { id: log.id, action: log.action, createdAt: log.createdAt,
        actor: log.userId ? names.get(log.userId) ?? 'Pengguna' : 'Sistem',
        fromStatus, toStatus,
        fromStatusLabel: fromStatus ? labels[fromStatus] ?? fromStatus : null,
        toStatusLabel: toStatus ? labels[toStatus] ?? toStatus : null,
        reason: typeof after.reopenReason === 'string' ? after.reopenReason : null };
    }) };
  }

  async addSessionNote(id: string, counselorId: string, dto: CreateCounselingNoteDto) {
    const counselingCase = await this.prisma.counselingCase.findFirst({
      where: { id, counselorId, status: { not: CounselingCaseStatus.CLOSED } },
      select: { id: true },
    });
    if (!counselingCase) throw new NotFoundException('Kasus aktif tidak ditemukan atau bukan kewenangan Anda');
    const note = await this.prisma.counselingSessionNote.create({
      data: {
        caseId: id, authorId: counselorId,
        sessionDate: new Date(dto.sessionDate), content: dto.content.trim(),
      },
      select: { id: true, sessionDate: true, createdAt: true },
    });
    await this.audit.record({
      userId: counselorId, action: 'counseling.session-note.created',
      entityType: 'CounselingSessionNote', entityId: note.id,
      after: { caseId: id, sessionDate: note.sessionDate },
    });
    return { data: note, message: 'Catatan konseling tersimpan secara rahasia.' };
  }

  async updateCase(id: string, counselorId: string, dto: UpdateCounselingCaseDto) {
    const existing = await this.prisma.counselingCase.findFirst({
      where: { id, counselorId }, select: { id: true, status: true },
    });
    if (!existing) throw new NotFoundException('Kasus konseling tidak ditemukan atau bukan kewenangan Anda');
    const isReopening = existing.status === CounselingCaseStatus.CLOSED && dto.status === CounselingCaseStatus.FOLLOW_UP;
    if (existing.status === CounselingCaseStatus.CLOSED && dto.status === CounselingCaseStatus.ACTIVE) {
      throw new ForbiddenException('Kasus yang sudah ditutup hanya dapat dibuka kembali ke status tindak lanjut.');
    }
    if (isReopening && !dto.reopenReason?.trim()) {
      throw new ForbiddenException('Alasan membuka kembali kasus wajib diisi.');
    }
    const updated = await this.prisma.counselingCase.update({
      where: { id },
      data: {
        status: dto.status,
        closedAt: dto.status === CounselingCaseStatus.CLOSED ? new Date() : null,
      },
      select: { id: true, status: true, closedAt: true, updatedAt: true },
    });
    await this.audit.record({
      userId: counselorId, action: 'counseling.case.updated', entityType: 'CounselingCase',
      entityId: id, before: existing, after: { ...updated, ...(isReopening ? { reopenReason: dto.reopenReason?.trim() } : {}) },
    });
    return { data: updated, message: 'Status kasus konseling diperbarui.' };
  }

  async getAggregate() {
    const [referrals, activeCases, followUpCases, closedCases] = await Promise.all([
      this.prisma.counselingReferral.count(),
      this.prisma.counselingCase.count({ where: { status: CounselingCaseStatus.ACTIVE } }),
      this.prisma.counselingCase.count({ where: { status: CounselingCaseStatus.FOLLOW_UP } }),
      this.prisma.counselingCase.count({ where: { status: CounselingCaseStatus.CLOSED } }),
    ]);
    return { data: { referrals, activeCases, followUpCases, closedCases } };
  }
}
