-- AlterEnum
ALTER TYPE "Role" ADD VALUE 'FELCN_EXTERNAL';

-- AlterTable
ALTER TABLE "Alert" ADD COLUMN     "acknowledgedAt" TIMESTAMP(3);
