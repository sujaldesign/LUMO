ALTER TABLE "Memory"
  ADD COLUMN "placeId" VARCHAR(255),
  ADD COLUMN "placeType" VARCHAR(80);

CREATE INDEX "Memory_placeId_idx" ON "Memory" ("placeId");
