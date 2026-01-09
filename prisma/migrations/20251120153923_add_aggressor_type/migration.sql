-- CreateEnum
CREATE TYPE "AggressorType" AS ENUM ('STUDENT', 'TEACHER', 'DIRECTOR', 'ADMINISTRATIVE_STAFF', 'EXTERNAL_PERSON', 'FAMILY_MEMBER', 'OTHER');

-- AlterTable
ALTER TABLE "Case" ADD COLUMN     "aggressorType" "AggressorType";
