-- Add editable profile details and private user-owned memory entries.
ALTER TABLE "user"
  ADD COLUMN "bio" VARCHAR(180),
  ADD COLUMN "location" VARCHAR(80);

CREATE TABLE "Memory" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "title" VARCHAR(100) NOT NULL,
  "note" VARCHAR(1000),
  "location" VARCHAR(120),
  "mood" VARCHAR(32),
  "happenedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Memory_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Memory_userId_happenedAt_idx" ON "Memory"("userId", "happenedAt");

ALTER TABLE "Memory"
  ADD CONSTRAINT "Memory_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "user"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
