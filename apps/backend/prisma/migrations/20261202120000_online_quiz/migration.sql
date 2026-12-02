ALTER TABLE "Student" ADD COLUMN "userId" UUID;
CREATE UNIQUE INDEX "Student_userId_key" ON "Student"("userId");
ALTER TABLE "Student" ADD CONSTRAINT "Student_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE TYPE "AssessmentMode" AS ENUM ('MANUAL', 'ONLINE');
CREATE TYPE "QuizGradingPolicy" AS ENUM ('HIGHEST', 'LATEST', 'FIRST');
ALTER TABLE "Assessment" ADD COLUMN "mode" "AssessmentMode" NOT NULL DEFAULT 'MANUAL';
CREATE TYPE "QuizQuestionType" AS ENUM ('SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'SHORT_ANSWER');
CREATE TYPE "QuizAttemptStatus" AS ENUM ('IN_PROGRESS', 'SUBMITTED', 'EXPIRED');
CREATE TABLE "OnlineQuiz" ("id" UUID NOT NULL, "assessmentId" UUID NOT NULL, "instructions" TEXT, "durationMinutes" INTEGER, "opensAt" TIMESTAMPTZ(3), "closesAt" TIMESTAMPTZ(3), "defaultAttempts" INTEGER NOT NULL DEFAULT 1, "gradingPolicy" "QuizGradingPolicy" NOT NULL DEFAULT 'HIGHEST', "shuffleQuestions" BOOLEAN NOT NULL DEFAULT false, "shuffleOptions" BOOLEAN NOT NULL DEFAULT false, "isPublished" BOOLEAN NOT NULL DEFAULT false, "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMPTZ(3) NOT NULL, CONSTRAINT "OnlineQuiz_pkey" PRIMARY KEY ("id"));
CREATE UNIQUE INDEX "OnlineQuiz_assessmentId_key" ON "OnlineQuiz"("assessmentId");
ALTER TABLE "OnlineQuiz" ADD CONSTRAINT "OnlineQuiz_assessmentId_fkey" FOREIGN KEY ("assessmentId") REFERENCES "Assessment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
CREATE TABLE "QuizQuestion" ("id" UUID NOT NULL, "quizId" UUID NOT NULL, "type" "QuizQuestionType" NOT NULL, "prompt" TEXT NOT NULL, "points" DECIMAL(7,2) NOT NULL DEFAULT 1, "position" INTEGER NOT NULL DEFAULT 0, "explanation" TEXT, "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMPTZ(3) NOT NULL, CONSTRAINT "QuizQuestion_pkey" PRIMARY KEY ("id"));
CREATE INDEX "QuizQuestion_quizId_position_idx" ON "QuizQuestion"("quizId", "position");
ALTER TABLE "QuizQuestion" ADD CONSTRAINT "QuizQuestion_quizId_fkey" FOREIGN KEY ("quizId") REFERENCES "OnlineQuiz"("id") ON DELETE CASCADE ON UPDATE CASCADE;
CREATE TABLE "QuizOption" ("id" UUID NOT NULL, "questionId" UUID NOT NULL, "label" TEXT NOT NULL, "isCorrect" BOOLEAN NOT NULL DEFAULT false, "position" INTEGER NOT NULL DEFAULT 0, CONSTRAINT "QuizOption_pkey" PRIMARY KEY ("id"));
CREATE INDEX "QuizOption_questionId_position_idx" ON "QuizOption"("questionId", "position");
ALTER TABLE "QuizOption" ADD CONSTRAINT "QuizOption_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "QuizQuestion"("id") ON DELETE CASCADE ON UPDATE CASCADE;
CREATE TABLE "QuizStudentOverride" ("id" UUID NOT NULL, "quizId" UUID NOT NULL, "studentId" UUID NOT NULL, "attemptsAllowed" INTEGER NOT NULL, "opensAt" TIMESTAMPTZ(3), "closesAt" TIMESTAMPTZ(3), "reason" TEXT, "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMPTZ(3) NOT NULL, CONSTRAINT "QuizStudentOverride_pkey" PRIMARY KEY ("id"));
CREATE UNIQUE INDEX "QuizStudentOverride_quizId_studentId_key" ON "QuizStudentOverride"("quizId", "studentId");
ALTER TABLE "QuizStudentOverride" ADD CONSTRAINT "QuizStudentOverride_quizId_fkey" FOREIGN KEY ("quizId") REFERENCES "OnlineQuiz"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "QuizStudentOverride" ADD CONSTRAINT "QuizStudentOverride_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;
CREATE TABLE "QuizAttempt" ("id" UUID NOT NULL, "quizId" UUID NOT NULL, "studentId" UUID NOT NULL, "attemptNo" INTEGER NOT NULL, "status" "QuizAttemptStatus" NOT NULL DEFAULT 'IN_PROGRESS', "startedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "submittedAt" TIMESTAMPTZ(3), "expiresAt" TIMESTAMPTZ(3), "score" DECIMAL(7,2), "maxScore" DECIMAL(7,2) NOT NULL DEFAULT 0, "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMPTZ(3) NOT NULL, CONSTRAINT "QuizAttempt_pkey" PRIMARY KEY ("id"));
CREATE UNIQUE INDEX "QuizAttempt_quizId_studentId_attemptNo_key" ON "QuizAttempt"("quizId", "studentId", "attemptNo");
CREATE INDEX "QuizAttempt_studentId_status_idx" ON "QuizAttempt"("studentId", "status");
ALTER TABLE "QuizAttempt" ADD CONSTRAINT "QuizAttempt_quizId_fkey" FOREIGN KEY ("quizId") REFERENCES "OnlineQuiz"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "QuizAttempt" ADD CONSTRAINT "QuizAttempt_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;
CREATE TABLE "QuizAnswer" ("id" UUID NOT NULL, "attemptId" UUID NOT NULL, "questionId" UUID NOT NULL, "optionId" UUID, "answerText" TEXT, "isCorrect" BOOLEAN, "awarded" DECIMAL(7,2), CONSTRAINT "QuizAnswer_pkey" PRIMARY KEY ("id"));
CREATE UNIQUE INDEX "QuizAnswer_attemptId_questionId_optionId_key" ON "QuizAnswer"("attemptId", "questionId", "optionId");
CREATE INDEX "QuizAnswer_attemptId_idx" ON "QuizAnswer"("attemptId");
ALTER TABLE "QuizAnswer" ADD CONSTRAINT "QuizAnswer_attemptId_fkey" FOREIGN KEY ("attemptId") REFERENCES "QuizAttempt"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "QuizAnswer" ADD CONSTRAINT "QuizAnswer_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "QuizQuestion"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "QuizAnswer" ADD CONSTRAINT "QuizAnswer_optionId_fkey" FOREIGN KEY ("optionId") REFERENCES "QuizOption"("id") ON DELETE SET NULL ON UPDATE CASCADE;

INSERT INTO "Role" ("id", "name", "createdAt", "updatedAt")
VALUES (gen_random_uuid(), 'siswa', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("name") DO NOTHING;
