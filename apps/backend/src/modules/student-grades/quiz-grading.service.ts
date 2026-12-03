import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AssessmentStatus, QuizAttemptStatus, QuizQuestionType } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { GradeQuizAttemptDto } from './dto/quiz-grading.dto';

@Injectable()
export class QuizGradingService {
  constructor(private readonly prisma: PrismaService) {}

  async gradeAttempt(userId: string, assessmentId: string, attemptId: string, dto: GradeQuizAttemptDto) {
    const teacher = await this.prisma.teacher.findFirst({ where: { userId, deletedAt: null, isActive: true } });
    if (!teacher) throw new NotFoundException('Account is not linked to a teacher profile.');
    const assessment = await this.prisma.assessment.findFirst({ where: { id: assessmentId, teacherId: teacher.id, deletedAt: null } });
    if (!assessment) throw new NotFoundException('Assessment not found.');
    const attempt = await this.prisma.quizAttempt.findFirst({ where: { id: attemptId, quiz: { assessmentId } }, include: { quiz: { include: { questions: true } }, answers: true } });
    if (!attempt) throw new NotFoundException('Quiz attempt not found.');
    if (attempt.status !== QuizAttemptStatus.SUBMITTED) throw new BadRequestException('Only submitted attempts can be graded.');
    const shortQuestions = attempt.quiz.questions.filter(question => question.type === QuizQuestionType.SHORT_ANSWER);
    const submittedQuestionIds = dto.answers.map(item => item.questionId);
    const uniqueQuestionIds = new Set(submittedQuestionIds);
    if (submittedQuestionIds.length !== shortQuestions.length || uniqueQuestionIds.size !== shortQuestions.length || shortQuestions.some(question => !uniqueQuestionIds.has(question.id))) {
      throw new BadRequestException('All short-answer questions must be graded together before the attempt is finalized.');
    }
    for (const grade of dto.answers) {
      const question = shortQuestions.find(q => q.id === grade.questionId);
      if (!question) throw new BadRequestException('Only short-answer questions can be graded manually.');
      if (grade.awarded > Number(question.points)) throw new BadRequestException('Awarded points exceed the question maximum.');
      const answer = attempt.answers.find(a => a.questionId === question.id);
      if (answer) {
        await this.prisma.quizAnswer.update({ where: { id: answer.id }, data: { awarded: grade.awarded, isCorrect: grade.awarded >= Number(question.points) } });
      } else {
        await this.prisma.quizAnswer.create({ data: { attemptId, questionId: question.id, answerText: null, awarded: grade.awarded, isCorrect: grade.awarded >= Number(question.points) } });
      }
    }
    const answers = await this.prisma.quizAnswer.findMany({ where: { attemptId } });
    const total = attempt.quiz.questions.reduce((sum, question) => {
      if (question.type === QuizQuestionType.SHORT_ANSWER) {
        const answer = answers.find(item => item.questionId === question.id);
        return sum + Number(answer?.awarded ?? 0);
      }
      return sum + (answers.some(item => item.questionId === question.id && item.isCorrect === true) ? Number(question.points) : 0);
    }, 0);
    const updated = await this.prisma.quizAttempt.update({ where: { id: attemptId }, data: { score: total } });
    const quiz = await this.prisma.onlineQuiz.findUniqueOrThrow({ where: { id: attempt.quizId } });
    const attempts = await this.prisma.quizAttempt.findMany({ where: { quizId: attempt.quizId, studentId: attempt.studentId, status: QuizAttemptStatus.SUBMITTED, score: { not: null } }, orderBy: { attemptNo: 'asc' } });
    const selected = quiz.gradingPolicy === 'FIRST' ? attempts[0] : quiz.gradingPolicy === 'LATEST' ? attempts[attempts.length - 1] : attempts.reduce((best, item) => Number(item.score) > Number(best.score) ? item : best, attempts[0]);
    if (selected) {
      const normalized = Number(selected.maxScore) ? Number(selected.score) / Number(selected.maxScore) * Number(assessment.maxScore) : 0;
      await this.prisma.assessmentScore.updateMany({ where: { assessmentId, studentId: attempt.studentId }, data: { score: Math.round(normalized * 100) / 100 } });
    }
    return { data: updated, message: 'Manual grading saved and assessment score synchronized.' };
  }
}
