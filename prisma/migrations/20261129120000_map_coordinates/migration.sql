-- Positions of the chosen places, so the map tab of the listings can show markers without asking Google again.
ALTER TABLE "Organisation" ADD COLUMN "latitude" DOUBLE PRECISION,
ADD COLUMN "longitude" DOUBLE PRECISION;

ALTER TABLE "Offer" ADD COLUMN "locationLat" DOUBLE PRECISION,
ADD COLUMN "locationLng" DOUBLE PRECISION;
