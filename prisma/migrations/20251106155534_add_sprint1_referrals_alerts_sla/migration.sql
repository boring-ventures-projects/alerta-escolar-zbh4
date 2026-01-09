-- CreateEnum
CREATE TYPE "ReferralType" AS ENUM ('DNA', 'SLIM', 'MP', 'SALUD', 'DDE', 'FELCN', 'PROTECTION_SERVICES', 'CAP_INTERNAL');

-- CreateEnum
CREATE TYPE "ReferralStatus" AS ENUM ('PENDING', 'SENT', 'ACKNOWLEDGED', 'IN_PROGRESS', 'RESPONDED', 'CLOSED');

-- CreateEnum
CREATE TYPE "AlertType" AS ENUM ('SLA_VIOLATION', 'REFERRAL_OVERDUE', 'PROTECTION_MEASURE_OVERDUE', 'FOLLOW_UP_OVERDUE', 'ALTERNATE_ROLE_ACTIVATED', 'COUNTER_REFERRAL_MISSING', 'FELCN_NO_SHOW', 'SEVERE_CASE_NO_REFERRAL', 'SYSTEM');

-- CreateEnum
CREATE TYPE "AlertSeverity" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

-- CreateEnum
CREATE TYPE "AlertStatus" AS ENUM ('OPEN', 'ACKNOWLEDGED', 'IN_PROGRESS', 'RESOLVED', 'ESCALATED', 'DISMISSED');

-- CreateEnum
CREATE TYPE "ProtectionPlanStatus" AS ENUM ('DRAFT', 'ACTIVE', 'UNDER_REVIEW', 'COMPLETED', 'SUSPENDED', 'TERMINATED');

-- CreateEnum
CREATE TYPE "EvidenceType" AS ENUM ('DOCUMENT', 'PHOTO', 'VIDEO', 'AUDIO', 'MEDICAL_REPORT', 'WITNESS_STATEMENT', 'SCREEN_CAPTURE', 'POLICE_REPORT', 'OTHER');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "CaseStatus" ADD VALUE 'RECEIVED';
ALTER TYPE "CaseStatus" ADD VALUE 'REGISTERED';
ALTER TYPE "CaseStatus" ADD VALUE 'CLASSIFIED';
ALTER TYPE "CaseStatus" ADD VALUE 'RISK_ASSESSED';
ALTER TYPE "CaseStatus" ADD VALUE 'REFERRED';
ALTER TYPE "CaseStatus" ADD VALUE 'PROTECTION_PLAN_ACTIVE';
ALTER TYPE "CaseStatus" ADD VALUE 'FOLLOW_UP';
ALTER TYPE "CaseStatus" ADD VALUE 'AWAITING_COUNTER_REFERRAL';
ALTER TYPE "CaseStatus" ADD VALUE 'DELETED_LOGICAL';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "Role" ADD VALUE 'PSICOLOGO_CAP';
ALTER TYPE "Role" ADD VALUE 'DDE_ANALYST';
ALTER TYPE "Role" ADD VALUE 'DDE_SUPERVISOR';
ALTER TYPE "Role" ADD VALUE 'DNA_EXTERNAL';
ALTER TYPE "Role" ADD VALUE 'SLIM_EXTERNAL';
ALTER TYPE "Role" ADD VALUE 'SALUD_EXTERNAL';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "ViolenceType" ADD VALUE 'FAMILY_VIOLENCE';
ALTER TYPE "ViolenceType" ADD VALUE 'DRUGS';
ALTER TYPE "ViolenceType" ADD VALUE 'TRAFFICKING';

-- AlterTable
ALTER TABLE "Case" ADD COLUMN     "aiConfidence" DOUBLE PRECISION,
ADD COLUMN     "aiReasoning" TEXT,
ADD COLUMN     "aiSuggestedSeverity" "CaseSeverity",
ADD COLUMN     "alternateRoleActivated" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "alternateRoleActivatedAt" TIMESTAMP(3),
ADD COLUMN     "alternateRoleUserId" TEXT,
ADD COLUMN     "deletionApproval" TEXT,
ADD COLUMN     "deletionReason" TEXT,
ADD COLUMN     "isDirectorAggressor" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "overrideReason" TEXT,
ADD COLUMN     "referralDeadline" TIMESTAMP(3),
ADD COLUMN     "referredAt" TIMESTAMP(3),
ADD COLUMN     "requiresReferral" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "severityOverridden" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "slaViolated" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "slaViolatedReason" TEXT;

-- CreateTable
CREATE TABLE "Referral" (
    "id" TEXT NOT NULL,
    "caseId" TEXT NOT NULL,
    "referralType" "ReferralType" NOT NULL,
    "destination" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "documentUrl" TEXT,
    "status" "ReferralStatus" NOT NULL DEFAULT 'PENDING',
    "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "acknowledgmentAt" TIMESTAMP(3),
    "responseDeadline" TIMESTAMP(3),
    "slaViolated" BOOLEAN NOT NULL DEFAULT false,
    "autoAlertSent" BOOLEAN NOT NULL DEFAULT false,
    "autoAlertSentAt" TIMESTAMP(3),
    "metadata" JSONB,
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Referral_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CounterReferral" (
    "id" TEXT NOT NULL,
    "caseId" TEXT NOT NULL,
    "referralId" TEXT,
    "origin" TEXT NOT NULL,
    "response" TEXT NOT NULL,
    "recommendations" TEXT,
    "attachments" JSONB,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CounterReferral_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Alert" (
    "id" TEXT NOT NULL,
    "alertType" "AlertType" NOT NULL,
    "rule" TEXT NOT NULL,
    "severity" "AlertSeverity" NOT NULL DEFAULT 'MEDIUM',
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "status" "AlertStatus" NOT NULL DEFAULT 'OPEN',
    "caseId" TEXT,
    "assignedTo" TEXT,
    "escalated" BOOLEAN NOT NULL DEFAULT false,
    "escalatedAt" TIMESTAMP(3),
    "escalatedTo" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "resolutionNotes" TEXT,
    "metadata" JSONB,
    "triggeredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Alert_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProtectionPlan" (
    "id" TEXT NOT NULL,
    "caseId" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "academicMeasures" JSONB,
    "environmentalMeasures" JSONB,
    "psychosocialMeasures" JSONB,
    "monitoringSchedule" JSONB,
    "status" "ProtectionPlanStatus" NOT NULL DEFAULT 'ACTIVE',
    "lastReviewDate" TIMESTAMP(3),
    "nextReviewDate" TIMESTAMP(3),
    "effectivenessNotes" TEXT,
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProtectionPlan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Evidence" (
    "id" TEXT NOT NULL,
    "caseId" TEXT NOT NULL,
    "evidenceType" "EvidenceType" NOT NULL,
    "fileName" TEXT NOT NULL,
    "fileUrl" TEXT NOT NULL,
    "fileSize" BIGINT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "hash" TEXT NOT NULL,
    "uploadedBy" TEXT NOT NULL,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "accessLog" JSONB,
    "description" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Evidence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AlternateRoleActivation" (
    "id" TEXT NOT NULL,
    "caseId" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "alternateUserId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "activatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deactivatedAt" TIMESTAMP(3),
    "ddeNotified" BOOLEAN NOT NULL DEFAULT false,
    "ddeNotifiedAt" TIMESTAMP(3),
    "auditTrail" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AlternateRoleActivation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CaseStatusHistory" (
    "id" TEXT NOT NULL,
    "caseId" TEXT NOT NULL,
    "fromStatus" "CaseStatus",
    "toStatus" "CaseStatus" NOT NULL,
    "changedBy" TEXT NOT NULL,
    "reason" TEXT,
    "changedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CaseStatusHistory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Referral_caseId_idx" ON "Referral"("caseId");

-- CreateIndex
CREATE INDEX "Referral_referralType_idx" ON "Referral"("referralType");

-- CreateIndex
CREATE INDEX "Referral_status_idx" ON "Referral"("status");

-- CreateIndex
CREATE INDEX "Referral_slaViolated_idx" ON "Referral"("slaViolated");

-- CreateIndex
CREATE INDEX "Referral_sentAt_idx" ON "Referral"("sentAt");

-- CreateIndex
CREATE INDEX "CounterReferral_caseId_idx" ON "CounterReferral"("caseId");

-- CreateIndex
CREATE INDEX "CounterReferral_referralId_idx" ON "CounterReferral"("referralId");

-- CreateIndex
CREATE INDEX "CounterReferral_receivedAt_idx" ON "CounterReferral"("receivedAt");

-- CreateIndex
CREATE INDEX "Alert_alertType_idx" ON "Alert"("alertType");

-- CreateIndex
CREATE INDEX "Alert_status_idx" ON "Alert"("status");

-- CreateIndex
CREATE INDEX "Alert_severity_idx" ON "Alert"("severity");

-- CreateIndex
CREATE INDEX "Alert_caseId_idx" ON "Alert"("caseId");

-- CreateIndex
CREATE INDEX "Alert_assignedTo_idx" ON "Alert"("assignedTo");

-- CreateIndex
CREATE INDEX "Alert_escalated_idx" ON "Alert"("escalated");

-- CreateIndex
CREATE INDEX "Alert_triggeredAt_idx" ON "Alert"("triggeredAt");

-- CreateIndex
CREATE UNIQUE INDEX "ProtectionPlan_caseId_key" ON "ProtectionPlan"("caseId");

-- CreateIndex
CREATE INDEX "ProtectionPlan_caseId_idx" ON "ProtectionPlan"("caseId");

-- CreateIndex
CREATE INDEX "ProtectionPlan_schoolId_idx" ON "ProtectionPlan"("schoolId");

-- CreateIndex
CREATE INDEX "ProtectionPlan_status_idx" ON "ProtectionPlan"("status");

-- CreateIndex
CREATE INDEX "ProtectionPlan_nextReviewDate_idx" ON "ProtectionPlan"("nextReviewDate");

-- CreateIndex
CREATE INDEX "Evidence_caseId_idx" ON "Evidence"("caseId");

-- CreateIndex
CREATE INDEX "Evidence_evidenceType_idx" ON "Evidence"("evidenceType");

-- CreateIndex
CREATE INDEX "Evidence_hash_idx" ON "Evidence"("hash");

-- CreateIndex
CREATE INDEX "Evidence_uploadedAt_idx" ON "Evidence"("uploadedAt");

-- CreateIndex
CREATE UNIQUE INDEX "AlternateRoleActivation_caseId_key" ON "AlternateRoleActivation"("caseId");

-- CreateIndex
CREATE INDEX "AlternateRoleActivation_caseId_idx" ON "AlternateRoleActivation"("caseId");

-- CreateIndex
CREATE INDEX "AlternateRoleActivation_schoolId_idx" ON "AlternateRoleActivation"("schoolId");

-- CreateIndex
CREATE INDEX "AlternateRoleActivation_alternateUserId_idx" ON "AlternateRoleActivation"("alternateUserId");

-- CreateIndex
CREATE INDEX "AlternateRoleActivation_activatedAt_idx" ON "AlternateRoleActivation"("activatedAt");

-- CreateIndex
CREATE INDEX "CaseStatusHistory_caseId_idx" ON "CaseStatusHistory"("caseId");

-- CreateIndex
CREATE INDEX "CaseStatusHistory_changedAt_idx" ON "CaseStatusHistory"("changedAt");

-- CreateIndex
CREATE INDEX "Case_requiresReferral_idx" ON "Case"("requiresReferral");

-- CreateIndex
CREATE INDEX "Case_referralDeadline_idx" ON "Case"("referralDeadline");

-- CreateIndex
CREATE INDEX "Case_slaViolated_idx" ON "Case"("slaViolated");

-- CreateIndex
CREATE INDEX "Case_isDirectorAggressor_idx" ON "Case"("isDirectorAggressor");

-- CreateIndex
CREATE INDEX "Case_alternateRoleActivated_idx" ON "Case"("alternateRoleActivated");

-- AddForeignKey
ALTER TABLE "Referral" ADD CONSTRAINT "Referral_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "Case"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Referral" ADD CONSTRAINT "Referral_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "Profile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CounterReferral" ADD CONSTRAINT "CounterReferral_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "Case"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CounterReferral" ADD CONSTRAINT "CounterReferral_referralId_fkey" FOREIGN KEY ("referralId") REFERENCES "Referral"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CounterReferral" ADD CONSTRAINT "CounterReferral_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "Profile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Alert" ADD CONSTRAINT "Alert_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "Case"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Alert" ADD CONSTRAINT "Alert_assignedTo_fkey" FOREIGN KEY ("assignedTo") REFERENCES "Profile"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProtectionPlan" ADD CONSTRAINT "ProtectionPlan_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "Case"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProtectionPlan" ADD CONSTRAINT "ProtectionPlan_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProtectionPlan" ADD CONSTRAINT "ProtectionPlan_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "Profile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Evidence" ADD CONSTRAINT "Evidence_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "Case"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AlternateRoleActivation" ADD CONSTRAINT "AlternateRoleActivation_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "Case"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AlternateRoleActivation" ADD CONSTRAINT "AlternateRoleActivation_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AlternateRoleActivation" ADD CONSTRAINT "AlternateRoleActivation_alternateUserId_fkey" FOREIGN KEY ("alternateUserId") REFERENCES "Profile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CaseStatusHistory" ADD CONSTRAINT "CaseStatusHistory_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "Case"("id") ON DELETE CASCADE ON UPDATE CASCADE;
