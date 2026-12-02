-- CreateEnum
CREATE TYPE "SmsStatus" AS ENUM ('QUEUED', 'SENDING', 'SENT', 'DELIVERED', 'FAILED', 'SKIPPED');

-- CreateEnum
CREATE TYPE "SmsTrigger" AS ENUM ('BUYER_APPROVED', 'FISHERFOLK_APPROVED', 'ADVISORY_PUBLISHED', 'CATCH_EXPIRY', 'WELCOME');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "smsOptIn" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "smsOptInAt" TIMESTAMP(3),
ADD COLUMN     "smsOptOutAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Advisory" ADD COLUMN     "catchId" TEXT;

-- CreateTable
CREATE TABLE "SmsMessage" (
    "id" TEXT NOT NULL,
    "trigger" "SmsTrigger" NOT NULL,
    "userId" TEXT,
    "recipient" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "dedupeKey" TEXT NOT NULL,
    "priority" INTEGER NOT NULL DEFAULT 50,
    "status" "SmsStatus" NOT NULL DEFAULT 'QUEUED',
    "skipReason" TEXT,
    "refType" TEXT,
    "refId" TEXT,
    "refMeta" JSONB,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "nextAttemptAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3),
    "lockedAt" TIMESTAMP(3),
    "attemptStartedAt" TIMESTAMP(3),
    "providerBatchId" TEXT,
    "providerMessageId" TEXT,
    "providerStatus" TEXT,
    "errorCode" TEXT,
    "errorMessage" TEXT,
    "acceptedAt" TIMESTAMP(3),
    "sentAt" TIMESTAMP(3),
    "deliveredAt" TIMESTAMP(3),
    "failedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SmsMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SmsGatewayState" (
    "key" TEXT NOT NULL,
    "value" JSONB,
    "leaseUntil" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SmsGatewayState_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "TextbeeWebhookEvent" (
    "idempotencyKey" TEXT NOT NULL,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TextbeeWebhookEvent_pkey" PRIMARY KEY ("idempotencyKey")
);

-- CreateIndex
CREATE UNIQUE INDEX "SmsMessage_dedupeKey_key" ON "SmsMessage"("dedupeKey");

-- CreateIndex
CREATE INDEX "SmsMessage_status_nextAttemptAt_priority_idx" ON "SmsMessage"("status", "nextAttemptAt", "priority");

-- CreateIndex
CREATE INDEX "SmsMessage_providerBatchId_idx" ON "SmsMessage"("providerBatchId");

-- CreateIndex
CREATE INDEX "SmsMessage_userId_idx" ON "SmsMessage"("userId");

-- CreateIndex
CREATE INDEX "SmsMessage_refType_refId_idx" ON "SmsMessage"("refType", "refId");

-- CreateIndex
CREATE INDEX "Advisory_catchId_idx" ON "Advisory"("catchId");

-- AddForeignKey
ALTER TABLE "Advisory" ADD CONSTRAINT "Advisory_catchId_fkey" FOREIGN KEY ("catchId") REFERENCES "CatchBatch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SmsMessage" ADD CONSTRAINT "SmsMessage_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
