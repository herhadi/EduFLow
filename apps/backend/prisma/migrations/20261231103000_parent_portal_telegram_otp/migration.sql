ALTER TABLE "Guardian"
  ADD COLUMN "telegramLinkedAt" TIMESTAMPTZ(3),
  ADD COLUMN "portalActivationCodeHash" TEXT,
  ADD COLUMN "portalActivationExpiresAt" TIMESTAMPTZ(3),
  ADD COLUMN "portalTelegramLinkTokenHash" TEXT,
  ADD COLUMN "portalTelegramLinkExpiresAt" TIMESTAMPTZ(3),
  ADD COLUMN "portalOtpHash" TEXT,
  ADD COLUMN "portalOtpExpiresAt" TIMESTAMPTZ(3),
  ADD COLUMN "portalOtpSentAt" TIMESTAMPTZ(3),
  ADD COLUMN "portalOtpAttempts" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "portalSessionTokenHash" TEXT,
  ADD COLUMN "portalSessionExpiresAt" TIMESTAMPTZ(3);

DROP INDEX IF EXISTS "Guardian_telegramId_idx";
CREATE UNIQUE INDEX "Guardian_telegramId_key" ON "Guardian"("telegramId");
CREATE INDEX "Guardian_portalActivationCodeHash_idx" ON "Guardian"("portalActivationCodeHash");
CREATE INDEX "Guardian_portalSessionTokenHash_idx" ON "Guardian"("portalSessionTokenHash");
