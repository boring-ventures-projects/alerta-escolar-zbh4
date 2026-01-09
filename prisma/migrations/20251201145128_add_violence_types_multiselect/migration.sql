-- CreateEnum
CREATE TYPE "ViolenceCategory" AS ENUM ('SCHOOL', 'INTRAFAMILY', 'TEEN_PREGNANCY');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "ViolenceType" ADD VALUE 'PEER_VIOLENCE';
ALTER TYPE "ViolenceType" ADD VALUE 'HIERARCHICAL';
ALTER TYPE "ViolenceType" ADD VALUE 'DATING_VIOLENCE';
ALTER TYPE "ViolenceType" ADD VALUE 'DRUG_CONSUMPTION';
ALTER TYPE "ViolenceType" ADD VALUE 'CUTTING';
ALTER TYPE "ViolenceType" ADD VALUE 'SUICIDE';
ALTER TYPE "ViolenceType" ADD VALUE 'SELF_HARM_OTHER';
ALTER TYPE "ViolenceType" ADD VALUE 'EXTORTION';
ALTER TYPE "ViolenceType" ADD VALUE 'INTIMATE_DATA_SHARING';
ALTER TYPE "ViolenceType" ADD VALUE 'DIGITAL_TRAFFICKING';
ALTER TYPE "ViolenceType" ADD VALUE 'RAPE';
ALTER TYPE "ViolenceType" ADD VALUE 'SEXUAL_ABUSE';
ALTER TYPE "ViolenceType" ADD VALUE 'STATUTORY_RAPE';
ALTER TYPE "ViolenceType" ADD VALUE 'LABOR_EXPLOITATION';
ALTER TYPE "ViolenceType" ADD VALUE 'NEGLECT';
ALTER TYPE "ViolenceType" ADD VALUE 'RESPONSIBILITY_OMISSION';
ALTER TYPE "ViolenceType" ADD VALUE 'TEEN_PREGNANCY';

-- AlterTable
ALTER TABLE "Case" ADD COLUMN     "intrafamilyRiskLevel" TEXT,
ADD COLUMN     "violenceTypes" JSONB;
