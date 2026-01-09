-- CreateEnum
CREATE TYPE "CaseAnnexType" AS ENUM ('TEXT', 'FILE');

-- AlterTable
ALTER TABLE "Profile" ADD COLUMN     "canFollowUpCases" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "CaseAnnex" (
    "id" TEXT NOT NULL,
    "caseId" TEXT NOT NULL,
    "type" "CaseAnnexType" NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT,
    "fileName" TEXT,
    "fileUrl" TEXT,
    "fileSize" BIGINT,
    "mimeType" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CaseAnnex_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CaseAnnex_caseId_idx" ON "CaseAnnex"("caseId");

-- CreateIndex
CREATE INDEX "CaseAnnex_createdById_idx" ON "CaseAnnex"("createdById");

-- CreateIndex
CREATE INDEX "CaseAnnex_createdAt_idx" ON "CaseAnnex"("createdAt");

-- AddForeignKey
ALTER TABLE "CaseAnnex" ADD CONSTRAINT "CaseAnnex_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "Case"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CaseAnnex" ADD CONSTRAINT "CaseAnnex_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "Profile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
