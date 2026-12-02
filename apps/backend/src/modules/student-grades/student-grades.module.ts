import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { ReportingModule } from '../reporting/reporting.module';
import { StudentGradesController } from './student-grades.controller';
import { StudentGradesService } from './student-grades.service';
import { OnlineQuizController } from './online-quiz.controller';
import { OnlineQuizService } from './online-quiz.service';
import { QuizGradingService } from './quiz-grading.service';
import { QuizStudentAccountService } from './quiz-student-account.service';

@Module({
  imports: [AuditModule, ReportingModule],
  controllers: [StudentGradesController, OnlineQuizController],
  providers: [StudentGradesService, OnlineQuizService, QuizGradingService, QuizStudentAccountService],
})
export class StudentGradesModule {}
