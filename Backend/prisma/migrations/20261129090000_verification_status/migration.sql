-- CreateEnum
CREATE TYPE "VerificationStatus" AS ENUM ('NOT_SUBMITTED', 'PENDING', 'NEEDS_CORRECTION', 'APPROVED', 'REJECTED');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'NOT_SUBMITTED',
ADD COLUMN     "verifiedAt" TIMESTAMP(3),
ADD COLUMN     "verifiedById" TEXT;

-- CreateTable
CREATE TABLE "VerificationReview" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "reviewerId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VerificationReview_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "VerificationReview_userId_createdAt_idx" ON "VerificationReview"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "VerificationReview_reviewerId_idx" ON "VerificationReview"("reviewerId");

-- AddForeignKey
ALTER TABLE "VerificationReview" ADD CONSTRAINT "VerificationReview_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VerificationReview" ADD CONSTRAINT "VerificationReview_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Backfill so nobody loses access they already had
UPDATE "User" SET "verificationStatus" = 'APPROVED'  WHERE "role" = 'BUYER' AND "status" = 'ACTIVE';
UPDATE "User" SET "verificationStatus" = 'PENDING'   WHERE "role" = 'BUYER' AND "status" = 'PENDING';
UPDATE "User" SET "verificationStatus" = 'REJECTED'  WHERE "role" = 'BUYER' AND "status" = 'REJECTED';
UPDATE "User" SET "verificationStatus" = 'APPROVED'  WHERE "role" = 'FISHERFOLK' AND "status" = 'ACTIVE';