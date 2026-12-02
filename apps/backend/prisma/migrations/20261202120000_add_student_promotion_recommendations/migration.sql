CREATE TABLE "StudentPromotionRecommendation" (
"id" UUID NOT NULL, "enrollmentId" UUID NOT NULL, "recommendation" TEXT, "note" TEXT,
"recommendedByUserId" UUID, "recommendedAt" TIMESTAMPTZ(3), "decision" TEXT, "decisionNote" TEXT,
"meetingDate" DATE, "meetingNotes" TEXT, "decidedByUserId" UUID, "decidedAt" TIMESTAMPTZ(3),
"targetClassId" UUID, "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
"updatedAt" TIMESTAMPTZ(3) NOT NULL, CONSTRAINT "StudentPromotionRecommendation_pkey" PRIMARY KEY ("id"));
CREATE UNIQUE INDEX "StudentPromotionRecommendation_enrollmentId_key" ON "StudentPromotionRecommendation"("enrollmentId");
CREATE INDEX "StudentPromotionRecommendation_recommendation_idx" ON "StudentPromotionRecommendation"("recommendation");
CREATE INDEX "StudentPromotionRecommendation_decision_idx" ON "StudentPromotionRecommendation"("decision");
ALTER TABLE "StudentPromotionRecommendation" ADD CONSTRAINT "StudentPromotionRecommendation_enrollmentId_fkey" FOREIGN KEY ("enrollmentId") REFERENCES "StudentEnrollment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "StudentPromotionRecommendation" ADD CONSTRAINT "StudentPromotionRecommendation_targetClassId_fkey" FOREIGN KEY ("targetClassId") REFERENCES "Class"("id") ON DELETE SET NULL ON UPDATE CASCADE;
