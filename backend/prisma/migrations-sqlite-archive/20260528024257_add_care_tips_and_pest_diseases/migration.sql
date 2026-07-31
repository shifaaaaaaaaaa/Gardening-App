-- AlterTable
ALTER TABLE "Plant" ADD COLUMN "careTips" TEXT;
ALTER TABLE "Plant" ADD COLUMN "careTipsSources" TEXT;

-- CreateTable
CREATE TABLE "PestDisease" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "scientificName" TEXT,
    "symptoms" TEXT NOT NULL,
    "organicTreatment" TEXT NOT NULL,
    "prevention" TEXT NOT NULL,
    "severity" TEXT NOT NULL,
    "sources" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "_PestDiseaseHosts" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,
    CONSTRAINT "_PestDiseaseHosts_A_fkey" FOREIGN KEY ("A") REFERENCES "PestDisease" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "_PestDiseaseHosts_B_fkey" FOREIGN KEY ("B") REFERENCES "Plant" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "_PestDiseaseHosts_AB_unique" ON "_PestDiseaseHosts"("A", "B");

-- CreateIndex
CREATE INDEX "_PestDiseaseHosts_B_index" ON "_PestDiseaseHosts"("B");
