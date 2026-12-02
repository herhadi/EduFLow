CREATE TYPE "StudentAcademicStatus" AS ENUM ('ACTIVE', 'ALUMNI', 'TRANSFERRED', 'INACTIVE');
ALTER TABLE "Student" ADD COLUMN "academicStatus" "StudentAcademicStatus" NOT NULL DEFAULT 'ACTIVE';
CREATE INDEX "Student_academicStatus_idx" ON "Student"("academicStatus");
