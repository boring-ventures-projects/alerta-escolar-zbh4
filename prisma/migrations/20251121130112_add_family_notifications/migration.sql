-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "AlertType" ADD VALUE 'FAMILY_NOT_NOTIFIED_24H';
ALTER TYPE "AlertType" ADD VALUE 'FAMILY_NO_ATTENDANCE';
ALTER TYPE "AlertType" ADD VALUE 'FAMILY_AGREEMENT_NOT_SIGNED';

-- AlterTable
ALTER TABLE "Case" ADD COLUMN     "familyAgreementSigned" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "familyAttended" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "familyNotifications" JSONB,
ADD COLUMN     "familyNotified" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "lastFamilyNotificationAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "Case_familyNotified_idx" ON "Case"("familyNotified");

-- CreateIndex
CREATE INDEX "Case_lastFamilyNotificationAt_idx" ON "Case"("lastFamilyNotificationAt");

-- CreateIndex
CREATE INDEX "Case_familyAttended_idx" ON "Case"("familyAttended");
