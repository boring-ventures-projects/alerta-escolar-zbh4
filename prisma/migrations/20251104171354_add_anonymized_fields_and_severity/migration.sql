/*
  Warnings:

  - You are about to drop the column `victimIsAnonymous` on the `Case` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "CaseSeverity" AS ENUM ('LIGHT', 'MEDIUM', 'SEVERE');

-- CreateEnum
CREATE TYPE "RiskLevel" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

-- AlterTable
ALTER TABLE "Case" DROP COLUMN "victimIsAnonymous",
ADD COLUMN     "aggressorAge" INTEGER,
ADD COLUMN     "aggressorGrade" TEXT,
ADD COLUMN     "aggressorInternalCode" TEXT,
ADD COLUMN     "aggressorLevel" TEXT,
ADD COLUMN     "aggressorRude" TEXT,
ADD COLUMN     "aggressorSection" TEXT,
ADD COLUMN     "riskLevel" "RiskLevel",
ADD COLUMN     "severity" "CaseSeverity",
ADD COLUMN     "victimInternalCode" TEXT,
ADD COLUMN     "victimLevel" TEXT,
ADD COLUMN     "victimRude" TEXT,
ADD COLUMN     "victimSection" TEXT,
ALTER COLUMN "victimName" DROP NOT NULL,
ALTER COLUMN "aggressorName" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "Case_victimRude_idx" ON "Case"("victimRude");

-- CreateIndex
CREATE INDEX "Case_aggressorRude_idx" ON "Case"("aggressorRude");
