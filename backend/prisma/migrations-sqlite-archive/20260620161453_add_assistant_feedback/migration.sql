-- AlterTable
ALTER TABLE "Garden" ADD COLUMN "latitude" REAL;
ALTER TABLE "Garden" ADD COLUMN "locationName" TEXT;
ALTER TABLE "Garden" ADD COLUMN "longitude" REAL;

-- CreateTable
CREATE TABLE "AssistantFeedback" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "question" TEXT NOT NULL,
    "hadImage" BOOLEAN NOT NULL DEFAULT false,
    "reason" TEXT NOT NULL DEFAULT '',
    "confidence" REAL,
    "gardenId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'new',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
