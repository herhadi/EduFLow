CREATE TYPE "CounselingReferralStatus" AS ENUM ('OPEN', 'REVIEWED', 'CONVERTED', 'CLOSED');
CREATE TYPE "CounselingCaseStatus" AS ENUM ('ACTIVE', 'FOLLOW_UP', 'CLOSED');

CREATE TABLE "CounselingReferral" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "studentId" UUID NOT NULL,
  "createdById" UUID NOT NULL,
  "reason" TEXT NOT NULL,
  "summary" TEXT NOT NULL,
  "status" "CounselingReferralStatus" NOT NULL DEFAULT 'OPEN',
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "CounselingReferral_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "CounselingReferral_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "CounselingReferral_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "CounselingReferral_studentId_createdAt_idx" ON "CounselingReferral"("studentId", "createdAt");
CREATE INDEX "CounselingReferral_status_createdAt_idx" ON "CounselingReferral"("status", "createdAt");
CREATE INDEX "CounselingReferral_createdById_createdAt_idx" ON "CounselingReferral"("createdById", "createdAt");

CREATE TABLE "CounselingCase" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "studentId" UUID NOT NULL,
  "referralId" UUID,
  "counselorId" UUID NOT NULL,
  "status" "CounselingCaseStatus" NOT NULL DEFAULT 'ACTIVE',
  "openedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "closedAt" TIMESTAMPTZ(3),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "CounselingCase_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "CounselingCase_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "CounselingCase_referralId_fkey" FOREIGN KEY ("referralId") REFERENCES "CounselingReferral"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "CounselingCase_counselorId_fkey" FOREIGN KEY ("counselorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "CounselingCase_referralId_key" ON "CounselingCase"("referralId");
CREATE INDEX "CounselingCase_counselorId_status_updatedAt_idx" ON "CounselingCase"("counselorId", "status", "updatedAt");
CREATE INDEX "CounselingCase_studentId_status_idx" ON "CounselingCase"("studentId", "status");

CREATE TABLE "CounselingSessionNote" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "caseId" UUID NOT NULL,
  "authorId" UUID NOT NULL,
  "sessionDate" DATE NOT NULL,
  "content" TEXT NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "CounselingSessionNote_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "CounselingSessionNote_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "CounselingCase"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "CounselingSessionNote_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "CounselingSessionNote_caseId_sessionDate_idx" ON "CounselingSessionNote"("caseId", "sessionDate");
CREATE INDEX "CounselingSessionNote_authorId_createdAt_idx" ON "CounselingSessionNote"("authorId", "createdAt");

INSERT INTO "Permission" ("id", "key") VALUES
  (gen_random_uuid(), 'counseling.referral.create'),
  (gen_random_uuid(), 'counseling.referral.read_assigned'),
  (gen_random_uuid(), 'counseling.case.manage_assigned'),
  (gen_random_uuid(), 'counseling.report.read_aggregate')
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "RolePermission" ("roleId", "permissionId")
SELECT r."id", p."id" FROM "Role" r CROSS JOIN "Permission" p
WHERE (r."name" = 'bk' AND p."key" IN ('counseling.referral.read_assigned', 'counseling.case.manage_assigned', 'counseling.report.read_aggregate'))
   OR (r."name" = 'wali_kelas' AND p."key" = 'counseling.referral.create')
   OR (r."name" = 'kepala_sekolah' AND p."key" = 'counseling.report.read_aggregate')
ON CONFLICT DO NOTHING;
