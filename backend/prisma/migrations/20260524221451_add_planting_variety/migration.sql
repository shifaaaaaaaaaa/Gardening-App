-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Planting" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "method" TEXT,
    "overrides" TEXT,
    "seasonId" TEXT NOT NULL,
    "plantId" TEXT NOT NULL,
    "varietyId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Planting_seasonId_fkey" FOREIGN KEY ("seasonId") REFERENCES "Season" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Planting_plantId_fkey" FOREIGN KEY ("plantId") REFERENCES "Plant" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Planting_varietyId_fkey" FOREIGN KEY ("varietyId") REFERENCES "Variety" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Planting" ("createdAt", "id", "method", "overrides", "plantId", "seasonId") SELECT "createdAt", "id", "method", "overrides", "plantId", "seasonId" FROM "Planting";
DROP TABLE "Planting";
ALTER TABLE "new_Planting" RENAME TO "Planting";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
