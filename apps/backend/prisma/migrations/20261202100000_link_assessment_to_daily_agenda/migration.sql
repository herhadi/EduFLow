ALTER TABLE "Assessment" ADD COLUMN "agendaId" UUID;
ALTER TABLE "Assessment" ADD CONSTRAINT "Assessment_agendaId_fkey" FOREIGN KEY ("agendaId") REFERENCES "DailyAgenda"("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE INDEX "Assessment_agendaId_idx" ON "Assessment"("agendaId");
