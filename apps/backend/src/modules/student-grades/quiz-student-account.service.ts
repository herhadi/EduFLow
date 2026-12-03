import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import { hash } from 'bcryptjs';
import { PrismaService } from '../../prisma/prisma.service';

type Candidate = { id: string; name: string; nis: string | null; userId: string | null };
type Issue = { studentId: string; name: string; nis: string | null; reason: 'already_linked' | 'missing_nis' | 'invalid_nis' | 'username_conflict' | 'duplicate_nis' };

@Injectable()
export class QuizStudentAccountService {
  constructor(private readonly prisma: PrismaService, private readonly config: ConfigService) {}

  async getProvisioningPreview() {
    const students = await this.getActiveStudents(this.prisma);
    const users = await this.prisma.user.findMany({ select: { username: true, email: true } });
    const usernames = new Set(users.map(u => u.username?.trim().toLowerCase()).filter(Boolean) as string[]);
    const emails = new Set(users.map(u => u.email.trim().toLowerCase()));
    const issues = this.classify(students, usernames, emails);
    return {
      data: {
        counts: {
          activeStudents: students.length,
          alreadyLinked: issues.filter(x => x.reason === 'already_linked').length,
          missingNis: issues.filter(x => x.reason === 'missing_nis').length,
          invalidNis: issues.filter(x => x.reason === 'invalid_nis').length,
          usernameConflicts: issues.filter(x => x.reason === 'username_conflict').length,
          duplicateNis: issues.filter(x => x.reason === 'duplicate_nis').length,
          eligible: students.length - issues.length,
        },
        issues: issues.slice(0, 30),
        issuesTruncated: issues.length > 30,
      },
      message: 'Pratinjau akun siswa berhasil diperbarui.',
    };
  }

  async provisionStudentAccounts(actorUserId: string) {
    const role = await this.prisma.role.findUnique({ where: { name: 'siswa' }, select: { id: true } });
    if (!role) throw new BadRequestException('Role siswa belum tersedia.');
    const passwordHash = await hash(this.config.get<string>('DEFAULT_USER_PASSWORD') ?? '123456', 12);
    const result = await this.prisma.$transaction(async tx => {
      const students = await this.getActiveStudents(tx);
      const users = await tx.user.findMany({ select: { username: true, email: true } });
      const usernames = new Set(users.map(u => u.username?.trim().toLowerCase()).filter(Boolean) as string[]);
      const emails = new Set(users.map(u => u.email.trim().toLowerCase()));
      const issues = this.classify(students, usernames, emails);
      const skipped = new Set(issues.map(x => x.studentId));
      const created: Array<{ studentId: string; userId: string; username: string }> = [];
      for (const student of students) {
        if (skipped.has(student.id)) continue;
        const username = student.nis!.trim().toLowerCase();
        const base = `${username.replace(/[^a-z0-9._-]/g, '.') || 'siswa'}@siswa.eduflow.local`;
        let email = base;
        for (let n = 2; emails.has(email) || usernames.has(email); n++) email = `${base.split('@')[0]}.${n}@siswa.eduflow.local`;
        const user = await tx.user.create({
          data: { username, email, name: student.name, password: passwordHash, roles: { create: { roleId: role.id } } },
          select: { id: true },
        });
        await tx.student.update({ where: { id: student.id }, data: { userId: user.id } });
        await tx.auditLog.create({
          data: { userId: actorUserId, action: 'student.account.provisioned', entityType: 'Student', entityId: student.id, after: { userId: user.id, username, roles: ['siswa'] } },
        });
        usernames.add(username);
        emails.add(email);
        created.push({ studentId: student.id, userId: user.id, username });
      }
      return { created, issues };
    }, { maxWait: 10_000, timeout: 120_000 });
    const skippedByReason = result.issues.reduce<Record<string, number>>((counts, item) => {
      counts[item.reason] = (counts[item.reason] ?? 0) + 1;
      return counts;
    }, {});
    return {
      data: { created: result.created.length, skipped: result.issues.length, skippedByReason, issues: result.issues.slice(0, 30), issuesTruncated: result.issues.length > 30 },
      message: result.created.length
        ? `${result.created.length} akun login siswa berhasil dibuat. Data bermasalah atau akun yang sudah ada dilewati.`
        : 'Tidak ada akun baru yang dibuat. Periksa daftar siswa yang dilewati.',
    };
  }

  async link(studentId: string, userId: string) {
    const [student, user, role] = await Promise.all([
      this.prisma.student.findFirst({ where: { id: studentId, deletedAt: null } }),
      this.prisma.user.findFirst({ where: { id: userId, deletedAt: null }, include: { roles: { include: { role: true } } } }),
      this.prisma.role.findUnique({ where: { name: 'siswa' } }),
    ]);
    if (!student) throw new NotFoundException('Student not found.');
    if (!user) throw new NotFoundException('User account not found.');
    if (user.roles.some(item => item.role.name !== 'siswa')) throw new BadRequestException('Use a dedicated student account without other roles.');
    if (!role) throw new BadRequestException('Student role is not initialized. Run the latest database migration.');
    if (student.userId && student.userId !== userId) throw new BadRequestException('This student is already linked to another account.');
    const existingStudent = await this.prisma.student.findFirst({ where: { userId, id: { not: studentId }, deletedAt: null } });
    if (existingStudent) throw new BadRequestException('This account is already linked to another student.');
    await this.prisma.$transaction(async tx => {
      await tx.student.update({ where: { id: studentId }, data: { userId } });
      await tx.userRole.createMany({ data: [{ userId, roleId: role.id }], skipDuplicates: true });
    });
    return { message: 'Student account linked successfully.', data: { studentId, userId } };
  }

  private getActiveStudents(client: PrismaService | Prisma.TransactionClient) {
    return client.student.findMany({
      where: { deletedAt: null, isActive: true, academicStatus: 'ACTIVE' },
      select: { id: true, name: true, nis: true, userId: true },
      orderBy: [{ name: 'asc' }, { nis: 'asc' }],
    });
  }

  private classify(students: Candidate[], usernames: Set<string>, emails: Set<string>): Issue[] {
    const issues: Issue[] = [];
    const seenStudentUsernames = new Set<string>();
    for (const student of students) {
      const nis = student.nis?.trim() ?? '';
      const normalizedNis = nis.toLowerCase();
      let reason: Issue['reason'] | null = null;
      if (student.userId) reason = 'already_linked';
      else if (!nis) reason = 'missing_nis';
      else if (!/^[a-z0-9._-]{3,50}$/i.test(nis)) reason = 'invalid_nis';
      else if (seenStudentUsernames.has(normalizedNis)) reason = 'duplicate_nis';
      else if (usernames.has(normalizedNis) || emails.has(normalizedNis)) reason = 'username_conflict';
      if (nis) seenStudentUsernames.add(normalizedNis);
      if (reason) issues.push({ studentId: student.id, name: student.name, nis: student.nis, reason });
    }
    return issues;
  }
}
