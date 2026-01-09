-- CreateEnum
CREATE TYPE "ConvivenciaPlanStatus" AS ENUM ('DRAFT', 'IN_PROGRESS', 'SUBMITTED_TO_DDE', 'APPROVED', 'ACTIVE', 'COMPLETED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "ConvivenciaActivityType" AS ENUM ('WORKSHOP', 'TRAINING', 'AWARENESS_CAMPAIGN', 'PREVENTIVE_ACTIVITY', 'MONITORING', 'EVALUATION', 'PARENT_MEETING', 'STUDENT_ASSEMBLY', 'OTHER');

-- CreateEnum
CREATE TYPE "ActivityStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'POSTPONED');

-- CreateTable
CREATE TABLE "ConvivenciaPlan" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "academicYear" TEXT NOT NULL,
    "status" "ConvivenciaPlanStatus" NOT NULL DEFAULT 'DRAFT',
    "stage1Completed" BOOLEAN NOT NULL DEFAULT false,
    "stage2Completed" BOOLEAN NOT NULL DEFAULT false,
    "stage3Completed" BOOLEAN NOT NULL DEFAULT false,
    "stage4Completed" BOOLEAN NOT NULL DEFAULT false,
    "stage5Completed" BOOLEAN NOT NULL DEFAULT false,
    "commissionMembers" JSONB,
    "diagnosisCompletedAt" TIMESTAMP(3),
    "diagnosisDocument" TEXT,
    "identifiedProblems" JSONB,
    "strengthsIdentified" JSONB,
    "planObjectives" JSONB,
    "preventiveStrategies" JSONB,
    "interventionProtocols" JSONB,
    "responsiblePersons" JSONB,
    "timeline" JSONB,
    "implementationStartDate" TIMESTAMP(3),
    "monitoringActivities" JSONB,
    "progressReports" JSONB,
    "evaluationCompletedAt" TIMESTAMP(3),
    "evaluationDocument" TEXT,
    "achievedGoals" JSONB,
    "lessonsLearned" JSONB,
    "improvementActions" JSONB,
    "approvedByDirector" BOOLEAN NOT NULL DEFAULT false,
    "approvalDate" TIMESTAMP(3),
    "approvalSignatureUrl" TEXT,
    "submittedToDDE" BOOLEAN NOT NULL DEFAULT false,
    "submissionDate" TIMESTAMP(3),
    "ddeApprovalDate" TIMESTAMP(3),
    "ddeComments" TEXT,
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ConvivenciaPlan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConvivenciaActivity" (
    "id" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "type" "ConvivenciaActivityType" NOT NULL,
    "stage" INTEGER NOT NULL,
    "plannedDate" TIMESTAMP(3) NOT NULL,
    "completedDate" TIMESTAMP(3),
    "status" "ActivityStatus" NOT NULL DEFAULT 'PENDING',
    "responsiblePersonId" TEXT,
    "participantIds" JSONB,
    "targetAudience" TEXT,
    "attendanceCount" INTEGER,
    "evidenceUrls" JSONB,
    "results" TEXT,
    "observations" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ConvivenciaActivity_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ConvivenciaPlan_schoolId_idx" ON "ConvivenciaPlan"("schoolId");

-- CreateIndex
CREATE INDEX "ConvivenciaPlan_status_idx" ON "ConvivenciaPlan"("status");

-- CreateIndex
CREATE INDEX "ConvivenciaPlan_academicYear_idx" ON "ConvivenciaPlan"("academicYear");

-- CreateIndex
CREATE INDEX "ConvivenciaPlan_createdBy_idx" ON "ConvivenciaPlan"("createdBy");

-- CreateIndex
CREATE INDEX "ConvivenciaActivity_planId_idx" ON "ConvivenciaActivity"("planId");

-- CreateIndex
CREATE INDEX "ConvivenciaActivity_status_idx" ON "ConvivenciaActivity"("status");

-- CreateIndex
CREATE INDEX "ConvivenciaActivity_plannedDate_idx" ON "ConvivenciaActivity"("plannedDate");

-- CreateIndex
CREATE INDEX "ConvivenciaActivity_type_idx" ON "ConvivenciaActivity"("type");

-- AddForeignKey
ALTER TABLE "ConvivenciaPlan" ADD CONSTRAINT "ConvivenciaPlan_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConvivenciaPlan" ADD CONSTRAINT "ConvivenciaPlan_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "Profile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConvivenciaActivity" ADD CONSTRAINT "ConvivenciaActivity_planId_fkey" FOREIGN KEY ("planId") REFERENCES "ConvivenciaPlan"("id") ON DELETE CASCADE ON UPDATE CASCADE;
