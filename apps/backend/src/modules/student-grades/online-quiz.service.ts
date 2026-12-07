import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { AssessmentMode, AssessmentStatus, QuizAttemptStatus, QuizQuestionType } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { SaveOnlineQuizDto, SaveQuizAnswersDto, SaveQuizOverridesDto } from './dto/online-quiz.dto';

@Injectable()
export class OnlineQuizService {
  constructor(private readonly prisma: PrismaService) {}

  async getTeacherQuiz(userId: string, assessmentId: string) {
    const assessment = await this.getTeacherAssessment(userId, assessmentId);
    const quiz = await this.prisma.onlineQuiz.findUnique({ where: { assessmentId }, include: { questions: { include: { options: { orderBy: { position: 'asc' } } }, orderBy: { position: 'asc' } }, studentOverrides: true } });
    return { data: { assessment, quiz } };
  }

  async saveTeacherQuiz(userId: string, assessmentId: string, dto: SaveOnlineQuizDto) {
    const assessment = await this.getTeacherAssessment(userId, assessmentId);
    if (assessment.status !== AssessmentStatus.DRAFT && assessment.status !== AssessmentStatus.REVISION_REQUESTED) throw new BadRequestException();
    const existing = await this.prisma.onlineQuiz.findUnique({ where: { assessmentId }, include: { attempts: { select: { id: true } } } });
    if (existing?.isPublished || existing?.attempts.length) throw new BadRequestException('Published quizzes or quizzes with attempts cannot be edited.');
    this.validateQuestions(dto.questions);
    if (dto.opensAt && dto.closesAt && new Date(dto.opensAt) >= new Date(dto.closesAt)) throw new BadRequestException('Close time must be after open time.');
    const data = { instructions: dto.instructions?.trim() || null, durationMinutes: dto.durationMinutes ?? null, opensAt: dto.opensAt ? new Date(dto.opensAt) : null, closesAt: dto.closesAt ? new Date(dto.closesAt) : null, defaultAttempts: dto.defaultAttempts, gradingPolicy: dto.gradingPolicy, shuffleQuestions: dto.shuffleQuestions ?? false, shuffleOptions: dto.shuffleOptions ?? false };
    const saved = await this.prisma.$transaction(async tx => {
      const quiz = existing ? await tx.onlineQuiz.update({ where: { assessmentId }, data }) : await tx.onlineQuiz.create({ data: { ...data, assessmentId } });
      if (existing) await tx.quizQuestion.deleteMany({ where: { quizId: quiz.id } });
      for (const [index, q] of dto.questions.entries()) {
        await tx.quizQuestion.create({ data: { quizId: quiz.id, type: q.type, prompt: q.prompt.trim(), points: q.points, position: q.position ?? index, isShuffleable: q.isShuffleable ?? true, explanation: q.explanation?.trim() || null, options: q.type === QuizQuestionType.SHORT_ANSWER ? undefined : { create: (q.options ?? []).map((o, i) => ({ label: o.label.trim(), isCorrect: o.isCorrect ?? false, position: i })) } } });
      }
      await tx.assessment.update({ where: { id: assessmentId }, data: { mode: AssessmentMode.ONLINE } });
      return tx.onlineQuiz.findUniqueOrThrow({ where: { id: quiz.id }, include: { questions: { include: { options: { orderBy: { position: 'asc' } } }, orderBy: { position: 'asc' } } } });
    });
    return { data: saved, message: 'Quiz settings saved.' };
  }

  async publishTeacherQuiz(userId: string, assessmentId: string) {
    await this.getTeacherAssessment(userId, assessmentId);
    const quiz = await this.prisma.onlineQuiz.findUnique({ where: { assessmentId }, include: { questions: { include: { options: true } } } });
    if (!quiz?.questions.length) throw new BadRequestException('Add at least one question before publishing.');
    this.validateQuestions(quiz.questions.map(q => ({ type: q.type, prompt: q.prompt, points: Number(q.points), options: q.options })));
    return { data: await this.prisma.onlineQuiz.update({ where: { id: quiz.id }, data: { isPublished: true } }), message: 'Quiz published.' };
  }

  async saveOverrides(userId: string, assessmentId: string, dto: SaveQuizOverridesDto) {
    await this.getTeacherAssessment(userId, assessmentId);
    const [quiz, assessment] = await Promise.all([this.prisma.onlineQuiz.findUnique({ where: { assessmentId } }), this.prisma.assessment.findUniqueOrThrow({ where: { id: assessmentId } })]);
    if (!quiz) throw new NotFoundException('Quiz not found.');
    const ids = dto.overrides.map(x => x.studentId);
    const active = await this.prisma.studentEnrollment.findMany({ where: { studentId: { in: ids }, classId: assessment.classId, schoolYearId: assessment.schoolYearId, isActive: true, deletedAt: null }, select: { studentId: true } });
    if (new Set(active.map(x => x.studentId)).size !== new Set(ids).size) throw new BadRequestException('All students must be active members of the assessment class.');
    await this.prisma.$transaction(async tx => {
      await tx.quizStudentOverride.deleteMany({ where: { quizId: quiz.id } });
      for (const item of dto.overrides) {
        if (item.opensAt && item.closesAt && new Date(item.opensAt) >= new Date(item.closesAt)) throw new BadRequestException('Override time window is invalid.');
        await tx.quizStudentOverride.upsert({ where: { quizId_studentId: { quizId: quiz.id, studentId: item.studentId } }, create: { quizId: quiz.id, studentId: item.studentId, attemptsAllowed: item.attemptsAllowed, opensAt: item.opensAt ? new Date(item.opensAt) : null, closesAt: item.closesAt ? new Date(item.closesAt) : null, reason: item.reason?.trim() || null }, update: { attemptsAllowed: item.attemptsAllowed, opensAt: item.opensAt ? new Date(item.opensAt) : null, closesAt: item.closesAt ? new Date(item.closesAt) : null, reason: item.reason?.trim() || null } });
      }
    });
    return { message: 'Student overrides saved.' };
  }

  async getTeacherResults(userId: string, assessmentId: string) {
    await this.getTeacherAssessment(userId, assessmentId);
    const quiz = await this.prisma.onlineQuiz.findUnique({ where: { assessmentId }, include: {
      questions: true,
      attempts: { include: { student: true, answers: { include: { question: true, option: true } } }, orderBy: [{ student: { name: 'asc' } }, { attemptNo: 'asc' }] },
    } });
    if (!quiz) throw new NotFoundException('Quiz not found.');
    const attempts = quiz.attempts.map(attempt => {
      const answeredQuestionIds = new Set(attempt.answers.map(answer => answer.questionId));
      const missingAnswers = quiz.questions
        .filter(question => question.type === QuizQuestionType.SHORT_ANSWER && !answeredQuestionIds.has(question.id))
        .map(question => ({
          id: `missing:${attempt.id}:${question.id}`,
          attemptId: attempt.id,
          questionId: question.id,
          optionId: null,
          answerText: null,
          isCorrect: null,
          awarded: null,
          question,
          option: null,
        }));
      return { ...attempt, answers: [...attempt.answers, ...missingAnswers] };
    });
    return { data: attempts };
  }


  async getStudentReportCards(userId: string) {
    const student = await this.getStudent(userId);
    const enrollments = await this.prisma.studentEnrollment.findMany({
      where: { studentId: student.id, deletedAt: null },
      include: {
        class: { include: { homeroomTeacher: { select: { name: true } } } },
        schoolYear: { include: { semesters: { where: { deletedAt: null }, orderBy: { type: 'asc' } } } },
        promotionRecommendation: true,
      },
      orderBy: { schoolYear: { startsAt: 'desc' } },
    });

    const reports = await Promise.all(enrollments.map(async (enrollment) => {
      const semesters = await Promise.all(enrollment.schoolYear.semesters.map(async (semester) => {
        const assessments = await this.prisma.assessment.findMany({
          where: {
            classId: enrollment.classId,
            schoolYearId: enrollment.schoolYearId,
            semesterId: semester.id,
            status: { in: ['SUBMITTED', 'LOCKED'] },
            deletedAt: null,
          },
          include: {
            subject: { select: { id: true, name: true, code: true } },
            scores: { where: { enrollmentId: enrollment.id }, select: { score: true, notes: true } },
          },
          orderBy: [{ subject: { name: 'asc' } }, { assessmentDate: 'asc' }],
        });

        const subjectMap = new Map<string, { subject: { id: string; name: string; code: string | null }; components: Array<{ title: string; type: string; score: number | null; maxScore: number; weight: number; notes: string | null }>; weightedTotal: number; totalWeight: number }>();
        for (const assessment of assessments) {
          const score = assessment.scores[0];
          if (!subjectMap.has(assessment.subjectId)) {
            subjectMap.set(assessment.subjectId, { subject: assessment.subject, components: [], weightedTotal: 0, totalWeight: 0 });
          }
          const item = subjectMap.get(assessment.subjectId)!;
          const numericScore = score?.score === null || score?.score === undefined ? null : Number(score.score);
          const maxScore = Number(assessment.maxScore);
          const weight = Number(assessment.weight);
          item.components.push({ title: assessment.title, type: assessment.type, score: numericScore, maxScore, weight, notes: score?.notes ?? null });
          if (numericScore !== null && maxScore > 0 && weight > 0) {
            item.weightedTotal += (numericScore / maxScore) * 100 * weight;
            item.totalWeight += weight;
          }
        }

        const attendanceItems = await this.prisma.attendanceItem.findMany({
          where: {
            enrollmentId: enrollment.id,
            attendance: {
              submittedAt: { not: null },
              agenda: { semesterId: semester.id },
            },
          },
          select: { status: true },
        });
        const attendance = {
          present: attendanceItems.filter((item) => item.status === 'PRESENT').length,
          sick: attendanceItems.filter((item) => item.status === 'SICK').length,
          excused: attendanceItems.filter((item) => item.status === 'EXCUSED').length,
          absent: attendanceItems.filter((item) => item.status === 'ABSENT').length,
          total: attendanceItems.length,
        };

        const journals = await this.prisma.teachingJournal.findMany({
          where: {
            status: { in: ['SUBMITTED', 'LOCKED'] },
            agenda: { classId: enrollment.classId, semesterId: semester.id },
          },
          select: { learningObjectives: true, learningOutcome: true, material: true, agenda: { select: { subject: { select: { name: true } }, date: true } } },
          orderBy: { agenda: { date: 'asc' } },
        });
        const learningRecords = journals
          .filter((journal) => journal.learningObjectives || journal.learningOutcome)
          .map((journal) => ({
            subject: journal.agenda.subject.name,
            date: journal.agenda.date,
            objectives: journal.learningObjectives,
            outcome: journal.learningOutcome,
            material: journal.material,
          }));

        const subjects = [...subjectMap.values()].map((item) => ({
          subject: item.subject,
          finalScore: item.totalWeight > 0 ? Math.round((item.weightedTotal / item.totalWeight) * 100) / 100 : null,
          componentCount: item.components.length,
          components: item.components,
        }));
        const gradedSubjects = subjects.filter((item) => item.finalScore !== null);
        const average = gradedSubjects.length
          ? Math.round((gradedSubjects.reduce((sum, item) => sum + (item.finalScore ?? 0), 0) / gradedSubjects.length) * 100) / 100
          : null;

        const extracurriculars = await this.prisma.extracurricularEnrollment.findMany({
          where: { studentId: student.id, extracurricular: { schoolYearId: enrollment.schoolYearId } },
          include: {
            extracurricular: { select: { name: true, category: true } },
            attendanceItems: { where: { session: { extracurricular: { schoolYearId: enrollment.schoolYearId } } }, select: { status: true } },
          },
        });

        return {
          semester: { id: semester.id, type: semester.type, startsAt: semester.startsAt, endsAt: semester.endsAt },
          subjects,
          average,
          attendance,
          learningRecords,
          extracurriculars: extracurriculars.map((item) => ({
            name: item.extracurricular.name,
            category: item.extracurricular.category,
            present: item.attendanceItems.filter((attendance) => attendance.status === 'PRESENT').length,
            sick: item.attendanceItems.filter((attendance) => attendance.status === 'SICK').length,
            excused: item.attendanceItems.filter((attendance) => attendance.status === 'EXCUSED').length,
            absent: item.attendanceItems.filter((attendance) => attendance.status === 'ABSENT').length,
          })),
        };
      }));

      return {
        enrollmentId: enrollment.id,
        className: enrollment.class.name,
        homeroomTeacher: enrollment.class.homeroomTeacher?.name ?? null,
        schoolYear: enrollment.schoolYear.name,
        schoolYearStartsAt: enrollment.schoolYear.startsAt,
        schoolYearEndsAt: enrollment.schoolYear.endsAt,
        enrollmentActive: enrollment.isActive,
        academicStatus: student.academicStatus,
        decision: enrollment.promotionRecommendation?.decision ?? null,
        semesters,
      };
    }));

    return {
      data: {
        student: { id: student.id, name: student.name, nis: student.nis, nisn: student.nisn, academicStatus: student.academicStatus },
        reports,
      },
    };
  }

  async getStudentQuizzes(userId: string) {
    const student = await this.getStudent(userId);
    const enrollments = await this.prisma.studentEnrollment.findMany({ where: { studentId: student.id, isActive: true, deletedAt: null }, select: { classId: true, schoolYearId: true } });
    if (!enrollments.length) return { data: [] };
    const quizzes = await this.prisma.onlineQuiz.findMany({ where: { isPublished: true, assessment: { deletedAt: null, OR: enrollments.map(e => ({ classId: e.classId, schoolYearId: e.schoolYearId })) } }, include: { assessment: { include: { class: true, subject: true, teacher: true, schoolYear: true, semester: true } }, _count: { select: { questions: true } }, attempts: { where: { studentId: student.id }, orderBy: { attemptNo: 'desc' }, take: 1 } }, orderBy: { createdAt: 'desc' } });
    const data = await Promise.all(quizzes.map(async q => {
      const override = await this.prisma.quizStudentOverride.findUnique({ where: { quizId_studentId: { quizId: q.id, studentId: student.id } } });
      const opensAt = override?.opensAt ?? q.opensAt; const closesAt = override?.closesAt ?? q.closesAt; const now = new Date();
      return { id: q.id, assessmentId: q.assessmentId, title: q.assessment.title, instructions: q.instructions, durationMinutes: q.durationMinutes, opensAt, closesAt, questionCount: q._count.questions, attemptsAllowed: override?.attemptsAllowed ?? q.defaultAttempts, gradingPolicy: q.gradingPolicy, assessment: q.assessment, latestAttempt: q.attempts[0] ?? null, available: (!opensAt || now >= opensAt) && (!closesAt || now <= closesAt) };
    }));
    return { data };
  }

  async startAttempt(userId: string, quizId: string) {
    const student = await this.getStudent(userId);
    const quiz = await this.prisma.onlineQuiz.findUnique({ where: { id: quizId }, include: { assessment: true, questions: true } });
    if (!quiz?.isPublished || quiz.assessment.deletedAt || !quiz.questions.length) throw new NotFoundException('Quiz is unavailable.');
    const enrollment = await this.prisma.studentEnrollment.findFirst({ where: { studentId: student.id, classId: quiz.assessment.classId, schoolYearId: quiz.assessment.schoolYearId, isActive: true, deletedAt: null } });
    if (!enrollment) throw new ForbiddenException('This quiz is not assigned to your class.');
    const override = await this.prisma.quizStudentOverride.findUnique({ where: { quizId_studentId: { quizId, studentId: student.id } } });
    const now = new Date(); const opensAt = override?.opensAt ?? quiz.opensAt; const closesAt = override?.closesAt ?? quiz.closesAt;
    if (opensAt && now < opensAt) throw new BadRequestException('Quiz has not opened.');
    if (closesAt && now > closesAt) throw new BadRequestException('Quiz has closed.');
    return this.prisma.$transaction(async tx => {
      const active = await tx.quizAttempt.findFirst({ where: { quizId, studentId: student.id, status: QuizAttemptStatus.IN_PROGRESS } });
      if (active && (!active.expiresAt || active.expiresAt > now)) return { data: active, message: 'Resuming active attempt.' };
      if (active?.expiresAt && active.expiresAt <= now) {
        await tx.quizAttempt.update({ where: { id: active.id }, data: { status: QuizAttemptStatus.EXPIRED } });
      }
      const count = await tx.quizAttempt.count({ where: { quizId, studentId: student.id } });
      if (count >= (override?.attemptsAllowed ?? quiz.defaultAttempts)) throw new BadRequestException('No attempts remaining.');
      const expiresAt = quiz.durationMinutes ? new Date(Math.min(now.getTime() + quiz.durationMinutes * 60000, closesAt?.getTime() ?? Number.MAX_SAFE_INTEGER)) : closesAt;
      const orderedQuestions = [...quiz.questions].sort((a, b) => a.position - b.position);
      const questionOrder = quiz.shuffleQuestions ? this.shuffleByCategory(orderedQuestions) : orderedQuestions.map(q => q.id);
      const attempt = await tx.quizAttempt.create({ data: { quizId, studentId: student.id, attemptNo: count + 1, expiresAt, questionOrder, maxScore: quiz.questions.reduce((s, q) => s + Number(q.points), 0) } });
      return { data: attempt, message: 'Attempt started.' };
    });
  }

  async getStudentAttempt(userId: string, attemptId: string) {
    const student = await this.getStudent(userId);
    const attempt = await this.prisma.quizAttempt.findFirst({ where: { id: attemptId, studentId: student.id }, include: { quiz: { include: { assessment: { include: { subject: true, class: true } }, questions: { include: { options: { select: { id: true, label: true, position: true } } }, orderBy: { position: 'asc' } } } }, answers: { include: { option: { select: { id: true } } } } } });
    if (!attempt) throw new NotFoundException('Attempt not found.');
    const questionMap = new Map(attempt.quiz.questions.map(question => [question.id, question]));
    const orderedQuestions = attempt.questionOrder.length
      ? attempt.questionOrder.map(id => questionMap.get(id)).filter((question): question is NonNullable<typeof question> => Boolean(question))
      : [...attempt.quiz.questions].sort((a, b) => a.position - b.position);
    return { data: { ...attempt, quiz: { ...attempt.quiz, questions: orderedQuestions.map(q => ({ ...q, options: attempt.quiz.shuffleOptions ? this.shuffle(q.options) : q.options })) } } };
  }

  async saveStudentAnswers(userId: string, attemptId: string, dto: SaveQuizAnswersDto) {
    const student = await this.getStudent(userId);
    const attempt = await this.prisma.quizAttempt.findFirst({ where: { id: attemptId, studentId: student.id }, include: { quiz: { include: { questions: { include: { options: true } } } } } });
    if (!attempt) throw new NotFoundException('Attempt not found.');
    if (attempt.expiresAt && new Date() > attempt.expiresAt) {
      await this.prisma.quizAttempt.update({ where: { id: attemptId }, data: { status: QuizAttemptStatus.EXPIRED } });
      throw new BadRequestException('Time expired. This attempt is closed.');
    }
    this.ensureAttemptOpen(attempt);
    const questions = new Map(attempt.quiz.questions.map(q => [q.id, q]));
    await this.prisma.$transaction(async tx => {
      for (const answer of dto.answers) {
        const q = questions.get(answer.questionId); if (!q) throw new BadRequestException('Question does not belong to this quiz.');
        const ids = answer.optionIds ?? [];
        if (q.type === QuizQuestionType.SHORT_ANSWER && ids.length) throw new BadRequestException('Text answers cannot include options.');
        if (q.type === QuizQuestionType.SINGLE_CHOICE && ids.length > 1) throw new BadRequestException('Select only one option.');
        if (ids.some(id => !q.options.some(o => o.id === id))) throw new BadRequestException('Invalid answer option.');
        await tx.quizAnswer.deleteMany({ where: { attemptId, questionId: q.id } });
        if (ids.length) await tx.quizAnswer.createMany({ data: ids.map(optionId => ({ attemptId, questionId: q.id, optionId })) });
        else if (q.type === QuizQuestionType.SHORT_ANSWER) await tx.quizAnswer.create({ data: { attemptId, questionId: q.id, answerText: answer.answerText?.trim() || null } });
        else await tx.quizAnswer.create({ data: { attemptId, questionId: q.id } });
      }
    });
    return { message: 'Answers saved.' };
  }

  async submitStudentAttempt(userId: string, attemptId: string) {
    const student = await this.getStudent(userId);
    const attempt = await this.prisma.quizAttempt.findFirst({ where: { id: attemptId, studentId: student.id }, include: { quiz: { include: { assessment: true, questions: { include: { options: true } } } }, answers: true } });
    if (!attempt) throw new NotFoundException('Attempt not found.');
    if (attempt.status !== QuizAttemptStatus.IN_PROGRESS) throw new BadRequestException('Attempt already submitted or expired.');
    if (attempt.expiresAt && new Date() > attempt.expiresAt) {
      await this.prisma.quizAttempt.update({ where: { id: attemptId }, data: { status: QuizAttemptStatus.EXPIRED } });
      throw new BadRequestException('Time expired. This attempt is closed.');
    }
    let total = 0; let hasManual = false;
    const missingTextAnswers = attempt.quiz.questions
      .filter(q => q.type === QuizQuestionType.SHORT_ANSWER && !attempt.answers.some(answer => answer.questionId === q.id));
    if (missingTextAnswers.length) {
      await this.prisma.quizAnswer.createMany({
        data: missingTextAnswers.map(question => ({ attemptId, questionId: question.id, answerText: null })),
        skipDuplicates: true,
      });
      const createdAnswers = await this.prisma.quizAnswer.findMany({
        where: { attemptId, questionId: { in: missingTextAnswers.map(question => question.id) } },
      });
      attempt.answers.push(...createdAnswers);
    }
    for (const q of attempt.quiz.questions) {
      if (q.type === QuizQuestionType.SHORT_ANSWER) { hasManual = true; continue; }
      const selected = attempt.answers.filter(a => a.questionId === q.id && a.optionId).map(a => a.optionId!).sort();
      const correct = q.options.filter(o => o.isCorrect).map(o => o.id).sort();
      const ok = selected.length === correct.length && selected.every((id, i) => id === correct[i]);
      if (ok) total += Number(q.points);
      await this.prisma.quizAnswer.updateMany({ where: { attemptId, questionId: q.id }, data: { isCorrect: ok, awarded: ok ? q.points : 0 } });
    }
    const submitted = await this.prisma.quizAttempt.update({ where: { id: attemptId }, data: { status: QuizAttemptStatus.SUBMITTED, submittedAt: new Date(), score: hasManual ? null : total } });
    if (!hasManual) await this.syncAssessmentScore(attempt.quiz.assessmentId, student.id, attempt.quiz.id);
    return { data: submitted, message: hasManual ? 'Submitted. Text answers require teacher review.' : 'Quiz submitted and auto-graded.' };
  }

  private async syncAssessmentScore(assessmentId: string, studentId: string, quizId: string) {
    const quiz = await this.prisma.onlineQuiz.findUniqueOrThrow({ where: { id: quizId } });
    const attempts = await this.prisma.quizAttempt.findMany({ where: { quizId, studentId, status: QuizAttemptStatus.SUBMITTED, score: { not: null } }, orderBy: { attemptNo: 'asc' } });
    if (!attempts.length) return;
    const chosen = quiz.gradingPolicy === 'FIRST' ? attempts[0] : quiz.gradingPolicy === 'LATEST' ? attempts[attempts.length - 1] : attempts.reduce((a, b) => Number(b.score) > Number(a.score) ? b : a);
    const assessment = await this.prisma.assessment.findUniqueOrThrow({ where: { id: assessmentId } });
    const normalized = Number(chosen.maxScore) ? Number(chosen.score) / Number(chosen.maxScore) * Number(assessment.maxScore) : 0;
    await this.prisma.assessmentScore.updateMany({ where: { assessmentId, studentId }, data: { score: Math.round(normalized * 100) / 100 } });
  }

  private shuffleByCategory<T extends { id: string; type: QuizQuestionType; isShuffleable: boolean }>(questions: T[]): string[] {
    const result = [...questions];
    const positionsByType = new Map<QuizQuestionType, number[]>();
    result.forEach((question, index) => {
      if (!question.isShuffleable) return;
      const positions = positionsByType.get(question.type) ?? [];
      positions.push(index);
      positionsByType.set(question.type, positions);
    });
    for (const positions of positionsByType.values()) {
      const shuffled = this.shuffle(positions.map(index => result[index]));
      positions.forEach((position, index) => { result[position] = shuffled[index]; });
    }
    return result.map(question => question.id);
  }

  private validateQuestions(questions: Array<{ type: QuizQuestionType; prompt: string; points: number; options?: Array<{ label: string; isCorrect?: boolean }> }>) {
    for (const q of questions) {
      if (!q.prompt?.trim()) throw new BadRequestException('Question cannot be empty.');
      if (q.type === QuizQuestionType.SHORT_ANSWER) continue;
      const options = q.options ?? []; const count = options.filter(o => o.isCorrect).length;
      if (options.some(o => !o.label?.trim())) throw new BadRequestException('Choice options cannot be empty.');
      if (options.length < 2) throw new BadRequestException('Choice questions need at least two options.');
      if (q.type === QuizQuestionType.SINGLE_CHOICE && count !== 1) throw new BadRequestException('Single-choice questions need exactly one correct option.');
      if (q.type === QuizQuestionType.MULTIPLE_CHOICE && count < 1) throw new BadRequestException('Multiple-choice questions need at least one correct option.');
    }
  }

  private async getTeacherAssessment(userId: string, id: string) {
    const teacher = await this.prisma.teacher.findFirst({ where: { userId, deletedAt: null, isActive: true } });
    if (!teacher) throw new NotFoundException('Account is not linked to a teacher profile.');
    const assessment = await this.prisma.assessment.findFirst({ where: { id, teacherId: teacher.id, deletedAt: null }, include: { class: true } });
    if (!assessment) throw new NotFoundException('Assessment not found.');
    return assessment;
  }
  private async getStudent(userId: string) {
    const student = await this.prisma.student.findFirst({ where: { userId, deletedAt: null, isActive: true } });
    if (!student) throw new NotFoundException('Account is not linked to a student profile.');
    return student;
  }
  private ensureAttemptOpen(attempt: { status: QuizAttemptStatus; expiresAt: Date | null }) {
    if (attempt.status !== QuizAttemptStatus.IN_PROGRESS) throw new BadRequestException('Attempt is already submitted or closed.');
    if (attempt.expiresAt && new Date() > attempt.expiresAt) throw new BadRequestException('Time expired. Submit your answers to finish.');
  }
  private shuffle<T>(items: T[]) {
    const result = [...items];
    for (let index = result.length - 1; index > 0; index--) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
    }
    return result;
  }
}
