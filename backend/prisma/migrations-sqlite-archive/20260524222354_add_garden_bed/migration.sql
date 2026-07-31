-- CreateTable
CREATE TABLE "GardenBed" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "bedType" TEXT NOT NULL DEFAULT 'raised',
    "sun" TEXT NOT NULL DEFAULT 'full',
    "lengthCm" INTEGER NOT NULL,
    "widthCm" INTEGER NOT NULL,
    "gardenId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "GardenBed_gardenId_fkey" FOREIGN KEY ("gardenId") REFERENCES "Garden" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
