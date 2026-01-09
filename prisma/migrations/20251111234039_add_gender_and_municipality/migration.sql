-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('MALE', 'FEMALE', 'OTHER', 'PREFER_NOT_TO_SAY');

-- AlterTable
ALTER TABLE "Case" ADD COLUMN     "aggressorGender" "Gender",
ADD COLUMN     "victimGender" "Gender";

-- AlterTable
ALTER TABLE "School" ADD COLUMN     "municipality" TEXT;
