ALTER TABLE "Memory"
  ADD COLUMN "latitude" DOUBLE PRECISION,
  ADD COLUMN "longitude" DOUBLE PRECISION,
  ADD COLUMN "isPublic" BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX "Memory_isPublic_latitude_longitude_idx"
  ON "Memory" ("isPublic", "latitude", "longitude");
