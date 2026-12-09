CREATE TYPE "SupervisionFollowUpStatus" AS ENUM ('OPEN', 'IN_PROGRESS', 'COMPLETED');

CREATE TABLE "SupervisionRecord" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "teacherId" UUID NOT NULL,
  "createdById" UUID NOT NULL,
  "observationDate" DATE NOT NULL,
  "focus" TEXT NOT NULL,
  "findings" TEXT NOT NULL,
  "recommendation" TEXT NOT NULL,
  "followUpOwner" TEXT,
  "dueDate" DATE,
  "status" "SupervisionFollowUpStatus" NOT NULL DEFAULT 'OPEN',
  "followUpNote" TEXT,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "SupervisionRecord_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "SupervisionRecord_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "Teacher"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "SupervisionRecord_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "SupervisionRecord_teacherId_observationDate_idx" ON "SupervisionRecord"("teacherId", "observationDate");
CREATE INDEX "SupervisionRecord_status_dueDate_idx" ON "SupervisionRecord"("status", "dueDate");
CREATE INDEX "SupervisionRecord_createdById_createdAt_idx" ON "SupervisionRecord"("createdById", "createdAt");

INSERT INTO "Permission" ("id", "key") VALUES
  (gen_random_uuid(), 'principal.supervision.read'),
  (gen_random_uuid(), 'principal.supervision.manage')
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "RolePermission" ("roleId", "permissionId")
SELECT r."id", p."id"
FROM "Role" r CROSS JOIN "Permission" p
WHERE r."name" = 'kepala_sekolah' AND p."key" IN ('principal.supervision.read', 'principal.supervision.manage')
ON CONFLICT DO NOTHING;
