ALTER TABLE "Student"
ADD COLUMN "email" TEXT;

CREATE UNIQUE INDEX "Student_email_key" ON "Student"("email");
