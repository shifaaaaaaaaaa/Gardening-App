-- CreateTable
CREATE TABLE "SoilTest" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "date" DATETIME NOT NULL,
    "gardenId" TEXT NOT NULL,
    "bedId" TEXT,
    "ph" TEXT,
    "nitrogen" TEXT,
    "phosphorus" TEXT,
    "potassium" TEXT,
    "organicMatter" TEXT,
    "notes" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SoilTest_gardenId_fkey" FOREIGN KEY ("gardenId") REFERENCES "Garden" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "SoilTest_bedId_fkey" FOREIGN KEY ("bedId") REFERENCES "GardenBed" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
