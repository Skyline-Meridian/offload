-- CreateEnum
CREATE TYPE "BrandLinkStatus" AS ENUM ('PENDING', 'ACCEPTED');

-- CreateTable
CREATE TABLE "PlayerBrand" (
    "playerId" UUID NOT NULL,
    "organisationId" UUID NOT NULL,
    "status" "BrandLinkStatus" NOT NULL DEFAULT 'PENDING',
    "acceptedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdById" UUID,
    "updatedById" UUID,

    CONSTRAINT "PlayerBrand_pkey" PRIMARY KEY ("playerId","organisationId")
);

-- CreateIndex
CREATE INDEX "PlayerBrand_organisationId_status_idx" ON "PlayerBrand"("organisationId", "status");

-- AddForeignKey
ALTER TABLE "PlayerBrand" ADD CONSTRAINT "PlayerBrand_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "PlayerProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlayerBrand" ADD CONSTRAINT "PlayerBrand_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "Organisation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
