-- CreateEnum
CREATE TYPE "DetectionMethod" AS ENUM ('VICTIM_REPORT', 'DIRECT_OBSERVATION', 'THIRD_PARTY_REPORT');

-- AlterTable
ALTER TABLE "Case" ADD COLUMN     "detectionMethod" "DetectionMethod";
