-- AlterTable
ALTER TABLE "Advisory" ADD COLUMN     "titleFil" TEXT,
ADD COLUMN     "bodyFil" TEXT,
ADD COLUMN     "source" TEXT NOT NULL DEFAULT 'MANUAL',
ADD COLUMN     "category" TEXT,
ADD COLUMN     "reasoning" TEXT,
ADD COLUMN     "facts" JSONB;