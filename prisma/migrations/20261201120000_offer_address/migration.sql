-- An offer's location gets the same address lines and country as the organisation address.
-- "locationText" stays as the one-line text shown with the map; older offers have only that text.
ALTER TABLE "Offer" ADD COLUMN "locationLine1" TEXT,
ADD COLUMN "locationLine2" TEXT,
ADD COLUMN "locationCity" TEXT,
ADD COLUMN "locationRegion" TEXT,
ADD COLUMN "locationPostcode" TEXT,
ADD COLUMN "locationCountry" CHAR(2);
