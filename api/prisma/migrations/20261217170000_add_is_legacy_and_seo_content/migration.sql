-- Add isLegacy flag (false = new platform data, true = migrated legacy SQL data)
-- Add legacyPhone and legacyVerifyCode on users
-- Create category_seo_contents table for city-wise category SEO & FAQs

ALTER TABLE "users"
  ADD COLUMN IF NOT EXISTS "isLegacy" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "legacyPhone" TEXT,
  ADD COLUMN IF NOT EXISTS "legacyVerifyCode" TEXT;

ALTER TABLE "categories"
  ADD COLUMN IF NOT EXISTS "isLegacy" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "locations"
  ADD COLUMN IF NOT EXISTS "isLegacy" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "features"
  ADD COLUMN IF NOT EXISTS "isLegacy" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "plans"
  ADD COLUMN IF NOT EXISTS "isLegacy" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "business_listings"
  ADD COLUMN IF NOT EXISTS "isLegacy" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "legacyPostId" INTEGER;

ALTER TABLE "job_listings"
  ADD COLUMN IF NOT EXISTS "isLegacy" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "property_listings"
  ADD COLUMN IF NOT EXISTS "isLegacy" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "marketplace_listings"
  ADD COLUMN IF NOT EXISTS "isLegacy" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "blog_categories"
  ADD COLUMN IF NOT EXISTS "isLegacy" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "blogs"
  ADD COLUMN IF NOT EXISTS "isLegacy" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS "category_seo_contents" (
  "id" SERIAL NOT NULL,
  "categoryId" INTEGER NOT NULL,
  "cityId" INTEGER NOT NULL,
  "heading" TEXT NOT NULL DEFAULT '',
  "contentHtml" TEXT NOT NULL DEFAULT '',
  "pricingContent" TEXT NOT NULL DEFAULT '',
  "faqs" JSONB NOT NULL DEFAULT '[]',
  "isDeleted" BOOLEAN NOT NULL DEFAULT false,
  "isLegacy" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "category_seo_contents_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "category_seo_contents_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "category_seo_contents_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "locations"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "category_seo_contents_categoryId_cityId_key" ON "category_seo_contents"("categoryId", "cityId");
CREATE INDEX IF NOT EXISTS "category_seo_contents_categoryId_idx" ON "category_seo_contents"("categoryId");
CREATE INDEX IF NOT EXISTS "category_seo_contents_cityId_idx" ON "category_seo_contents"("cityId");
