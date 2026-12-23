-- Additive legacy tracking and paid-priority columns for property_listings,
-- marketplace_listings, and job_listings (safe: no drops or data loss).

ALTER TABLE "property_listings"
  ADD COLUMN IF NOT EXISTS "legacyPostId" INTEGER,
  ADD COLUMN IF NOT EXISTS "paid" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "isFeatured" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "planStatus" "PlanStatus" NOT NULL DEFAULT 'FREE',
  ADD COLUMN IF NOT EXISTS "planExpiryDate" TIMESTAMP(3);

CREATE INDEX IF NOT EXISTS "property_listings_paid_isFeatured_planStatus_idx"
  ON "property_listings"("paid", "isFeatured", "planStatus");
CREATE INDEX IF NOT EXISTS "property_listings_legacyPostId_idx"
  ON "property_listings"("legacyPostId");

ALTER TABLE "marketplace_listings"
  ADD COLUMN IF NOT EXISTS "legacyPostId" INTEGER,
  ADD COLUMN IF NOT EXISTS "paid" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "isFeatured" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "planStatus" "PlanStatus" NOT NULL DEFAULT 'FREE',
  ADD COLUMN IF NOT EXISTS "planExpiryDate" TIMESTAMP(3);

CREATE INDEX IF NOT EXISTS "marketplace_listings_paid_isFeatured_planStatus_idx"
  ON "marketplace_listings"("paid", "isFeatured", "planStatus");
CREATE INDEX IF NOT EXISTS "marketplace_listings_legacyPostId_idx"
  ON "marketplace_listings"("legacyPostId");

ALTER TABLE "job_listings"
  ADD COLUMN IF NOT EXISTS "legacyPostId" INTEGER,
  ADD COLUMN IF NOT EXISTS "paid" BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS "job_listings_paid_isFeatured_idx"
  ON "job_listings"("paid", "isFeatured");
CREATE INDEX IF NOT EXISTS "job_listings_legacyPostId_idx"
  ON "job_listings"("legacyPostId");
