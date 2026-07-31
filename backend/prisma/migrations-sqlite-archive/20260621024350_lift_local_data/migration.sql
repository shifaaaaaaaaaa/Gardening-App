-- CreateTable
CREATE TABLE "SeedSowing" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "plant" TEXT NOT NULL,
    "variety" TEXT NOT NULL DEFAULT '',
    "tray" TEXT NOT NULL DEFAULT '',
    "cellsSown" INTEGER NOT NULL,
    "cellsGerminated" INTEGER,
    "dateSown" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "PollinationLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "plant" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_GardenBed" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "bedType" TEXT NOT NULL DEFAULT 'raised',
    "sun" TEXT NOT NULL DEFAULT 'full',
    "lengthCm" INTEGER NOT NULL,
    "widthCm" INTEGER NOT NULL,
    "sunHours" INTEGER,
    "squareFoot" BOOLEAN NOT NULL DEFAULT false,
    "gardenId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "GardenBed_gardenId_fkey" FOREIGN KEY ("gardenId") REFERENCES "Garden" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_GardenBed" ("bedType", "createdAt", "gardenId", "id", "lengthCm", "name", "sun", "widthCm") SELECT "bedType", "createdAt", "gardenId", "id", "lengthCm", "name", "sun", "widthCm" FROM "GardenBed";
DROP TABLE "GardenBed";
ALTER TABLE "new_GardenBed" RENAME TO "GardenBed";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
