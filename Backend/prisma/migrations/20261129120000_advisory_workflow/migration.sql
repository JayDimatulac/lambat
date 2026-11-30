-- CreateEnum
CREATE TYPE "AdvisoryStatus" AS ENUM ('DRAFT', 'PENDING_REVIEW', 'PUBLISHED', 'REJECTED');

-- AlterTable
ALTER TABLE "Advisory" ADD COLUMN     "status" "AdvisoryStatus" NOT NULL DEFAULT 'PUBLISHED',
ADD COLUMN     "reviewedById" TEXT,
ADD COLUMN     "reviewedAt" TIMESTAMP(3),
ADD COLUMN     "reviewNote" TEXT,
ADD COLUMN     "publishedAt" TIMESTAMP(3);

-- Advisories that already exist were already live
UPDATE "Advisory" SET "publishedAt" = "createdAt";

-- New advisories start as drafts
ALTER TABLE "Advisory" ALTER COLUMN "status" SET DEFAULT 'DRAFT';

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "canDraftAdvisories" BOOLEAN NOT NULL DEFAULT false;

-- Admins who could post before keep that ability
UPDATE "User" SET "canDraftAdvisories" = true WHERE "role" = 'ADMIN';

-- CreateIndex
CREATE INDEX "Advisory_status_createdAt_idx" ON "Advisory"("status", "createdAt");