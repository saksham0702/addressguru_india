-- Additive migration: payments, job_types, job_periods (non-destructive)

CREATE TABLE IF NOT EXISTS "payments" (
  "id" SERIAL NOT NULL,
  "userId" INTEGER,
  "planId" INTEGER,
  "listingModel" TEXT NOT NULL DEFAULT 'BusinessListing',
  "listingId" INTEGER,
  "listingTitle" TEXT,
  "legacyUserId" INTEGER,
  "legacyPostId" INTEGER,
  "legacyProductId" INTEGER,
  "legacyBannerId" INTEGER,
  "amount" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "currency" TEXT NOT NULL DEFAULT 'INR',
  "gateway" TEXT NOT NULL DEFAULT 'manual',
  "orderId" TEXT,
  "paymentId" TEXT,
  "status" "PaymentStatus" NOT NULL DEFAULT 'PAID',
  "legacyKey" TEXT,
  "isLegacy" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "payments_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "payments_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "payments_planId_fkey" FOREIGN KEY ("planId") REFERENCES "plans"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "payments_legacyKey_key" ON "payments"("legacyKey");
CREATE INDEX IF NOT EXISTS "payments_userId_idx" ON "payments"("userId");
CREATE INDEX IF NOT EXISTS "payments_planId_idx" ON "payments"("planId");
CREATE INDEX IF NOT EXISTS "payments_legacyPostId_idx" ON "payments"("legacyPostId");
CREATE INDEX IF NOT EXISTS "payments_legacyProductId_idx" ON "payments"("legacyProductId");
CREATE INDEX IF NOT EXISTS "payments_listingModel_listingId_idx" ON "payments"("listingModel", "listingId");
CREATE INDEX IF NOT EXISTS "payments_status_createdAt_idx" ON "payments"("status", "createdAt");

CREATE TABLE IF NOT EXISTS "job_types" (
  "id" SERIAL NOT NULL,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "isLegacy" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "job_types_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "job_types_name_key" ON "job_types"("name");
CREATE UNIQUE INDEX IF NOT EXISTS "job_types_slug_key" ON "job_types"("slug");
CREATE INDEX IF NOT EXISTS "job_types_isActive_sortOrder_idx" ON "job_types"("isActive", "sortOrder");

CREATE TABLE IF NOT EXISTS "job_periods" (
  "id" SERIAL NOT NULL,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "isLegacy" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "job_periods_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "job_periods_name_key" ON "job_periods"("name");
CREATE UNIQUE INDEX IF NOT EXISTS "job_periods_slug_key" ON "job_periods"("slug");
CREATE INDEX IF NOT EXISTS "job_periods_isActive_sortOrder_idx" ON "job_periods"("isActive", "sortOrder");
