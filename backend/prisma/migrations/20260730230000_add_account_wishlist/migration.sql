-- CreateTable
CREATE TABLE "WishlistPlant" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "plantId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WishlistPlant_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "WishlistPlant_userId_plantId_key" ON "WishlistPlant"("userId", "plantId");

-- CreateIndex
CREATE INDEX "WishlistPlant_userId_idx" ON "WishlistPlant"("userId");

-- AddForeignKey
ALTER TABLE "WishlistPlant" ADD CONSTRAINT "WishlistPlant_plantId_fkey"
FOREIGN KEY ("plantId") REFERENCES "Plant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
