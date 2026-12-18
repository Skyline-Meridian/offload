-- The training and playing grounds get a full address (lines, country, position), like the organisation address.
-- "trainingGround" and "playingGround" stay as the one-line text shown with the map; older rows have only that text.
ALTER TABLE "Organisation" ADD COLUMN "trainingGroundLine1" TEXT,
ADD COLUMN "trainingGroundLine2" TEXT,
ADD COLUMN "trainingGroundCity" TEXT,
ADD COLUMN "trainingGroundRegion" TEXT,
ADD COLUMN "trainingGroundPostcode" TEXT,
ADD COLUMN "trainingGroundCountry" CHAR(2),
ADD COLUMN "trainingGroundLatitude" DOUBLE PRECISION,
ADD COLUMN "trainingGroundLongitude" DOUBLE PRECISION,
ADD COLUMN "playingGroundLine1" TEXT,
ADD COLUMN "playingGroundLine2" TEXT,
ADD COLUMN "playingGroundCity" TEXT,
ADD COLUMN "playingGroundRegion" TEXT,
ADD COLUMN "playingGroundPostcode" TEXT,
ADD COLUMN "playingGroundCountry" CHAR(2),
ADD COLUMN "playingGroundLatitude" DOUBLE PRECISION,
ADD COLUMN "playingGroundLongitude" DOUBLE PRECISION;
