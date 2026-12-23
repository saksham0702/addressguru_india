-- Additive migration: legacyId/isLegacy columns + reported_listings + contact_inquiries

ALTER TABLE "listing_enquiries"
  ADD COLUMN IF NOT EXISTS "isLegacy" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "legacyId" INTEGER;
CREATE UNIQUE INDEX IF NOT EXISTS "listing_enquiries_legacyId_key" ON "listing_enquiries"("legacyId");

ALTER TABLE "listing_claims"
  ADD COLUMN IF NOT EXISTS "isLegacy" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "legacyId" INTEGER;
CREATE UNIQUE INDEX IF NOT EXISTS "listing_claims_legacyId_key" ON "listing_claims"("legacyId");

ALTER TABLE "listing_reviews"
  ADD COLUMN IF NOT EXISTS "isLegacy" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "legacyId" INTEGER;
CREATE UNIQUE INDEX IF NOT EXISTS "listing_reviews_legacyId_key" ON "listing_reviews"("legacyId");

ALTER TABLE "listing_stats"
  ADD COLUMN IF NOT EXISTS "legacyKey" TEXT,
  ADD COLUMN IF NOT EXISTS "count" INTEGER NOT NULL DEFAULT 1;
CREATE UNIQUE INDEX IF NOT EXISTS "listing_stats_legacyKey_key" ON "listing_stats"("legacyKey");

CREATE TABLE IF NOT EXISTS "reported_listings" (
  "id" SERIAL NOT NULL,
  "listingId" INTEGER NOT NULL,
  "listingModel" TEXT NOT NULL DEFAULT 'BusinessListing',
  "listingSlug" TEXT NOT NULL DEFAULT '',
  "legacyPostId" INTEGER,
  "legacyProductId" INTEGER,
  "reportedById" INTEGER,
  "reporterEmail" TEXT,
  "reason" TEXT NOT NULL,
  "description" TEXT,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "adminNote" TEXT,
  "approvedById" INTEGER,
  "reviewedAt" TIMESTAMP(3),
  "ipAddress" TEXT,
  "userAgent" TEXT,
  "isDeleted" BOOLEAN NOT NULL DEFAULT false,
  "isLegacy" BOOLEAN NOT NULL DEFAULT false,
  "legacyId" INTEGER,
  "deletedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "reported_listings_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "reported_listings_reportedById_fkey" FOREIGN KEY ("reportedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "reported_listings_approvedById_fkey" FOREIGN KEY ("approvedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "reported_listings_legacyId_key" ON "reported_listings"("legacyId");
CREATE INDEX IF NOT EXISTS "reported_listings_listingId_listingModel_status_idx" ON "reported_listings"("listingId", "listingModel", "status");
CREATE INDEX IF NOT EXISTS "reported_listings_status_createdAt_idx" ON "reported_listings"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "reported_listings_reportedById_idx" ON "reported_listings"("reportedById");

CREATE TABLE IF NOT EXISTS "contact_inquiries" (
  "id" SERIAL NOT NULL,
  "name" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "countryCode" TEXT NOT NULL DEFAULT '+91',
  "mobileNumber" TEXT NOT NULL,
  "subject" TEXT NOT NULL DEFAULT 'General Inquiry',
  "message" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'open',
  "adminNote" TEXT,
  "ipAddress" TEXT,
  "userAgent" TEXT,
  "isDeleted" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "contact_inquiries_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "contact_inquiries_status_createdAt_idx" ON "contact_inquiries"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "contact_inquiries_email_idx" ON "contact_inquiries"("email");
