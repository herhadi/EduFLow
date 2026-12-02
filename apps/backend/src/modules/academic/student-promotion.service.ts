import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
type Recommendation = 'PROMOTE' | 'REVIEW' | 'RETAIN';
type Decision = 'PROMOTED' | 'RETAINED' | 'GRADUATED';
@Injectable()
export class StudentPromotionService {
  constructor(private readonly prisma: PrismaService) {}
  async getRecommendations(schoolYearId: string, userId: string, roles: string[]) {
    if (!schoolYearId) throw new BadRequestException('Tahun ajaran wajib dipilih.');
    const isOperator = roles.includes('operator_sekolah');
    const isPrincipal = roles.includes('kepala_sekolah');
    let classId: string | undefined;
    if (!isOperator && !isPrincipal) {
      if (!roles.includes('wali_kelas')) throw new ForbiddenException('Akses rekomendasi hanya untuk wali kelas dan Opsek.');
      const teacher = await this.prisma.teacher.findFirst({ where: { userId, deletedAt: null }, select: { id: true } });
      if (!teacher) throw new ForbiddenException('Profil guru tidak ditemukan.');
      const assigned = await this.prisma.class.findFirst({ where: { schoolYearId, homeroomTeacherId: teacher.id, deletedAt: null }, select: { id: true } });
      if (!assigned) return { data: [], class: null };
      classId = assigned.id;
    }
    const data = await this.prisma.studentEnrollment.findMany({
      where: { schoolYearId, isActive: true, deletedAt: null, class: { deletedAt: null, ...(classId ? { id: classId } : {}) } },
      include: { student: { select: { id: true, name: true, nis: true, nisn: true, gender: true } }, class: { select: { id: true, name: true, grade: true, homeroomTeacherId: true } }, promotionRecommendation: true },
      orderBy: [{ class: { name: 'asc' } }, { student: { name: 'asc' } }],
    });
    const enrollmentIds = data.map((row) => row.id);
    const classIds = [...new Set(data.map((row) => row.class.id))];
    const [attendanceItems, scores, agendaTotal, journalTotal] = await Promise.all([
      enrollmentIds.length ? this.prisma.attendanceItem.findMany({ where: { enrollmentId: { in: enrollmentIds } }, select: { enrollmentId: true, status: true } }) : [],
      enrollmentIds.length ? this.prisma.assessmentScore.findMany({ where: { enrollmentId: { in: enrollmentIds }, score: { not: null } }, select: { enrollmentId: true, score: true } }) : [],
      classIds.length ? this.prisma.dailyAgenda.count({ where: { schoolYearId, classId: { in: classIds } } }) : 0,
      classIds.length ? this.prisma.teachingJournal.count({ where: { status: { in: ['SUBMITTED', 'LOCKED'] }, agenda: { schoolYearId, classId: { in: classIds } } } }) : 0,
    ]);
    const attendanceByEnrollment = new Map<string, { present: number; sick: number; excused: number; absent: number }>();
    for (const item of attendanceItems) {
      const summary = attendanceByEnrollment.get(item.enrollmentId) ?? { present: 0, sick: 0, excused: 0, absent: 0 };
      if (item.status === 'PRESENT') summary.present += 1;
      if (item.status === 'SICK') summary.sick += 1;
      if (item.status === 'EXCUSED') summary.excused += 1;
      if (item.status === 'ABSENT') summary.absent += 1;
      attendanceByEnrollment.set(item.enrollmentId, summary);
    }
    const scoreByEnrollment = new Map<string, number[]>();
    for (const item of scores) {
      if (item.score === null) continue;
      const list = scoreByEnrollment.get(item.enrollmentId) ?? [];
      list.push(Number(item.score));
      scoreByEnrollment.set(item.enrollmentId, list);
    }
    return {
      data: data.map((row) => {
        const values = scoreByEnrollment.get(row.id) ?? [];
        return {
          ...row,
          attendanceSummary: attendanceByEnrollment.get(row.id) ?? { present: 0, sick: 0, excused: 0, absent: 0 },
          assessmentSummary: { count: values.length, average: values.length ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length * 100) / 100 : null },
        };
      }),
      journalSummary: { totalAgendas: agendaTotal, completedJournals: journalTotal, pendingJournals: Math.max(agendaTotal - journalTotal, 0) },
    };
  }
  async saveRecommendation(enrollmentId: string, userId: string, recommendation: Recommendation, note?: string) {
    if (!['PROMOTE', 'REVIEW', 'RETAIN'].includes(recommendation)) throw new BadRequestException('Rekomendasi tidak valid.');
    const teacher = await this.prisma.teacher.findFirst({ where: { userId, deletedAt: null }, select: { id: true } });
    if (!teacher) throw new ForbiddenException('Profil guru tidak ditemukan.');
    const enrollment = await this.prisma.studentEnrollment.findFirst({ where: { id: enrollmentId, isActive: true, deletedAt: null }, include: { class: true } });
    if (!enrollment) throw new NotFoundException('Data siswa pada tahun ajaran tersebut tidak ditemukan.');
    if (enrollment.class.homeroomTeacherId !== teacher.id) throw new ForbiddenException('Rekomendasi hanya dapat diisi wali kelas yang ditugaskan.');
    if (await this.prisma.studentPromotionRecommendation.findFirst({ where: { enrollmentId, decision: { not: null } } })) throw new BadRequestException('Keputusan rapat sudah dicatat dan rekomendasi tidak dapat diubah.');
    return this.prisma.studentPromotionRecommendation.upsert({
      where: { enrollmentId },
      create: { enrollmentId, recommendation, note: note?.trim() || null, recommendedByUserId: userId, recommendedAt: new Date() },
      update: { recommendation, note: note?.trim() || null, recommendedByUserId: userId, recommendedAt: new Date() },
    });
  }
  async finalize(payload: { sourceSchoolYearId: string; targetSchoolYearId: string; meetingDate: string; meetingNotes?: string; decisions: Array<{ enrollmentId: string; decision: Decision; targetClassId?: string; note?: string }> }, userId: string) {
    if (!payload.sourceSchoolYearId || !payload.targetSchoolYearId || !payload.meetingDate || !payload.decisions?.length) throw new BadRequestException('Tahun ajaran asal, tujuan, tanggal rapat, dan keputusan siswa wajib diisi.');
    if (payload.sourceSchoolYearId === payload.targetSchoolYearId) throw new BadRequestException('Tahun ajaran tujuan harus berbeda.');
    const [sourceYear, targetYear] = await Promise.all([
      this.prisma.schoolYear.findFirst({ where: { id: payload.sourceSchoolYearId, deletedAt: null } }),
      this.prisma.schoolYear.findFirst({ where: { id: payload.targetSchoolYearId, deletedAt: null } }),
    ]);
    if (!sourceYear || !targetYear) throw new NotFoundException('Tahun ajaran asal atau tujuan tidak ditemukan.');
    if (Number.isNaN(new Date(payload.meetingDate).getTime())) throw new BadRequestException('Tanggal rapat tidak valid.');
    const ids = payload.decisions.map((item) => item.enrollmentId);
    if (new Set(ids).size !== ids.length) throw new BadRequestException('Terdapat siswa ganda dalam daftar keputusan.');
    return this.prisma.$transaction(async (tx) => {
      const results = [];
      for (const item of payload.decisions) {
        if (!['PROMOTED', 'RETAINED', 'GRADUATED'].includes(item.decision)) throw new BadRequestException('Jenis keputusan tidak valid.');
        const enrollment = await tx.studentEnrollment.findFirst({ where: { id: item.enrollmentId, schoolYearId: sourceYear.id, isActive: true, deletedAt: null }, include: { student: true } });
        if (!enrollment) throw new BadRequestException('Ada siswa yang bukan bagian dari tahun ajaran asal atau sudah diproses.');
        if (item.decision !== 'GRADUATED') {
          if (!item.targetClassId) throw new BadRequestException('Kelas tujuan wajib dipilih untuk siswa yang masih bersekolah.');
          const targetClass = await tx.class.findFirst({ where: { id: item.targetClassId, schoolYearId: targetYear.id, deletedAt: null }, select: { id: true } });
          if (!targetClass) throw new BadRequestException('Kelas tujuan tidak sesuai tahun ajaran tujuan.');
          const existing = await tx.studentEnrollment.findFirst({ where: { studentId: enrollment.studentId, schoolYearId: targetYear.id, isActive: true, deletedAt: null } });
          if (existing) throw new BadRequestException(`Siswa ${enrollment.student.name} sudah memiliki enrollment aktif pada tahun ajaran tujuan.`);
          await tx.studentEnrollment.create({ data: { studentId: enrollment.studentId, classId: targetClass.id, schoolYearId: targetYear.id, isActive: true, startedAt: targetYear.startsAt } });
        }
        await tx.studentEnrollment.update({ where: { id: enrollment.id }, data: { isActive: false, endedAt: targetYear.startsAt } });
        await tx.student.update({ where: { id: enrollment.studentId }, data: { academicStatus: item.decision === 'GRADUATED' ? 'ALUMNI' : 'ACTIVE' } });
        const data = { decision: item.decision, decisionNote: item.note?.trim() || null, meetingDate: new Date(payload.meetingDate), meetingNotes: payload.meetingNotes?.trim() || null, decidedByUserId: userId, decidedAt: new Date(), targetClassId: item.targetClassId ?? null };
        await tx.studentPromotionRecommendation.upsert({ where: { enrollmentId: enrollment.id }, create: { enrollmentId: enrollment.id, ...data }, update: data });
        results.push({ studentId: enrollment.studentId, decision: item.decision });
      }
      return { message: 'Keputusan rapat berhasil diproses.', count: results.length, results };
    });
  }
}
