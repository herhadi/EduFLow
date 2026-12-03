import { Body, Controller, Get, Param, Patch, Post, Put, Req } from '@nestjs/common';
import { PERMISSIONS } from '../../common/constants/permissions';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { RequestWithUser } from '../../core/http/request-with-user';
import { OnlineQuizService } from './online-quiz.service';
import { QuizGradingService } from './quiz-grading.service';
import { QuizStudentAccountService } from './quiz-student-account.service';
import { GradeQuizAttemptDto } from './dto/quiz-grading.dto';
import { SaveOnlineQuizDto, SaveQuizAnswersDto, SaveQuizOverridesDto } from './dto/online-quiz.dto';

@Controller('student-grades')
export class OnlineQuizController {
  constructor(private readonly quizzes: OnlineQuizService, private readonly grading: QuizGradingService, private readonly studentAccounts: QuizStudentAccountService) {}

  @RequirePermissions(PERMISSIONS.ACADEMIC_MANAGE)
  @Get('students/accounts/provision-preview')
  previewStudentAccounts() { return this.studentAccounts.getProvisioningPreview(); }

  @RequirePermissions(PERMISSIONS.ACADEMIC_MANAGE)
  @Post('students/accounts/provision')
  provisionStudentAccounts(@Req() req: RequestWithUser) { return this.studentAccounts.provisionStudentAccounts(req.user.id); }

  @RequirePermissions(PERMISSIONS.ACADEMIC_MANAGE)
  @Patch('students/:studentId/account')
  linkStudentAccount(@Param('studentId') studentId: string, @Body('userId') userId: string) { return this.studentAccounts.link(studentId, userId); }

  @RequirePermissions(PERMISSIONS.STUDENT_GRADE_READ)
  @Get('assessments/:assessmentId/quiz')
  getTeacherQuiz(@Req() req: RequestWithUser, @Param('assessmentId') id: string) { return this.quizzes.getTeacherQuiz(req.user.id, id); }

  @RequirePermissions(PERMISSIONS.STUDENT_GRADE_MANAGE)
  @Put('assessments/:assessmentId/quiz')
  saveTeacherQuiz(@Req() req: RequestWithUser, @Param('assessmentId') id: string, @Body() dto: SaveOnlineQuizDto) { return this.quizzes.saveTeacherQuiz(req.user.id, id, dto); }

  @RequirePermissions(PERMISSIONS.STUDENT_GRADE_MANAGE)
  @Post('assessments/:assessmentId/quiz/publish')
  publishTeacherQuiz(@Req() req: RequestWithUser, @Param('assessmentId') id: string) { return this.quizzes.publishTeacherQuiz(req.user.id, id); }

  @RequirePermissions(PERMISSIONS.STUDENT_GRADE_MANAGE)
  @Patch('assessments/:assessmentId/quiz/overrides')
  saveOverrides(@Req() req: RequestWithUser, @Param('assessmentId') id: string, @Body() dto: SaveQuizOverridesDto) { return this.quizzes.saveOverrides(req.user.id, id, dto); }

  @RequirePermissions(PERMISSIONS.STUDENT_GRADE_READ)
  @Get('assessments/:assessmentId/quiz/results')
  getResults(@Req() req: RequestWithUser, @Param('assessmentId') id: string) { return this.quizzes.getTeacherResults(req.user.id, id); }

  @RequirePermissions(PERMISSIONS.STUDENT_GRADE_MANAGE)
  @Patch('assessments/:assessmentId/quiz/attempts/:attemptId/grade')
  gradeAttempt(@Req() req: RequestWithUser, @Param('assessmentId') assessmentId: string, @Param('attemptId') attemptId: string, @Body() dto: GradeQuizAttemptDto) { return this.grading.gradeAttempt(req.user.id, assessmentId, attemptId, dto); }

  @Get('rapor/mine')
  getStudentReportCards(@Req() req: RequestWithUser) { return this.quizzes.getStudentReportCards(req.user.id); }

  @Get('quizzes/mine')
  getStudentQuizzes(@Req() req: RequestWithUser) { return this.quizzes.getStudentQuizzes(req.user.id); }

  @Post('quizzes/:quizId/attempts')
  startAttempt(@Req() req: RequestWithUser, @Param('quizId') id: string) { return this.quizzes.startAttempt(req.user.id, id); }

  @Get('quiz-attempts/:attemptId')
  getStudentAttempt(@Req() req: RequestWithUser, @Param('attemptId') id: string) { return this.quizzes.getStudentAttempt(req.user.id, id); }

  @Patch('quiz-attempts/:attemptId/answers')
  saveStudentAnswers(@Req() req: RequestWithUser, @Param('attemptId') id: string, @Body() dto: SaveQuizAnswersDto) { return this.quizzes.saveStudentAnswers(req.user.id, id, dto); }

  @Post('quiz-attempts/:attemptId/submit')
  submitStudentAttempt(@Req() req: RequestWithUser, @Param('attemptId') id: string) { return this.quizzes.submitStudentAttempt(req.user.id, id); }
}
