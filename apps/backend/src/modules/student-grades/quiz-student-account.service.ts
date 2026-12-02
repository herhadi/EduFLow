import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class QuizStudentAccountService {
  constructor(private readonly prisma: PrismaService) {}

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
}
