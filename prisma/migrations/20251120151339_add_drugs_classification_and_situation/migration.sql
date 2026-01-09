-- CreateEnum
CREATE TYPE "DrugClassification" AS ENUM ('LICIT', 'ILLICIT');

-- CreateEnum
CREATE TYPE "DrugType" AS ENUM ('TOBACCO', 'ALCOHOL', 'MARIJUANA', 'COCAINE', 'COCAINE_PASTE', 'SYNTHETIC_DRUGS', 'INHALANTS', 'PRESCRIPTION_ABUSE', 'OTHER_ILLICIT');

-- CreateEnum
CREATE TYPE "DrugsSituation" AS ENUM ('PRESENCE', 'POSSESSION_LICIT', 'POSSESSION_ILLICIT', 'CONSUMPTION_SIMPLE', 'CONSUMPTION_INTOXICATION', 'HELP_REQUEST', 'TRAFFICKING_SUSPECTED');

-- AlterTable
ALTER TABLE "Case" ADD COLUMN     "drugClassification" "DrugClassification",
ADD COLUMN     "drugType" "DrugType",
ADD COLUMN     "drugsSituation" "DrugsSituation",
ADD COLUMN     "felcnArrivalTime" TIMESTAMP(3),
ADD COLUMN     "felcnNoShow" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isLicitDrugDestroyed" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "licitDrugDestructionDate" TIMESTAMP(3),
ADD COLUMN     "licitDrugDestructionWitnesses" JSONB,
ADD COLUMN     "requiresMedicalAttention" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "substanceCustodyDetails" TEXT;

-- CreateIndex
CREATE INDEX "Case_drugClassification_idx" ON "Case"("drugClassification");

-- CreateIndex
CREATE INDEX "Case_drugsSituation_idx" ON "Case"("drugsSituation");

-- CreateIndex
CREATE INDEX "Case_felcnNoShow_idx" ON "Case"("felcnNoShow");
