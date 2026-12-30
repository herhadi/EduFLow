import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { AgendaStatus, AssessmentStatus, AttendanceState, AttendanceStatus } from '@prisma/client';
import { STORAGE_PROVIDER, StorageProvider } from '../../infrastructure/storage/storage-provider';
import { PrismaService } from '../../prisma/prisma.service';
import { getSchoolTimezoneOffsetMinutes } from '../../common/utils/school-timezone';
import { ReportExportService, type ReportRow } from './report-export.service';

type ExportFormat = 'excel' | 'pdf';
type ReportType =
  | 'attendance-summary'
  | 'teacher-teaching'
  | 'empty-classes'
  | 'student-attendance'
  | 'supervision-notes';
type AttendanceSummaryReport = {
  total: number;
  present: number;
  sick: number;
  excused: number;
  absent: number;
};

const lateSubmitToleranceMinutes = 15;

@Injectable()
export class ReportingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly reportExportService: ReportExportService,
    @Inject(STORAGE_PROVIDER) private readonly storage: StorageProvider,
  ) {}

  async getSupervisionTeachers() {
    const teachers = await this.prisma.teacher.findMany({
      where: { isActive: true, deletedAt: null },
      select: { id: true, name: true, nip: true },
      orderBy: { name: 'asc' },
    });
    return { data: teachers };
  }

  async getSupervisionRecords() {
    const records = await this.prisma.supervisionRecord.findMany({
      include: { teacher: { select: { id: true, name: true, nip: true } }, createdBy: { select: { id: true, name: true } } },
      orderBy: [{ status: 'asc' }, { observationDate: 'desc' }, { createdAt: 'desc' }],
      take: 250,
    });
    return { data: records };
  }

  async createSupervisionRecord(createdById: string, input: {
    teacherId: string; observationDate: string; focus: string; findings: string;
    recommendation: string; followUpOwner?: string; dueDate?: string;
  }) {
    if ([input.teacherId, input.observationDate, input.focus, input.findings, input.recommendation]
      .some((value) => typeof value !== 'string' || !value.trim())) {
      throw new BadRequestException('Guru, tanggal observasi, fokus, temuan, dan rekomendasi wajib diisi');
    }
    const observationDate = new Date(input.observationDate + 'T00:00:00.000Z');
    const dueDate = input.dueDate ? new Date(input.dueDate + 'T00:00:00.000Z') : null;
    if (Number.isNaN(observationDate.getTime()) || (input.dueDate && (!dueDate || Number.isNaN(dueDate.getTime())))) {
      throw new BadRequestException('Format tanggal supervisi tidak valid');
    }
    const teacher = await this.prisma.teacher.findFirst({
      where: { id: input.teacherId, deletedAt: null, isActive: true }, select: { id: true },
    });
    if (!teacher) throw new BadRequestException('Guru tidak ditemukan atau tidak aktif');
    const record = await this.prisma.supervisionRecord.create({
      data: {
        teacherId: input.teacherId, createdById, observationDate,
        focus: input.focus.trim(), findings: input.findings.trim(),
        recommendation: input.recommendation.trim(),
        followUpOwner: input.followUpOwner?.trim() || null, dueDate,
      },
      include: { teacher: { select: { id: true, name: true } }, createdBy: { select: { id: true, name: true } } },
    });
    await this.prisma.auditLog.create({
      data: { userId: createdById, action: 'CREATE', entityType: 'SupervisionRecord', entityId: record.id,
        after: { teacherId: record.teacherId, observationDate: record.observationDate.toISOString(), focus: record.focus, status: record.status } },
    });
    return { data: record };
  }

  async updateSupervisionRecord(updatedById: string, id: string, input: {
    status?: string; followUpNote?: string; followUpOwner?: string; dueDate?: string | null;
  }) {
    const allowedStatuses = ['OPEN', 'IN_PROGRESS', 'COMPLETED'];
    if (input.status !== undefined && !allowedStatuses.includes(input.status)) {
      throw new BadRequestException('Status tindak lanjut tidak valid');
    }
    const before = await this.prisma.supervisionRecord.findUnique({ where: { id } });
    if (!before) throw new BadRequestException('Catatan supervisi tidak ditemukan');
    let dueDate: Date | null | undefined;
    if (input.dueDate !== undefined) {
      dueDate = input.dueDate ? new Date(input.dueDate + 'T00:00:00.000Z') : null;
      if (dueDate && Number.isNaN(dueDate.getTime())) throw new BadRequestException('Tanggal target tidak valid');
    }
    const record = await this.prisma.supervisionRecord.update({
      where: { id },
      data: {
        ...(input.status !== undefined ? { status: input.status as 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' } : {}),
        ...(input.followUpNote !== undefined ? { followUpNote: input.followUpNote.trim() || null } : {}),
        ...(input.followUpOwner !== undefined ? { followUpOwner: input.followUpOwner.trim() || null } : {}),
        ...(input.dueDate !== undefined ? { dueDate } : {}),
      },
      include: { teacher: { select: { id: true, name: true } }, createdBy: { select: { id: true, name: true } } },
    });
    await this.prisma.auditLog.create({
      data: { userId: updatedById, action: 'UPDATE', entityType: 'SupervisionRecord', entityId: id,
        before: { status: before.status, followUpNote: before.followUpNote },
        after: { status: record.status, followUpNote: record.followUpNote } },
    });
    return { data: record };
  }

  async getOperationalToday() {
    const { dateOnly, nextDateOnly, startOfDay, endOfDay } = this.getSchoolTodayRange();
    const agendaDateWhere = {
      gte: dateOnly,
      lt: nextDateOnly,
    };

    const [
      agendas,
      totalTeachingTeachers,
      submittedTeachers,
      attendanceItems,
      reminderSent,
      summarySent,
      failedNotifications,
    ] = await Promise.all([
      this.prisma.dailyAgenda.findMany({
        where: {
          date: agendaDateWhere,
        },
        include: {
          class: true,
          subject: true,
          teacher: true,
          substituteTeacher: true,
          schedule: true,
          attendance: {
            include: { items: true },
          },
        },
        orderBy: [{ class: { name: 'asc' } }, { schedule: { startsAt: 'asc' } }],
      }),
      this.prisma.dailyAgenda.findMany({
        where: {
          date: agendaDateWhere,
        },
        distinct: ['teacherId'],
        select: { teacherId: true },
      }),
      this.prisma.attendance.findMany({
        where: {
          agenda: { date: agendaDateWhere },
          submittedById: { not: null },
        },
        distinct: ['submittedById'],
        select: { submittedById: true },
      }),
      this.prisma.attendanceItem.findMany({
        where: {
          attendance: {
            agenda: { date: agendaDateWhere },
            submittedAt: { not: null },
          },
        },
        select: { status: true },
      }),
      this.prisma.notificationLog.count({
        where: {
          status: 'SENT',
          templateKey: 'teacher.reminder.before-class',
          sentAt: {
            gte: startOfDay,
            lt: endOfDay,
          },
        },
      }),
      this.prisma.notificationLog.count({
        where: {
          status: 'SENT',
          templateKey: 'attendance.summary.daily',
          sentAt: {
            gte: startOfDay,
            lt: endOfDay,
          },
        },
      }),
      this.prisma.notificationLog.count({
        where: {
          status: 'FAILED',
          createdAt: {
            gte: startOfDay,
            lt: endOfDay,
          },
        },
      }),
    ]);

    const inProgress = agendas.filter(
      (agenda) => agenda.status === AgendaStatus.IN_PROGRESS,
    ).length;
    const completed = agendas.filter(
      (agenda) => agenda.status === AgendaStatus.COMPLETED,
    ).length;
    const empty = agendas.filter((agenda) => agenda.status === AgendaStatus.EMPTY).length;
    const submittedStates: AttendanceState[] = [
      AttendanceState.SUBMITTED,
      AttendanceState.APPROVED,
      AttendanceState.CORRECTED,
      AttendanceState.LOCKED,
    ];
    const isSubmittedAttendance = (attendance?: { state: AttendanceState; submittedAt: Date | null } | null) =>
      Boolean(attendance?.submittedAt) ||
      Boolean(attendance && submittedStates.includes(attendance.state));

    const notSubmitted = agendas.filter((agenda) => {
      if (!agenda.attendance) {
        return agenda.status !== AgendaStatus.COMPLETED;
      }

      return !isSubmittedAttendance(agenda.attendance);
    }).length;
    const checklistMissing = agendas.filter((agenda) => {
      if (!agenda.attendance || !isSubmittedAttendance(agenda.attendance)) {
        return false;
      }

      return (
        agenda.attendance.teacherPresent !== true ||
        agenda.attendance.studentAttendanceDone !== true ||
        agenda.attendance.materialFilled !== true ||
        agenda.attendance.classPhotoDone !== true
      );
    });
    const withIssueNotes = agendas.filter((agenda) => agenda.attendance?.issueNotes);
    const substituteAgendas = agendas.filter((agenda) => agenda.substituteTeacher);
    const todayItems = await Promise.all(agendas.map(async (agenda) => ({
        deadlineAt: this.getAgendaDeadline(agenda.date, agenda.schedule?.endsAt)?.toISOString() ?? null,
        agendaId: agenda.id,
        className: agenda.class.name,
        subjectName: agenda.subject.name,
        teacherName: agenda.teacher.name,
        substituteTeacherName: agenda.substituteTeacher?.name ?? null,
        startsAt: agenda.schedule?.startsAt ?? null,
        endsAt: agenda.schedule?.endsAt ?? null,
        status: agenda.status,
        attendanceState: agenda.attendance?.state ?? null,
        hasAttendance: Boolean(agenda.attendance),
        isLateSubmitted: this.isLateSubmit(agenda.date, agenda.schedule?.endsAt, agenda.attendance?.submittedAt ?? null),
        isPastDue: this.isPastDue(agenda.date, agenda.schedule?.endsAt, agenda.attendance?.submittedAt ?? null),
        submittedAt: agenda.attendance?.submittedAt?.toISOString() ?? null,
        teacherPresent: agenda.attendance?.teacherPresent ?? null,
        studentAttendanceDone: agenda.attendance?.studentAttendanceDone ?? null,
        materialFilled: agenda.attendance?.materialFilled ?? null,
        classPhotoDone: agenda.attendance?.classPhotoDone ?? null,
        materialNotes: agenda.attendance?.notes ?? null,
        issueNotes: agenda.attendance?.issueNotes ?? null,
        classPhotoName: agenda.attendance?.classPhotoName ?? null,
        classPhotoSize: agenda.attendance?.classPhotoSize ?? null,
        classPhotoTakenAt: agenda.attendance?.classPhotoTakenAt?.toISOString() ?? null,
        classPhotoLatitude: agenda.attendance?.classPhotoLatitude ?? null,
        classPhotoLongitude: agenda.attendance?.classPhotoLongitude ?? null,
        classPhotoAccuracy: agenda.attendance?.classPhotoAccuracy ?? null,
        classPhotoUrl: await this.createClassPhotoUrl(agenda.attendance),
      })));
    const followUpItems = todayItems
      .filter(
        (agenda) =>
          agenda.status === AgendaStatus.EMPTY ||
          !agenda.attendanceState ||
          !isSubmittedAttendance({ state: agenda.attendanceState as AttendanceState, submittedAt: agenda.submittedAt ? new Date(agenda.submittedAt) : null }) ||
          (agenda.attendanceState && ![agenda.teacherPresent, agenda.studentAttendanceDone, agenda.materialFilled, agenda.classPhotoDone].every(Boolean)) ||
          Boolean(agenda.issueNotes),
      )
      .slice(0, 8);

    const studentAttendance = this.countAttendanceItems(attendanceItems);
    const totalTeachers = totalTeachingTeachers.length;
    const submittedTeacherCount = submittedTeachers.length;

    return {
      data: {
        date: this.formatUtcDateOnly(dateOnly),
        classes: {
          totalToday: agendas.length,
          inProgress,
          completed,
          empty,
          notSubmitted,
        },
        teachers: {
          totalTeaching: totalTeachers,
          submitted: submittedTeacherCount,
          notSubmitted: Math.max(totalTeachers - submittedTeacherCount, 0),
        },
        students: studentAttendance,
        notifications: {
          reminderSent,
          summarySent,
          failed: failedNotifications,
        },
        kbm: {
          checklist: {
            teacherPresent: agendas.filter(
              (agenda) => agenda.attendance?.teacherPresent === true,
            ).length,
            studentAttendanceDone: agendas.filter(
              (agenda) => agenda.attendance?.studentAttendanceDone === true,
            ).length,
            materialFilled: agendas.filter(
              (agenda) => agenda.attendance?.materialFilled === true,
            ).length,
            classPhotoDone: agendas.filter(
              (agenda) => agenda.attendance?.classPhotoDone === true,
            ).length,
            missing: checklistMissing.length,
            withIssueNotes: withIssueNotes.length,
          },
          substitutes: {
            total: substituteAgendas.length,
            items: substituteAgendas.slice(0, 5).map((agenda) => ({
              agendaId: agenda.id,
              className: agenda.class.name,
              subjectName: agenda.subject.name,
              teacherName: agenda.teacher.name,
              substituteTeacherName: agenda.substituteTeacher?.name ?? null,
              startsAt: agenda.schedule?.startsAt ?? null,
              endsAt: agenda.schedule?.endsAt ?? null,
            })),
          },
          followUpItems,
          todayItems,
        },
      },
    };
  }

  private async createClassPhotoUrl(attendance?: {
    classPhotoKey?: string | null;
    classPhotoMimeType?: string | null;
    classPhotoName?: string | null;
  } | null) {
    if (!attendance?.classPhotoKey) {
      return null;
    }

    return this.storage.createDownloadUrl(attendance.classPhotoKey, attendance.classPhotoName ?? 'foto-kelas', {
      contentType: attendance.classPhotoMimeType ?? undefined,
      disposition: 'inline',
    }).catch(() => null);
  }

  private getAgendaDeadline(date: Date, endsAt?: string | null) {
    if (!endsAt) return null;

    const [hoursText, minutesText] = endsAt.split(':');
    const hours = Number(hoursText);
    const minutes = Number(minutesText);

    if (!Number.isFinite(hours) || !Number.isFinite(minutes)) {
      return null;
    }

    const utc = Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate(),
      hours,
      minutes + lateSubmitToleranceMinutes - this.getSchoolTimezoneOffsetMinutes(),
    );

    return new Date(utc);
  }

  private isPastDue(date: Date, endsAt: string | null | undefined, submittedAt: Date | null) {
    const deadline = this.getAgendaDeadline(date, endsAt);
    return Boolean(deadline && !submittedAt && Date.now() > deadline.getTime());
  }

  async getReportData({
    date,
    month,
    from,
    to,
    reportType,
  }: {
    date?: string;
    month?: string;
    from?: string;
    to?: string;
    reportType: string;
  }) {
    const normalizedReportType = this.normalizeReportType(reportType);
    const reportDate = date ? this.toDateOnly(date) : this.getTodayRange().startOfDay;
    const rows = await this.getReportRows(normalizedReportType, reportDate, month, from, to);
    return {
      data: rows,
      reportType: normalizedReportType,
      reportName: this.getReportName(normalizedReportType),
      total: rows.length,
    };
  }

  async exportReport({
    date,
    month,
    from,
    to,
    paper,
    orientation,
    format,
    reportType,
  }: {
    date?: string;
    month?: string;
    from?: string;
    to?: string;
    paper?: string;
    orientation?: string;
    format: ExportFormat;
    reportType: string;
  }) {
    const normalizedReportType = this.normalizeReportType(reportType);
    const reportDate = date ? this.toDateOnly(date) : this.getTodayRange().startOfDay;
    const rows = await this.getReportRows(normalizedReportType, reportDate, month, from, to);
    const reportName = this.getReportName(normalizedReportType);
    const dateLabel = month ?? (from && to ? from + '_' + to : this.formatDateOnly(reportDate));

    if (format === 'pdf') {
      return {
        buffer: await this.reportExportService.toPdf(`${reportName} ${dateLabel}`, rows, {
          paper: paper === 'F4' ? [595.28, 935.43] : (['A4', 'A3', 'Letter'].includes(paper ?? '') ? paper : 'A4'),
          orientation: orientation === 'portrait' ? 'portrait' : 'landscape',
        }),
        contentType: 'application/pdf',
        filename: `${normalizedReportType}-${dateLabel}.pdf`,
      };
    }

    return {
      buffer: this.reportExportService.toExcel(`${reportName} ${dateLabel}`, rows),
      contentType:
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      filename: `${normalizedReportType}-${dateLabel}.xlsx`,
    };
  }

  async getTeacherPerformance({
    from,
    to,
  }: {
    from?: string;
    to?: string;
  }) {
    const { startOfDay, endOfDay } = this.getReportRange(from, to, 30);
    const agendas = await this.prisma.dailyAgenda.findMany({
      where: {
        date: { gte: startOfDay, lt: endOfDay },
        status: { not: AgendaStatus.CANCELLED },
      },
      include: {
        teacher: true,
        class: true,
        subject: true,
        schedule: true,
        attendance: true,
      },
      orderBy: [{ teacher: { name: 'asc' } }, { date: 'desc' }],
    });

    const teacherMap = new Map<
      string,
      {
        teacherId: string;
        teacherName: string;
        totalSessions: number;
        submittedSessions: number;
        lateSubmissions: number;
        emptyClasses: number;
        notSubmitted: number;
        latestSessions: Array<{
          agendaId: string;
          date: string;
          className: string;
          subjectName: string;
          agendaStatus: string;
          attendanceState: string | null;
          submittedAt: string | null;
          isLate: boolean;
        }>;
      }
    >();

    for (const agenda of agendas) {
      const performance = teacherMap.get(agenda.teacherId) ?? {
        teacherId: agenda.teacherId,
        teacherName: agenda.teacher.name,
        totalSessions: 0,
        submittedSessions: 0,
        lateSubmissions: 0,
        emptyClasses: 0,
        notSubmitted: 0,
        latestSessions: [],
      };
      const isSubmitted = Boolean(agenda.attendance?.submittedAt);
      const isLate = this.isLateSubmit(
        agenda.date,
        agenda.schedule?.endsAt,
        agenda.attendance?.submittedAt ?? null,
      );

      performance.totalSessions += 1;
      performance.submittedSessions += isSubmitted ? 1 : 0;
      performance.lateSubmissions += isLate ? 1 : 0;
      performance.emptyClasses += agenda.status === AgendaStatus.EMPTY ? 1 : 0;
      performance.notSubmitted += isSubmitted ? 0 : 1;

      if (performance.latestSessions.length < 5) {
        performance.latestSessions.push({
          agendaId: agenda.id,
          date: this.formatDateOnly(agenda.date),
          className: agenda.class.name,
          subjectName: agenda.subject.name,
          agendaStatus: agenda.status,
          attendanceState: agenda.attendance?.state ?? null,
          submittedAt: agenda.attendance?.submittedAt?.toISOString() ?? null,
          isLate,
        });
      }

      teacherMap.set(agenda.teacherId, performance);
    }

    const teachers = Array.from(teacherMap.values())
      .map((performance) => ({
        ...performance,
        onTimeSubmissions: Math.max(
          performance.submittedSessions - performance.lateSubmissions,
          0,
        ),
        submitRate:
          performance.totalSessions > 0
            ? Math.round(
                (performance.submittedSessions / performance.totalSessions) * 100,
              )
            : 0,
      }))
      .sort((left, right) => {
        if (right.lateSubmissions !== left.lateSubmissions) {
          return right.lateSubmissions - left.lateSubmissions;
        }

        if (right.emptyClasses !== left.emptyClasses) {
          return right.emptyClasses - left.emptyClasses;
        }

        if (right.notSubmitted !== left.notSubmitted) {
          return right.notSubmitted - left.notSubmitted;
        }

        if (left.submitRate !== right.submitRate) {
          return left.submitRate - right.submitRate;
        }

        if (right.totalSessions !== left.totalSessions) {
          return right.totalSessions - left.totalSessions;
        }

        return left.teacherName.localeCompare(right.teacherName, 'id');
      });

    return {
      data: {
        from: this.formatDateOnly(startOfDay),
        to: this.formatDateOnly(new Date(endOfDay.getTime() - 1)),
        totalTeachers: teachers.length,
        totalSessions: teachers.reduce(
          (total, teacher) => total + teacher.totalSessions,
          0,
        ),
        totalLateSubmissions: teachers.reduce(
          (total, teacher) => total + teacher.lateSubmissions,
          0,
        ),
        totalEmptyClasses: teachers.reduce(
          (total, teacher) => total + teacher.emptyClasses,
          0,
        ),
        teachers,
      },
    };
  }

  async getReportPeriodOptions(schoolYearId?: string) {
    const schoolYears = await this.prisma.schoolYear.findMany({
      where: { deletedAt: null },
      orderBy: { startsAt: 'desc' },
      select: { id: true, name: true, startsAt: true, endsAt: true },
    });
    const yearId = schoolYearId && schoolYears.some((item) => item.id === schoolYearId)
      ? schoolYearId
      : schoolYears[0]?.id;
    const semesters = yearId ? await this.prisma.semester.findMany({
      where: { schoolYearId: yearId, deletedAt: null },
      orderBy: { startsAt: 'asc' },
      select: { id: true, type: true, startsAt: true, endsAt: true },
    }) : [];
    return { data: {
      schoolYears,
      semesters,
      selectedSchoolYearId: yearId ?? null,
      selectedSemesterId: semesters[0]?.id ?? null,
    } };
  }

  async getAcademicEvaluation(schoolYearId?: string, semesterId?: string) {
    const schoolYears = await this.prisma.schoolYear.findMany({ where: { deletedAt: null }, orderBy: { startsAt: "desc" }, select: { id: true, name: true, startsAt: true, endsAt: true } });
    const yearId = schoolYearId && schoolYears.some(x => x.id === schoolYearId) ? schoolYearId : schoolYears[0]?.id;
    const semesters = yearId ? await this.prisma.semester.findMany({ where: { schoolYearId: yearId, deletedAt: null }, orderBy: { startsAt: "asc" }, select: { id: true, type: true, startsAt: true, endsAt: true } }) : [];
    const termId = semesterId && semesters.some(x => x.id === semesterId) ? semesterId : semesters[0]?.id;
    if (!yearId || !termId) return { data: { schoolYears, semesters, selectedSchoolYearId: yearId ?? null, selectedSemesterId: termId ?? null, semesterComparison: [], overall: null, classes: [], subjects: [], source: "EDUFLOW_ASSESSMENTS" } };
    const assessments = await this.prisma.assessment.findMany({ where: { schoolYearId: yearId, semesterId: termId, status: { in: [AssessmentStatus.SUBMITTED, AssessmentStatus.LOCKED] }, deletedAt: null }, select: { maxScore: true, weight: true, class: { select: { id: true, name: true, grade: true } }, subject: { select: { id: true, name: true } }, scores: { where: { score: { not: null } }, select: { studentId: true, score: true } } } });
    type Row = { classId: string; className: string; grade: string | null; subjectId: string; subjectName: string; total: number; weight: number; count: number; students: Set<string>; below60: number; from60to74: number; from75to89: number; atLeast90: number };
    const map = new Map<string, Row>(), allStudents = new Set<string>();
    let total = 0, weights = 0, scoreCount = 0;
    for (const a of assessments) {
      const max = Number(a.maxScore), w = Number(a.weight);
      if (!(max > 0) || !(w > 0)) continue;
      for (const score of a.scores) {
        const raw = Number(score.score); if (!Number.isFinite(raw)) continue;
        const value = Math.max(0, Math.min(100, raw / max * 100)), key = a.class.id + ":" + a.subject.id;
        let row = map.get(key);
        if (!row) { row = { classId:a.class.id,className:a.class.name,grade:a.class.grade,subjectId:a.subject.id,subjectName:a.subject.name,total:0,weight:0,count:0,students:new Set(),below60:0,from60to74:0,from75to89:0,atLeast90:0 }; map.set(key,row); }
        row.total += value*w; row.weight += w; row.count++; row.students.add(score.studentId); allStudents.add(score.studentId);
        if (value < 60) row.below60++; else if (value < 75) row.from60to74++; else if (value < 90) row.from75to89++; else row.atLeast90++;
        total += value*w; weights += w; scoreCount++;
      }
    }
    const subjects = [...map.values()].map(r => ({ classId:r.classId,className:r.className,grade:r.grade,subjectId:r.subjectId,subjectName:r.subjectName,scoreCount:r.count,studentCount:r.students.size,average:r.weight ? Math.round(r.total/r.weight*100)/100 : 0,below60:r.below60,from60to74:r.from60to74,from75to89:r.from75to89,atLeast90:r.atLeast90 })).sort((a,b) => (a.grade ?? "").localeCompare(b.grade ?? "") || a.className.localeCompare(b.className) || a.subjectName.localeCompare(b.subjectName));
    const classMap = new Map<string,{classId:string;className:string;grade:string|null;total:number;count:number;scores:number}>();
    for (const r of subjects) { let c=classMap.get(r.classId); if (!c) { c={classId:r.classId,className:r.className,grade:r.grade,total:0,count:0,scores:0}; classMap.set(r.classId,c); } c.total+=r.average; c.count++; c.scores+=r.scoreCount; }
    const classes=[...classMap.values()].map(c=>({classId:c.classId,className:c.className,grade:c.grade,subjectCount:c.count,scoreCount:c.scores,average:c.count?Math.round(c.total/c.count*100)/100:0}));
    const comparisonAssessments = await this.prisma.assessment.findMany({ where: { schoolYearId: yearId, semesterId: { in: semesters.map(x => x.id) }, status: { in: [AssessmentStatus.SUBMITTED, AssessmentStatus.LOCKED] }, deletedAt: null }, select: { semesterId: true, maxScore: true, weight: true, scores: { where: { score: { not: null } }, select: { studentId: true, score: true } } } });
    const comparisonMap = new Map<string, { total: number; weight: number; scores: number; students: Set<string> }>();
    for (const a of comparisonAssessments) {
      const max = Number(a.maxScore), w = Number(a.weight);
      if (!(max > 0) || !(w > 0)) continue;
      let item = comparisonMap.get(a.semesterId);
      if (!item) { item = { total: 0, weight: 0, scores: 0, students: new Set() }; comparisonMap.set(a.semesterId, item); }
      for (const score of a.scores) { const raw = Number(score.score); if (!Number.isFinite(raw)) continue; const value = Math.max(0, Math.min(100, raw / max * 100)); item.total += value * w; item.weight += w; item.scores++; item.students.add(score.studentId); }
    }
    const semesterComparison = semesters.map(term => { const item = comparisonMap.get(term.id); return { semesterId: term.id, type: term.type, average: item && item.weight ? Math.round(item.total / item.weight * 100) / 100 : null, studentCount: item?.students.size ?? 0, scoreCount: item?.scores ?? 0 }; });
    return { data:{schoolYears,semesters,selectedSchoolYearId:yearId,selectedSemesterId:termId,source:"EDUFLOW_ASSESSMENTS",importedOfficialRapor:false,semesterComparison,overall:{average:weights?Math.round(total/weights*100)/100:0,studentCount:allStudents.size,scoreCount,classCount:classes.length,subjectCount:new Set(subjects.map(x=>x.subjectId)).size,distribution:{below60:subjects.reduce((n,x)=>n+x.below60,0),from60to74:subjects.reduce((n,x)=>n+x.from60to74,0),from75to89:subjects.reduce((n,x)=>n+x.from75to89,0),atLeast90:subjects.reduce((n,x)=>n+x.atLeast90,0)}},classes,subjects} };
  }

  async getStudentReport({
    classId,
    from,
    status,
    to,
  }: {
    classId?: string;
    from?: string;
    status?: string;
    to?: string;
  }) {
    const { startOfDay, endOfDay } = this.getReportRange(from, to, 30);
    const normalizedStatus = this.normalizeAttendanceStatus(status);
    const [items, enrolledStudents, gradeScores] = await Promise.all([
      this.prisma.attendanceItem.findMany({
        where: {
          attendance: {
            agenda: {
              date: { gte: startOfDay, lt: endOfDay },
            },
            ...(classId ? { classId } : {}),
          },
        },
        include: {
          student: {
            include: {
              guardians: {
                where: { deletedAt: null },
                include: { guardian: true },
              },
            },
          },
          attendance: {
            include: {
              agenda: {
                include: { class: true, subject: true, teacher: true },
              },
            },
          },
        },
        orderBy: [
          { student: { name: 'asc' } },
          { attendance: { agenda: { date: 'desc' } } },
        ],
      }),
      classId
        ? this.prisma.student.findMany({
            where: {
              deletedAt: null,
              enrollments: {
                some: { classId, isActive: true, deletedAt: null },
              },
            },
            include: {
              guardians: {
                where: { deletedAt: null },
                include: { guardian: true },
              },
              enrollments: {
                where: { classId, isActive: true, deletedAt: null },
                include: { class: true, schoolYear: true },
              },
            },
            orderBy: { name: 'asc' },
          })
        : Promise.resolve([]),
      this.prisma.assessmentScore.findMany({
        where: {
          score: { not: null },
          assessment: {
            assessmentDate: { gte: startOfDay, lt: endOfDay },
            status: { in: [AssessmentStatus.SUBMITTED, AssessmentStatus.LOCKED] },
            deletedAt: null,
            ...(classId ? { classId } : {}),
          },
        },
        include: {
          assessment: {
            include: {
              class: true,
              subject: true,
              teacher: true,
            },
          },
          student: {
            include: {
              guardians: {
                where: { deletedAt: null },
                include: { guardian: true },
              },
            },
          },
        },
        orderBy: [{ assessment: { assessmentDate: 'desc' } }],
      }),
    ]);

    const studentMap = new Map<
      string,
      {
        studentId: string;
        studentName: string;
        nis: string | null;
        nisn: string | null;
        classId: string | null;
        className: string | null;
        guardianName: string | null;
        guardianContact: string | null;
        summary: AttendanceSummaryReport;
        riskLevel: 'HIGH' | 'MEDIUM' | 'LOW';
        riskReason: string;
        dailyGrades: {
          available: boolean;
          averageScore: number | null;
          latestScore: number | null;
          records: Array<unknown>;
        };
        latestRecords: Array<{
          id: string;
          date: string;
          className: string;
          subjectName: string;
          teacherName: string;
          status: AttendanceStatus;
          notes: string | null;
        }>;
      }
    >();

    for (const item of items) {
      const guardian = item.student.guardians.find((entry) => entry.isPrimary) ?? item.student.guardians[0];
      const current = studentMap.get(item.studentId) ?? {
        studentId: item.studentId,
        studentName: item.student.name,
        nis: item.student.nis,
        nisn: item.student.nisn,
        classId: item.attendance.agenda.classId,
        className: item.attendance.agenda.class.name,
        guardianName: guardian?.guardian.name ?? null,
        guardianContact: guardian?.guardian.phone ?? guardian?.guardian.email ?? null,
        summary: this.emptyAttendanceSummary(),
        riskLevel: 'LOW' as const,
        riskReason: 'Kehadiran relatif aman',
        dailyGrades: {
          available: false,
          averageScore: null,
          latestScore: null,
          records: [],
        },
        latestRecords: [],
      };

      this.addAttendanceStatus(current.summary, item.status);

      if (current.latestRecords.length < 5) {
        current.latestRecords.push({
          id: item.id,
          date: this.formatDateOnly(item.attendance.agenda.date),
          className: item.attendance.agenda.class.name,
          subjectName: item.attendance.agenda.subject.name,
          teacherName: item.attendance.agenda.teacher.name,
          status: item.status,
          notes: item.notes,
        });
      }

      studentMap.set(item.studentId, current);
    }

    for (const score of gradeScores) {
      const guardian = score.student.guardians.find((entry) => entry.isPrimary) ?? score.student.guardians[0];
      const current = studentMap.get(score.studentId) ?? {
        studentId: score.studentId,
        studentName: score.student.name,
        nis: score.student.nis,
        nisn: score.student.nisn,
        classId: score.assessment.classId,
        className: score.assessment.class.name,
        guardianName: guardian?.guardian.name ?? null,
        guardianContact: guardian?.guardian.phone ?? guardian?.guardian.email ?? null,
        summary: this.emptyAttendanceSummary(),
        riskLevel: 'LOW' as const,
        riskReason: 'Kehadiran relatif aman',
        dailyGrades: {
          available: false,
          averageScore: null,
          latestScore: null,
          records: [],
        },
        latestRecords: [],
      };
      const numericScore = Number(score.score);
      const gradeRecords = current.dailyGrades.records as Array<{
        id: string;
        date: string;
        title: string;
        type: string;
        className: string;
        subjectName: string;
        teacherName: string;
        score: number;
        maxScore: number;
        notes: string | null;
      }>;

      gradeRecords.push({
        id: score.id,
        date: this.formatDateOnly(score.assessment.assessmentDate),
        title: score.assessment.title,
        type: score.assessment.type,
        className: score.assessment.class.name,
        subjectName: score.assessment.subject.name,
        teacherName: score.assessment.teacher.name,
        score: numericScore,
        maxScore: Number(score.assessment.maxScore),
        notes: score.notes,
      });

      const totalScore = gradeRecords.reduce((total, record) => total + record.score, 0);
      current.dailyGrades = {
        available: true,
        averageScore: gradeRecords.length ? Math.round((totalScore / gradeRecords.length) * 100) / 100 : null,
        latestScore: gradeRecords[0]?.score ?? null,
        records: gradeRecords.slice(0, 5),
      };
      studentMap.set(score.studentId, current);
    }

    for (const student of enrolledStudents) {
      if (studentMap.has(student.id)) {
        continue;
      }

      const guardian = student.guardians.find((entry) => entry.isPrimary) ?? student.guardians[0];
      const enrollment = student.enrollments[0];
      studentMap.set(student.id, {
        studentId: student.id,
        studentName: student.name,
        nis: student.nis,
        nisn: student.nisn,
        classId: enrollment?.classId ?? classId ?? null,
        className: enrollment?.class.name ?? null,
        guardianName: guardian?.guardian.name ?? null,
        guardianContact: guardian?.guardian.phone ?? guardian?.guardian.email ?? null,
        summary: this.emptyAttendanceSummary(),
        riskLevel: 'LOW',
        riskReason: 'Belum ada presensi pada rentang ini',
        dailyGrades: {
          available: false,
          averageScore: null,
          latestScore: null,
          records: [],
        },
        latestRecords: [],
      });
    }

    const students = Array.from(studentMap.values()).map((student) => ({
      ...student,
      summary: {
        ...student.summary,
        total:
          student.summary.present +
          student.summary.sick +
          student.summary.excused +
          student.summary.absent,
      },
      ...this.getStudentRisk(student.summary),
    }));
    const visibleStudents = normalizedStatus
      ? students.filter((student) => {
          const countByStatus: Record<AttendanceStatus, number> = {
            [AttendanceStatus.PRESENT]: student.summary.present,
            [AttendanceStatus.SICK]: student.summary.sick,
            [AttendanceStatus.EXCUSED]: student.summary.excused,
            [AttendanceStatus.ABSENT]: student.summary.absent,
          };
          return countByStatus[normalizedStatus] > 0;
        })
      : students;
    const sortedStudents = visibleStudents.sort((left, right) => {
      const riskPriority = { HIGH: 0, MEDIUM: 1, LOW: 2 };
      if (riskPriority[left.riskLevel] !== riskPriority[right.riskLevel]) {
        return riskPriority[left.riskLevel] - riskPriority[right.riskLevel];
      }
      if (right.summary.absent !== left.summary.absent) {
        return right.summary.absent - left.summary.absent;
      }
      const leftExcusedOrSick = left.summary.sick + left.summary.excused;
      const rightExcusedOrSick = right.summary.sick + right.summary.excused;
      if (rightExcusedOrSick !== leftExcusedOrSick) {
        return rightExcusedOrSick - leftExcusedOrSick;
      }
      if (right.summary.total !== left.summary.total) {
        return right.summary.total - left.summary.total;
      }
      return left.studentName.localeCompare(right.studentName, 'id');
    });
    const summary = sortedStudents.reduce(
      (total, student) => {
        total.present += student.summary.present;
        total.sick += student.summary.sick;
        total.excused += student.summary.excused;
        total.absent += student.summary.absent;
        total.total += student.summary.total;
        total.highRisk += student.riskLevel === 'HIGH' ? 1 : 0;
        total.mediumRisk += student.riskLevel === 'MEDIUM' ? 1 : 0;
        return total;
      },
      {
        total: 0,
        present: 0,
        sick: 0,
        excused: 0,
        absent: 0,
        highRisk: 0,
        mediumRisk: 0,
      },
    );

    return {
      data: {
        from: this.formatDateOnly(startOfDay),
        to: this.formatDateOnly(new Date(endOfDay.getTime() - 1)),
        classId: classId ?? null,
        status: normalizedStatus ?? null,
        summary,
        students: sortedStudents,
      },
    };
  }

  private async getReportRows(reportType: ReportType, date: Date, month?: string, from?: string, to?: string) {
    let rows: ReportRow[];
    if (reportType === 'attendance-summary') rows = await this.getAttendanceSummaryRows(date, month, from, to);
    else if (reportType === 'teacher-teaching') rows = await this.getTeacherTeachingRows(date, month, from, to);
    else if (reportType === 'empty-classes') rows = await this.getEmptyClassRows(date, month, from, to);
    else if (reportType === 'supervision-notes') rows = await this.getSupervisionReportRows(date, month, from, to);
    else rows = await this.getStudentAttendanceRows(date, month, from, to);
    return month ? this.aggregateMonthlyRows(reportType, rows) : rows;
  }

  private aggregateMonthlyRows(reportType: ReportType, rows: ReportRow[]): ReportRow[] {
    const groups = new Map<string, ReportRow[]>();
    for (const row of rows) {
      const key = reportType === 'teacher-teaching' ? String(row.guru ?? '') :
        reportType === 'student-attendance' ? String(row.siswa ?? '') + '|' + String(row.kelas ?? '') :
        String(row.kelas ?? '');
      groups.set(key, [...(groups.get(key) ?? []), row]);
    }
    return [...groups.entries()].map(([key, entries]): ReportRow => {
      if (reportType === 'attendance-summary') {
        const total = (field: string) => entries.reduce((sum, row) => sum + Number(row[field] ?? 0), 0);
        const hadir = total('hadir'), sakit = total('sakit'), izin = total('izin'), alpha = total('alpha');
        const totalPresensi = hadir + sakit + izin + alpha;
        return { kelas: key, jumlah_sesi: entries.length, total_presensi: totalPresensi, hadir, sakit, izin, alpha,
          persentase_kehadiran: totalPresensi ? Number((hadir / totalPresensi * 100).toFixed(1)) : 0 };
      }
      if (reportType === 'teacher-teaching') {
        const submitted = entries.filter((row) => row.status_jurnal === 'SUBMITTED' || row.status_jurnal === 'LOCKED').length;
        return { guru: key, jumlah_sesi_mengajar: entries.length, jurnal_terisi: submitted,
          jurnal_belum_terisi: entries.length - submitted };
      }
      if (reportType === 'empty-classes') {
        return { kelas: key, jumlah_sesi_kosong: entries.length,
          tanggal_terdeteksi: [...new Set(entries.map((row) => String(row.tanggal ?? '')))].join(', ') };
      }
      const first = entries[0];
      const count = (status: string) => entries.filter((row) => String(row.status) === status).length;
      return { siswa: String(first.siswa ?? ''), nis: first.nis, nisn: first.nisn, kelas: first.kelas,
        hadir: count('PRESENT'), sakit: count('SICK'), izin: count('EXCUSED'), alpha: count('ABSENT'),
        total_pertemuan: entries.length };
    });
  }

  private async getSupervisionReportRows(date: Date, month?: string, from?: string, to?: string): Promise<ReportRow[]> {
    const { startOfDay, endOfDay } = this.getDateRange(date, month, from, to);
    const records = await this.prisma.supervisionRecord.findMany({
      where: { observationDate: { gte: startOfDay, lt: endOfDay } },
      include: { teacher: { select: { name: true } } },
      orderBy: [{ observationDate: 'asc' }, { teacher: { name: 'asc' } }],
    });
    return records.map((record) => ({
      tanggal: this.formatDateOnly(record.observationDate),
      guru: record.teacher.name,
      fokus: record.focus,
      temuan: record.findings,
      rekomendasi: record.recommendation,
      penanggung_jawab: record.followUpOwner,
      tenggat: record.dueDate ? this.formatDateOnly(record.dueDate) : null,
      status: record.status,
      catatan_tindak_lanjut: record.followUpNote,
    }));
  }

  private async getAttendanceSummaryRows(date: Date, month?: string, from?: string, to?: string) {
    const { startOfDay, endOfDay } = this.getDateRange(date, month, from, to);
    const agendas = await this.prisma.dailyAgenda.findMany({
      where: { date: { gte: startOfDay, lt: endOfDay } },
      include: {
        class: true,
        subject: true,
        teacher: true,
        attendance: { include: { items: true } },
      },
      orderBy: [{ class: { name: 'asc' } }, { date: 'asc' }, { effectivePeriodNumber: 'asc' }, { createdAt: 'asc' }],
    });

    return agendas.map((agenda) => {
      const summary = this.countAttendanceItems(agenda.attendance?.items ?? []);

      return {
        tanggal: this.formatDateOnly(agenda.date),
        kelas: agenda.class.name,
        mapel: agenda.subject.name,
        guru: agenda.teacher.name,
        effective_period_number: agenda.effectivePeriodNumber,
        effective_starts_at: agenda.effectiveStartsAt,
        effective_ends_at: agenda.effectiveEndsAt,
        status_agenda: agenda.status,
        status_presensi: agenda.attendance?.state ?? 'BELUM_DIBUAT',
        hadir: summary.present,
        sakit: summary.sick,
        izin: summary.excused,
        alpha: summary.absent,
      };
    });
  }

  private async getTeacherTeachingRows(date: Date, month?: string, from?: string, to?: string) {
    const { startOfDay, endOfDay } = this.getDateRange(date, month, from, to);
    const agendas = await this.prisma.dailyAgenda.findMany({
      where: { date: { gte: startOfDay, lt: endOfDay } },
      include: {
        class: true,
        subject: true,
        teacher: true,
        attendance: true,
        teachingJournal: true,
      },
      orderBy: [{ class: { name: 'asc' } }, { date: 'asc' }, { effectivePeriodNumber: 'asc' }, { createdAt: 'asc' }],
    });

    return agendas.map((agenda) => ({
      tanggal: this.formatDateOnly(agenda.date),
      guru: agenda.teacher.name,
      kelas: agenda.class.name,
      mapel: agenda.subject.name,
      effective_period_number: agenda.effectivePeriodNumber,
      effective_starts_at: agenda.effectiveStartsAt,
      effective_ends_at: agenda.effectiveEndsAt,
      status_agenda: agenda.status,
      status_jurnal: agenda.teachingJournal?.status ?? 'NOT_STARTED',
      submit_jurnal_pada: agenda.teachingJournal?.submittedAt?.toISOString() ?? null,
      status_presensi: agenda.attendance?.state ?? 'BELUM_DIBUAT',
    }));
  }

  private async getEmptyClassRows(date: Date, month?: string, from?: string, to?: string) {
    const { startOfDay, endOfDay } = this.getDateRange(date, month, from, to);
    const agendas = await this.prisma.dailyAgenda.findMany({
      where: {
        date: { gte: startOfDay, lt: endOfDay },
        status: AgendaStatus.EMPTY,
      },
      include: {
        class: true,
        subject: true,
        teacher: true,
      },
      orderBy: [{ class: { name: 'asc' } }, { createdAt: 'asc' }],
    });

    return agendas.map((agenda) => ({
      tanggal: this.formatDateOnly(agenda.date),
      kelas: agenda.class.name,
      mapel: agenda.subject.name,
      guru: agenda.teacher.name,
      status: agenda.status,
    }));
  }

  private async getStudentAttendanceRows(date: Date, month?: string, from?: string, to?: string) {
    const { startOfDay, endOfDay } = this.getDateRange(date, month, from, to);
    const items = await this.prisma.attendanceItem.findMany({
      where: {
        attendance: {
          agenda: { date: { gte: startOfDay, lt: endOfDay } },
        },
      },
      include: {
        student: true,
        attendance: {
          include: {
            agenda: {
              include: { class: true, subject: true, teacher: true },
            },
          },
        },
      },
      orderBy: [{ student: { name: 'asc' } }, { createdAt: 'asc' }],
    });

    return items.map((item) => ({
      tanggal: this.formatDateOnly(item.attendance.agenda.date),
      siswa: item.student.name,
      nis: item.student.nis,
      nisn: item.student.nisn,
      kelas: item.attendance.agenda.class.name,
      mapel: item.attendance.agenda.subject.name,
      guru: item.attendance.agenda.teacher.name,
      status: item.status,
      catatan: item.notes,
    }));
  }

  private countAttendanceItems(items: Array<{ status: AttendanceStatus }>) {
    return items.reduce(
      (summary, item) => {
        this.addAttendanceStatus(summary, item.status);

        return summary;
      },
      this.emptyAttendanceSummary(),
    );
  }

  private emptyAttendanceSummary(): AttendanceSummaryReport {
    return {
      total: 0,
      present: 0,
      sick: 0,
      excused: 0,
      absent: 0,
    };
  }

  private addAttendanceStatus(
    summary: AttendanceSummaryReport,
    status: AttendanceStatus,
  ) {
    summary.total += 1;

    if (status === AttendanceStatus.PRESENT) {
      summary.present += 1;
    }

    if (status === AttendanceStatus.SICK) {
      summary.sick += 1;
    }

    if (status === AttendanceStatus.EXCUSED) {
      summary.excused += 1;
    }

    if (status === AttendanceStatus.ABSENT) {
      summary.absent += 1;
    }
  }

  private getStudentRisk(summary: AttendanceSummaryReport) {
    if (summary.absent >= 3) {
      return {
        riskLevel: 'HIGH' as const,
        riskReason: `Alpha ${summary.absent} kali pada rentang ini`,
      };
    }

    if (summary.absent >= 1 || summary.sick + summary.excused >= 4) {
      return {
        riskLevel: 'MEDIUM' as const,
        riskReason:
          summary.absent >= 1
            ? `Alpha ${summary.absent} kali pada rentang ini`
            : `Sakit/izin ${summary.sick + summary.excused} kali pada rentang ini`,
      };
    }

    return {
      riskLevel: 'LOW' as const,
      riskReason: summary.total > 0 ? 'Kehadiran relatif aman' : 'Belum ada presensi pada rentang ini',
    };
  }

  private normalizeAttendanceStatus(status?: string) {
    if (!status) {
      return null;
    }

    const allowedStatuses: AttendanceStatus[] = [
      AttendanceStatus.PRESENT,
      AttendanceStatus.SICK,
      AttendanceStatus.EXCUSED,
      AttendanceStatus.ABSENT,
    ];

    if (!allowedStatuses.includes(status as AttendanceStatus)) {
      throw new BadRequestException('Status presensi tidak valid');
    }

    return status as AttendanceStatus;
  }

  private getTodayRange() {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(startOfDay);
    endOfDay.setDate(endOfDay.getDate() + 1);

    return { startOfDay, endOfDay };
  }

  private getSchoolTodayRange() {
    const timezoneOffsetMinutes = this.getSchoolTimezoneOffsetMinutes();
    const localNow = new Date(Date.now() + timezoneOffsetMinutes * 60_000);
    const dateOnly = new Date(Date.UTC(
      localNow.getUTCFullYear(),
      localNow.getUTCMonth(),
      localNow.getUTCDate(),
    ));
    const nextDateOnly = new Date(dateOnly);
    nextDateOnly.setUTCDate(nextDateOnly.getUTCDate() + 1);

    const startOfDay = new Date(dateOnly.getTime() - timezoneOffsetMinutes * 60_000);
    const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000);

    return { dateOnly, nextDateOnly, startOfDay, endOfDay };
  }

  private getSchoolTimezoneOffsetMinutes() {
    return getSchoolTimezoneOffsetMinutes(process.env.SCHOOL_TIMEZONE_OFFSET_MINUTES);
  }

  private getDateRange(date: Date, month?: string, from?: string, to?: string) {
    if (from || to) {
      if (!from || !to || !/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to) || from > to) {
        throw new BadRequestException('Rentang tanggal tidak valid');
      }
      const startOfDay = new Date(from + 'T00:00:00.000Z');
      const endOfDay = new Date(to + 'T00:00:00.000Z');
      endOfDay.setUTCDate(endOfDay.getUTCDate() + 1);
      return { startOfDay, endOfDay };
    }
    if (month) {
      if (!/^\d{4}-\d{2}$/.test(month)) throw new BadRequestException('Periode bulan tidak valid');
      const [year, monthNumber] = month.split('-').map(Number);
      if (monthNumber < 1 || monthNumber > 12) throw new BadRequestException('Periode bulan tidak valid');
      const startOfDay = new Date(Date.UTC(year, monthNumber - 1, 1));
      const endOfDay = new Date(Date.UTC(year, monthNumber, 1));
      return { startOfDay, endOfDay };
    }
    const local = new Date(date);
    const year = local.getFullYear(), monthIndex = local.getMonth(), day = local.getDate();
    const startOfDay = new Date(Date.UTC(year, monthIndex, day));
    return { startOfDay, endOfDay: new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000) };
  }

  private toDateOnly(value: string) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      throw new BadRequestException('Tanggal report tidak valid');
    }

    date.setHours(0, 0, 0, 0);
    return date;
  }

  private getReportRange(from: string | undefined, to: string | undefined, days: number) {
    const endDate = to ? this.toDateOnly(to) : new Date();
    endDate.setHours(0, 0, 0, 0);

    const startDate = from ? this.toDateOnly(from) : new Date(endDate);

    if (!from) {
      startDate.setDate(startDate.getDate() - days + 1);
    }

    startDate.setHours(0, 0, 0, 0);

    const endOfDay = new Date(endDate);
    endOfDay.setDate(endOfDay.getDate() + 1);

    if (startDate > endOfDay) {
      throw new BadRequestException('Rentang tanggal tidak valid');
    }

    return { startOfDay: startDate, endOfDay };
  }

  private isLateSubmit(
    agendaDate: Date,
    scheduleEndsAt: string | null | undefined,
    submittedAt: Date | null,
  ) {
    const deadline = this.getAgendaDeadline(agendaDate, scheduleEndsAt);
    return Boolean(deadline && submittedAt && submittedAt.getTime() > deadline.getTime());
  }

  private combineDateAndTime(date: Date, time: string) {
    const [hour, minute] = time.split(':').map((part) => Number(part));

    if (
      Number.isNaN(hour) ||
      Number.isNaN(minute) ||
      hour < 0 ||
      hour > 23 ||
      minute < 0 ||
      minute > 59
    ) {
      return null;
    }

    const combinedDate = new Date(date);
    combinedDate.setHours(hour, minute, 0, 0);

    return combinedDate;
  }

  private normalizeReportType(reportType: string): ReportType {
    const allowedReportTypes: ReportType[] = [
      'attendance-summary',
      'teacher-teaching',
      'empty-classes',
      'student-attendance',
      'supervision-notes',
    ];

    if (!allowedReportTypes.includes(reportType as ReportType)) {
      throw new BadRequestException('Tipe report tidak valid');
    }

    return reportType as ReportType;
  }

  private getReportName(reportType: ReportType) {
    const names: Record<ReportType, string> = {
      'attendance-summary': 'Rekap Kehadiran',
      'teacher-teaching': 'Rekap Guru Mengajar',
      'empty-classes': 'Kelas Kosong',
      'student-attendance': 'Presensi Siswa',
      'supervision-notes': 'Catatan Supervisi',
    };

    return names[reportType];
  }

  private formatDateOnly(date: Date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  private formatUtcDateOnly(date: Date) {
    const year = date.getUTCFullYear();
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    const day = String(date.getUTCDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }
}
