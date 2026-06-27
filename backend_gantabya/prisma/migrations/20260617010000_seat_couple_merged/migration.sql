-- Per-pair control for couple sleeper seats. Existing pairs keep the current
-- behaviour (sold together) since the default is true.
ALTER TABLE "Seat" ADD COLUMN "coupleMerged" BOOLEAN NOT NULL DEFAULT true;
