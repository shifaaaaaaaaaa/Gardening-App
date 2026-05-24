-- AlterTable
ALTER TABLE "Season" ADD COLUMN "budgetMax" INTEGER;
ALTER TABLE "Season" ADD COLUMN "budgetMin" INTEGER;

-- CreateTable
CREATE TABLE "SeedInventory" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "packets" INTEGER NOT NULL DEFAULT 1,
    "notes" TEXT NOT NULL DEFAULT '',
    "gardenId" TEXT NOT NULL,
    "plantId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SeedInventory_gardenId_fkey" FOREIGN KEY ("gardenId") REFERENCES "Garden" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "SeedInventory_plantId_fkey" FOREIGN KEY ("plantId") REFERENCES "Plant" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
