/*
  Warnings:

  - You are about to drop the column `aiConfidence` on the `Case` table. All the data in the column will be lost.
  - You are about to drop the column `aiReasoning` on the `Case` table. All the data in the column will be lost.
  - You are about to drop the column `aiSuggestedSeverity` on the `Case` table. All the data in the column will be lost.
  - You are about to drop the column `overrideReason` on the `Case` table. All the data in the column will be lost.
  - You are about to drop the column `severityOverridden` on the `Case` table. All the data in the column will be lost.

*/
-- AlterEnum
ALTER TYPE "CaseStatus" ADD VALUE 'DRAFT';

-- AlterTable
ALTER TABLE "Case" DROP COLUMN "aiConfidence",
DROP COLUMN "aiReasoning",
DROP COLUMN "aiSuggestedSeverity",
DROP COLUMN "overrideReason",
DROP COLUMN "severityOverridden",
ADD COLUMN     "aiAnalysisData" JSONB,
ALTER COLUMN "incidentDate" DROP NOT NULL,
ALTER COLUMN "incidentTime" DROP NOT NULL,
ALTER COLUMN "violenceType" DROP NOT NULL,
ALTER COLUMN "description" DROP NOT NULL,
ALTER COLUMN "location" DROP NOT NULL;
