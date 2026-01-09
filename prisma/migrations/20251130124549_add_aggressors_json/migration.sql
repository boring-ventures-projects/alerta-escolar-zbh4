/*
  Warnings:

  - You are about to drop the column `aggressorAge` on the `Case` table. All the data in the column will be lost.
  - You are about to drop the column `aggressorDescription` on the `Case` table. All the data in the column will be lost.
  - You are about to drop the column `aggressorGender` on the `Case` table. All the data in the column will be lost.
  - You are about to drop the column `aggressorGrade` on the `Case` table. All the data in the column will be lost.
  - You are about to drop the column `aggressorInternalCode` on the `Case` table. All the data in the column will be lost.
  - You are about to drop the column `aggressorLevel` on the `Case` table. All the data in the column will be lost.
  - You are about to drop the column `aggressorName` on the `Case` table. All the data in the column will be lost.
  - You are about to drop the column `aggressorRude` on the `Case` table. All the data in the column will be lost.
  - You are about to drop the column `aggressorSection` on the `Case` table. All the data in the column will be lost.
  - You are about to drop the column `aggressorType` on the `Case` table. All the data in the column will be lost.
  - You are about to drop the column `relationshipToVictim` on the `Case` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX "public"."Case_aggressorRude_idx";

-- AlterTable
ALTER TABLE "Case" DROP COLUMN "aggressorAge",
DROP COLUMN "aggressorDescription",
DROP COLUMN "aggressorGender",
DROP COLUMN "aggressorGrade",
DROP COLUMN "aggressorInternalCode",
DROP COLUMN "aggressorLevel",
DROP COLUMN "aggressorName",
DROP COLUMN "aggressorRude",
DROP COLUMN "aggressorSection",
DROP COLUMN "aggressorType",
DROP COLUMN "relationshipToVictim",
ADD COLUMN     "aggressors" JSONB;
