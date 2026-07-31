-- CreateTable
CREATE TABLE "GardenMember" (
    "id" TEXT NOT NULL,
    "gardenId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "email" TEXT,
    "role" TEXT NOT NULL DEFAULT 'editor',
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GardenMember_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GardenInvite" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "gardenId" TEXT NOT NULL,
    "createdByUserId" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'editor',
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GardenInvite_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "GardenMember_gardenId_userId_key" ON "GardenMember"("gardenId", "userId");

-- CreateIndex
CREATE INDEX "GardenMember_userId_idx" ON "GardenMember"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "GardenInvite_token_key" ON "GardenInvite"("token");

-- CreateIndex
CREATE INDEX "GardenInvite_gardenId_idx" ON "GardenInvite"("gardenId");

-- AddForeignKey
ALTER TABLE "GardenMember" ADD CONSTRAINT "GardenMember_gardenId_fkey" FOREIGN KEY ("gardenId") REFERENCES "Garden"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GardenInvite" ADD CONSTRAINT "GardenInvite_gardenId_fkey" FOREIGN KEY ("gardenId") REFERENCES "Garden"("id") ON DELETE CASCADE ON UPDATE CASCADE;
