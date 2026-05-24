-- CreateTable
CREATE TABLE "Plant" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "frostTolerance" TEXT NOT NULL,
    "startMethod" TEXT NOT NULL,
    "startIndoorsWeeksBeforeLastFrost" INTEGER,
    "transplantWeeksFromLastFrost" INTEGER,
    "directSowWeeksFromLastFrost" INTEGER,
    "daysToMaturityMin" INTEGER,
    "daysToMaturityMax" INTEGER,
    "spacingCmMin" INTEGER NOT NULL,
    "spacingCmMax" INTEGER NOT NULL,
    "sun" TEXT NOT NULL,
    "succession" BOOLEAN NOT NULL,
    "successionIntervalDays" INTEGER,
    "notes" TEXT NOT NULL,
    "family" TEXT,
    "taskTypes" TEXT,
    "seedCost" INTEGER,
    "seedlingCost" INTEGER,
    "spaceFootprint" TEXT,
    "companionGoodWith" TEXT,
    "companionAvoid" TEXT,
    "native" BOOLEAN NOT NULL DEFAULT false,
    "pollinatorValue" TEXT
);

-- CreateTable
CREATE TABLE "Variety" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "daysToMaturity" INTEGER,
    "traits" TEXT NOT NULL,
    "notes" TEXT NOT NULL,
    "plantId" TEXT NOT NULL,
    CONSTRAINT "Variety_plantId_fkey" FOREIGN KEY ("plantId") REFERENCES "Plant" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
