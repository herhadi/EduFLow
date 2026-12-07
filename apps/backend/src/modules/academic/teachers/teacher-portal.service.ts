import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../prisma/prisma.service';
import { getDayOfWeek, getScheduleSnapshotAtDate } from '../schedules/schedule-utils';

@Injectable()
export class TeacherPortalService {
  private readonly defaultTimezoneOffsetMinutes = 7 * 60;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  async getMyHomeroom(userId: string) {
    const teacher = await this.getTeacherAccount(userId);
    const todayDate = this.getTodayDateOnly();
    const monthStart = new Date(Date.UTC(todayDate.getUTCFullYear(), todayDate.getUTCMonth(), 1));
    const nextMonthStart = new Date(Date.UTC(todayDate.getUTCFullYear(), todayDate.getUTCMonth() + 1, 1));

    const schoolClass = await this.prisma.class.findFirst({
      where: {
        homeroomTeacherId: teacher.id,
        deletedAt: null,
        schoolYear: {
          deletedAt: null,
          startsAt: { lte: todayDate },
          endsAt: { gte: todayDate },
        },
      },
      include: { schoolYear: true },
      orderBy: { name: 'asc' },
    });

    if (!schoolClass) {
      return {
        data: {
          class: null,
          students: [],
          summary: this.emptyAttendanceSummary(),
          monthSummary: this.emptyAttendanceSummary(),
          riskStudents: [],
        },
      };
    }

    const [students, todayItems, monthItems] = await Promise.all([
      this.prisma.student.findMany({
        where: {
          deletedAt: null,
          enrollments: {
            some: {
              classId: schoolClass.id,
              schoolYearId: schoolClass.schoolYearId,
              isActive: true,
              deletedAt: null,
            },
          },
        },
        include: {
          enrollments: {
            where: {
              classId: schoolClass.id,
              schoolYearId: schoolClass.schoolYearId,
              isActive: true,
              deletedAt: null,
            },
            include: { class: true, schoolYear: true },
          },
          guardians: {
            where: { deletedAt: null },
            include: { guardian: true },
          },
        },
        orderBy: { name: 'asc' },
      }),
      this.prisma.attendanceItem.findMany({
        where: {
          attendance: {
            classId: schoolClass.id,
            agenda: { date: todayDate },
          },
        },
        include: { student: true },
      }),
      this.prisma.attendanceItem.findMany({
        where: {
          attendance: {
            classId: schoolClass.id,
            agenda: {
              date: {
                gte: monthStart,
                lt: nextMonthStart,
              },
            },
          },
        },
        include: { student: true },
      }),
    ]);

    const monthByStudent = new Map<string, ReturnType<typeof this.emptyAttendanceSummary>>();
    for (const item of monthItems) {
      const current = monthByStudent.get(item.studentId) ?? this.emptyAttendanceSummary();
      this.addAttendanceStatus(current, item.status);
      monthByStudent.set(item.studentId, current);
    }

    const todayByStudent = new Map(todayItems.map((item) => [item.studentId, item.status]));
    const enrichedStudents = students.map((student) => {
      const monthSummary = monthByStudent.get(student.id) ?? this.emptyAttendanceSummary();
      return {
        ...student,
        todayStatus: todayByStudent.get(student.id) ?? null,
        monthSummary,
      };
    });

    const riskStudents = enrichedStudents
      .filter((student) => student.monthSummary.absent + student.monthSummary.sick + student.monthSummary.excused > 0)
      .sort((first, second) =>
        (second.monthSummary.absent * 3 + second.monthSummary.sick + second.monthSummary.excused) -
        (first.monthSummary.absent * 3 + first.monthSummary.sick + first.monthSummary.excused),
      )
      .slice(0, 8);

    return {
      data: {
        class: schoolClass,
        students: enrichedStudents,
        summary: this.countAttendanceItems(todayItems),
        monthSummary: this.countAttendanceItems(monthItems),
        riskStudents,
      },
    };
  }

  async getMySchedules(userId: string) {
    const teacher = await this.getTeacherAccount(userId);
    const today = this.getTodayDateOnly();
    const schedules = await this.prisma.schedule.findMany({
      where: {
        deletedAt: null,
        OR: [
          { teacherId: teacher.id },
          { revisions: { some: { teacherId: teacher.id } } },
        ],
      },
      include: {
        schoolYear: true,
        semester: true,
        class: true,
        subject: true,
        teacher: true,
        timeSlot: true,
        revisions: {
          include: { semester: true, class: true, subject: true, teacher: true, timeSlot: true },
          orderBy: { effectiveFrom: 'asc' },
        },
      },
      orderBy: [{ dayOfWeek: 'asc' }, { startsAt: 'asc' }],
    });

    return {
      data: schedules
        .map((schedule) => getScheduleSnapshotAtDate(schedule, today))
        .filter((schedule) => schedule.teacherId === teacher.id)
        .sort((first, second) =>
          first.dayOfWeek - second.dayOfWeek ||
          first.startsAt.localeCompare(second.startsAt),
        ),
    };
  }

  async getMySubjects(userId: string) {
    const teacher = await this.getTeacherAccount(userId);

    return {
      data: await this.prisma.subject.findMany({
        where: {
          deletedAt: null,
          isActive: true,
          teachers: { some: { teacherId: teacher.id } },
        },
        orderBy: { name: 'asc' },
      }),
    };
  }

  async getMyAgendas(userId: string, date?: string, from?: string, to?: string) {
    const teacher = await this.getTeacherAccount(userId);
    const agendaDate = date ? this.toDateOnly(date) : undefined;
    const dateRange = !date && (from || to)
      ? { ...(from ? { gte: this.toDateOnly(from) } : {}), ...(to ? { lte: this.toDateOnly(to) } : {}) }
      : undefined;
    const agendas = await this.prisma.dailyAgenda.findMany({
      where: { date: agendaDate ?? dateRange, OR: [{ teacherId: teacher.id }, { substituteTeacherId: teacher.id }] },
      include: { class: true, subject: true, teacher: true, substituteTeacher: true, schedule: true,
        attendance: { include: { items: true } } },
      orderBy: [{ date: 'asc' }, { schedule: { startsAt: 'asc' } }],
    });
    // Include recurring schedule rows in monthly review even before DailyAgenda generation.
    // Planned rows are read-only and cannot be used to open attendance.
    if (!date && dateRange?.gte && dateRange?.lte) {
      const startsAt = dateRange.gte;
      const endsAt = dateRange.lte;
      const [semesters, schedules, calendarEvents] = await Promise.all([
        this.prisma.semester.findMany({
          where: { startsAt: { lte: endsAt }, endsAt: { gte: startsAt }, deletedAt: null, schoolYear: { deletedAt: null } },
          include: { schoolYear: true }, orderBy: { startsAt: 'asc' },
        }),
        this.prisma.schedule.findMany({
          where: { deletedAt: null, isActive: true, schoolYear: { deletedAt: null, startsAt: { lte: endsAt }, endsAt: { gte: startsAt } } },
          include: { class: true, subject: true, teacher: true, timeSlot: true,
            revisions: { include: { class: true, subject: true, teacher: true, timeSlot: true }, orderBy: { effectiveFrom: 'asc' } } },
        }),
        this.prisma.academicCalendarEvent.findMany({
          where: { deletedAt: null, blocksAgenda: true, startsAt: { lte: endsAt }, endsAt: { gte: startsAt } },
          select: { schoolYearId: true, startsAt: true, endsAt: true },
        }),
      ]);
      const existingKeys = new Set(agendas.map((agenda) => `${agenda.scheduleId ?? ''}:${agenda.date.toISOString().slice(0, 10)}`));
      const planned: any[] = [];
      for (let current = new Date(startsAt); current <= endsAt; current.setUTCDate(current.getUTCDate() + 1)) {
        const day = new Date(current);
        const semester = semesters.find((item) => item.startsAt <= day && item.endsAt >= day);
        if (!semester) continue;
        const blocked = calendarEvents.some((event) => event.schoolYearId === semester.schoolYearId && event.startsAt <= day && event.endsAt >= day);
        // Pengecualian hanya untuk akun guru Developer saat pengujian agenda bulanan.
        const isDeveloperTestAccount = teacher.name.trim().toLowerCase() === "developer";
        if (blocked && !isDeveloperTestAccount) continue;
        for (const rawSchedule of schedules) {
          if (rawSchedule.schoolYearId !== semester.schoolYearId) continue;
          const schedule = getScheduleSnapshotAtDate(rawSchedule, day);
          if (schedule.semesterId !== semester.id || schedule.dayOfWeek !== getDayOfWeek(day) || schedule.teacherId !== teacher.id) continue;
          const key = `${schedule.id}:${day.toISOString().slice(0, 10)}`;
          if (existingKeys.has(key)) continue;
          planned.push({
            id: `planned-${schedule.id}-${day.toISOString().slice(0, 10)}`, scheduleId: schedule.id,
            schoolYearId: schedule.schoolYearId, semesterId: schedule.semesterId, classId: schedule.classId,
            subjectId: schedule.subjectId, teacherId: schedule.teacherId, substituteTeacherId: null,
            date: day, effectivePeriodNumber: schedule.timeSlot?.periodNumber ?? null,
            effectiveStartsAt: schedule.startsAt, effectiveEndsAt: schedule.endsAt, status: 'SCHEDULED',
            class: schedule.class, subject: schedule.subject, teacher: schedule.teacher,
            substituteTeacher: null, schedule, attendance: null, canManageAttendance: false, isPlannedOnly: true,
          });
        }
      }
      agendas.push(...planned);
      agendas.sort((first, second) => first.date.getTime() - second.date.getTime() ||
        (first.effectiveStartsAt ?? first.schedule?.startsAt ?? '').localeCompare(second.effectiveStartsAt ?? second.schedule?.startsAt ?? ''));
    }
    return { data: agendas.map((agenda) => ({
      ...agenda,
      canManageAttendance: (agenda as typeof agenda & { isPlannedOnly?: boolean }).isPlannedOnly ? false : agenda.substituteTeacherId
        ? agenda.substituteTeacherId === teacher.id : agenda.teacherId === teacher.id,
    })) };
  }

  async getMyDashboard(userId: string) {
    const teacher = await this.getTeacherAccount(userId);
    const today = this.getTodayDateOnly();
    const dayOfWeek = this.getLocalDayOfWeek();
    const submittedStates = ['SUBMITTED', 'APPROVED', 'CORRECTED', 'LOCKED'];

    const [
      agendas,
      schedules,
      revisionPlans,
      waitingPlans,
      approvedPlans,
      draftAssessments,
    ] = await Promise.all([
      this.prisma.dailyAgenda.findMany({
        where: {
          date: today,
          OR: [
            { teacherId: teacher.id },
            { substituteTeacherId: teacher.id },
          ],
        },
        select: {
          id: true,
          substituteTeacherId: true,
          teacherId: true,
          class: { select: { id: true, name: true } },
          subject: { select: { id: true, name: true } },
          schedule: { select: { startsAt: true, endsAt: true } },
          attendance: { select: { state: true } },
        },
        orderBy: [{ schedule: { startsAt: 'asc' } }],
      }),
      this.prisma.schedule.findMany({
        where: {
          dayOfWeek,
          deletedAt: null,
          OR: [
            { teacherId: teacher.id },
            { revisions: { some: { teacherId: teacher.id } } },
          ],
        },
        include: {
          class: true,
          subject: true,
          teacher: true,
          timeSlot: true,
          revisions: {
            include: { class: true, subject: true, teacher: true, timeSlot: true },
            orderBy: { effectiveFrom: 'asc' },
          },
        },
      }),
      this.prisma.teachingPlan.count({
        where: { teacherId: teacher.id, deletedAt: null, status: 'REVISION_REQUESTED' },
      }),
      this.prisma.teachingPlan.count({
        where: { teacherId: teacher.id, deletedAt: null, status: 'SUBMITTED' },
      }),
      this.prisma.teachingPlan.count({
        where: { teacherId: teacher.id, deletedAt: null, status: 'APPROVED' },
      }),
      this.prisma.assessment.count({
        where: { teacherId: teacher.id, deletedAt: null, status: { in: ['DRAFT', 'REVISION_REQUESTED'] } },
      }),
    ]);

    const todaySubmitted = agendas.filter((agenda) =>
      agenda.attendance && submittedStates.includes(agenda.attendance.state),
    );
    const todayPending = agendas.filter((agenda) =>
      !agenda.attendance || !submittedStates.includes(agenda.attendance.state),
    );
    const nextAgenda = [...todayPending, ...agendas]
      .sort((first, second) => (first.schedule?.startsAt ?? '').localeCompare(second.schedule?.startsAt ?? ''))[0];
    const weeklyToday = schedules
      .map((schedule) => getScheduleSnapshotAtDate(schedule, today))
      .filter((schedule) => schedule.teacherId === teacher.id);

    return {
      data: {
        agenda: {
          total: agendas.length,
          submitted: todaySubmitted.length,
          pending: todayPending.length,
          next: nextAgenda ? {
            id: nextAgenda.id,
            className: nextAgenda.class.name,
            subjectName: nextAgenda.subject.name,
            startsAt: nextAgenda.schedule?.startsAt ?? null,
            endsAt: nextAgenda.schedule?.endsAt ?? null,
            state: nextAgenda.attendance?.state ?? null,
          } : null,
        },
        schedule: {
          today: weeklyToday.length,
        },
        teachingPlan: {
          revision: revisionPlans,
          waiting: waitingPlans,
          approved: approvedPlans,
        },
        assessment: {
          draft: draftAssessments,
        },
      },
    };
  }

  private async getTeacherAccount(userId: string) {
    const teacher = await this.prisma.teacher.findFirst({
      where: { userId, deletedAt: null, isActive: true },
      select: { id: true, name: true },
    });

    if (!teacher) {
      throw new NotFoundException('Akun ini belum terhubung dengan data guru aktif');
    }

    return teacher;
  }

  private emptyAttendanceSummary() {
    return {
      total: 0,
      present: 0,
      sick: 0,
      excused: 0,
      absent: 0,
    };
  }

  private countAttendanceItems(items: Array<{ status: string }>) {
    const summary = this.emptyAttendanceSummary();
    for (const item of items) {
      this.addAttendanceStatus(summary, item.status);
    }
    return summary;
  }

  private addAttendanceStatus(summary: ReturnType<typeof this.emptyAttendanceSummary>, status: string) {
    summary.total += 1;
    if (status === 'PRESENT') summary.present += 1;
    if (status === 'SICK') summary.sick += 1;
    if (status === 'EXCUSED') summary.excused += 1;
    if (status === 'ABSENT') summary.absent += 1;
  }

  private toDateOnly(value: string) {
    const date = new Date(value);
    date.setUTCHours(0, 0, 0, 0);
    return date;
  }

  private getTodayDateOnly() {
    const timezoneOffsetMinutes = this.getSchoolTimezoneOffsetMinutes();
    const localNow = new Date(Date.now() + timezoneOffsetMinutes * 60_000);
    return new Date(Date.UTC(
      localNow.getUTCFullYear(),
      localNow.getUTCMonth(),
      localNow.getUTCDate(),
    ));
  }

  private getSchoolTimezoneOffsetMinutes() {
    return Number(
      this.configService.get<string>('SCHOOL_TIMEZONE_OFFSET_MINUTES') ?? this.defaultTimezoneOffsetMinutes,
    );
  }

  private getLocalDayOfWeek() {
    const timezoneOffsetMinutes = this.getSchoolTimezoneOffsetMinutes();
    const localNow = new Date(Date.now() + timezoneOffsetMinutes * 60_000);
    const day = localNow.getUTCDay();
    return day === 0 ? 7 : day;
  }

}
