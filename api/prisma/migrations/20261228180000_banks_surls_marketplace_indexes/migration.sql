-- Additive migration: banks, marketplace dropdowns, legacy SEO URLs (surls),
-- insight_ip daily summary, and high-impact performance indexes.
-- Safe to run repeatedly on populated databases (IF NOT EXISTS everywhere).

CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- ============================================================================
-- 1. BANKS TAXONOMY & 1:1 DETAILS (linked to business_listings)
-- ============================================================================
CREATE TABLE IF NOT EXISTS "bank_categories" (
  "id" SERIAL NOT NULL,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "legacyId" INTEGER,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "bank_categories_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "bank_categories_slug_key" ON "bank_categories"("slug");
CREATE UNIQUE INDEX IF NOT EXISTS "bank_categories_legacyId_key" ON "bank_categories"("legacyId");

CREATE TABLE IF NOT EXISTS "bank_types" (
  "id" SERIAL NOT NULL,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "legacyId" INTEGER,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "bank_types_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "bank_types_slug_key" ON "bank_types"("slug");
CREATE UNIQUE INDEX IF NOT EXISTS "bank_types_legacyId_key" ON "bank_types"("legacyId");

CREATE TABLE IF NOT EXISTS "bank_details" (
  "id" SERIAL NOT NULL,
  "businessListingId" INTEGER NOT NULL,
  "legacyBankId" INTEGER,
  "bankCategoryId" INTEGER,
  "bankTypeId" INTEGER,
  "bankName" TEXT,
  "branchName" TEXT,
  "branchCode" TEXT,
  "ifsc" TEXT,
  "micr" TEXT,
  "pincode" TEXT,
  "metaDesc" TEXT,
  "estDate" TIMESTAMP(3),
  "isLegacy" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "bank_details_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "bank_details_businessListingId_fkey" FOREIGN KEY ("businessListingId") REFERENCES "business_listings"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "bank_details_bankCategoryId_fkey" FOREIGN KEY ("bankCategoryId") REFERENCES "bank_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "bank_details_bankTypeId_fkey" FOREIGN KEY ("bankTypeId") REFERENCES "bank_types"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "bank_details_businessListingId_key" ON "bank_details"("businessListingId");
CREATE UNIQUE INDEX IF NOT EXISTS "bank_details_legacyBankId_key" ON "bank_details"("legacyBankId");
CREATE INDEX IF NOT EXISTS "bank_details_bankCategoryId_idx" ON "bank_details"("bankCategoryId");
CREATE INDEX IF NOT EXISTS "bank_details_bankTypeId_idx" ON "bank_details"("bankTypeId");
CREATE INDEX IF NOT EXISTS "bank_details_ifsc_idx" ON "bank_details"("ifsc");

-- ============================================================================
-- 2. MARKETPLACE DROPDOWN OPTIONS
-- ============================================================================
CREATE TABLE IF NOT EXISTS "marketplace_dropdown_options" (
  "id" SERIAL NOT NULL,
  "type" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "status" BOOLEAN NOT NULL DEFAULT true,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "isLegacy" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "deletedAt" TIMESTAMP(3),
  CONSTRAINT "marketplace_dropdown_options_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "marketplace_dropdown_options_type_name_key" ON "marketplace_dropdown_options"("type", "name");
CREATE INDEX IF NOT EXISTS "marketplace_dropdown_options_type_status_idx" ON "marketplace_dropdown_options"("type", "status");

-- ============================================================================
-- 3. LEGACY INDEXED SEO URLS (surls)
-- ============================================================================
CREATE TABLE IF NOT EXISTS "seo_urls" (
  "id" SERIAL NOT NULL,
  "url" TEXT NOT NULL,
  "normalizedPath" TEXT NOT NULL,
  "status" BOOLEAN NOT NULL DEFAULT false,
  "legacyCategoryId" INTEGER,
  "categoryId" INTEGER,
  "cityName" TEXT,
  "citySlug" TEXT,
  "cityId" INTEGER,
  "locality" TEXT,
  "limitCount" INTEGER,
  "pattern" TEXT,
  "isValid" BOOLEAN NOT NULL DEFAULT true,
  "isLegacy" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "seo_urls_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "seo_urls_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "seo_urls_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "locations"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "seo_urls_url_key" ON "seo_urls"("url");
CREATE INDEX IF NOT EXISTS "seo_urls_normalizedPath_idx" ON "seo_urls"("normalizedPath");
CREATE INDEX IF NOT EXISTS "seo_urls_status_isValid_idx" ON "seo_urls"("status", "isValid");
CREATE INDEX IF NOT EXISTS "seo_urls_categoryId_cityId_idx" ON "seo_urls"("categoryId", "cityId");

-- ============================================================================
-- 4. INSIGHT IP DAILY SUMMARY (aggregated from 2.25M raw legacy insight_ip rows)
-- ============================================================================
CREATE TABLE IF NOT EXISTS "insight_ip_daily_summary" (
  "id" SERIAL NOT NULL,
  "date" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "insightType" TEXT NOT NULL DEFAULT 'UNKNOWN',
  "totalHits" INTEGER NOT NULL DEFAULT 0,
  "uniqueIps" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "insight_ip_daily_summary_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "insight_ip_daily_summary_date_type_insightType_key" ON "insight_ip_daily_summary"("date", "type", "insightType");
CREATE INDEX IF NOT EXISTS "insight_ip_daily_summary_date_idx" ON "insight_ip_daily_summary"("date");
CREATE INDEX IF NOT EXISTS "insight_ip_daily_summary_type_insightType_idx" ON "insight_ip_daily_summary"("type", "insightType");

-- ============================================================================
-- 5. HIGH-IMPACT PERFORMANCE INDEXES
-- ============================================================================
CREATE INDEX IF NOT EXISTS "business_listings_paid_createdAt_idx" ON "business_listings"("paid", "createdAt" DESC);
CREATE INDEX IF NOT EXISTS "business_listings_paid_views_createdAt_idx" ON "business_listings"("paid", "views" DESC, "createdAt" DESC);
CREATE INDEX IF NOT EXISTS "business_listings_createdAt_idx" ON "business_listings"("createdAt" DESC);
CREATE INDEX IF NOT EXISTS "business_listings_createdById_isDeleted_idx" ON "business_listings"("createdById", "isDeleted");
CREATE INDEX IF NOT EXISTS "business_listings_legacyPostId_idx" ON "business_listings"("legacyPostId");
CREATE INDEX IF NOT EXISTS "business_listings_updatedAt_idx" ON "business_listings"("updatedAt" DESC);
CREATE INDEX IF NOT EXISTS "business_listings_views_idx" ON "business_listings"("views" DESC);
CREATE INDEX IF NOT EXISTS "business_listings_planId_idx" ON "business_listings"("planId");
CREATE INDEX IF NOT EXISTS "business_listings_subCategoryId_idx" ON "business_listings"("subCategoryId");
CREATE INDEX IF NOT EXISTS "business_listings_ifsc_idx" ON "business_listings"("ifsc");
CREATE INDEX IF NOT EXISTS "business_listings_public_list_idx" ON "business_listings"("isDeleted", "status", "isPublished", "paid", "createdAt" DESC);
CREATE INDEX IF NOT EXISTS "business_listings_facilities_gin" ON "business_listings" USING GIN ("facilities");
CREATE INDEX IF NOT EXISTS "business_listings_services_gin" ON "business_listings" USING GIN ("services");
CREATE INDEX IF NOT EXISTS "business_listings_courses_gin" ON "business_listings" USING GIN ("courses");
CREATE INDEX IF NOT EXISTS "business_listings_paymentModes_gin" ON "business_listings" USING GIN ("paymentModes");
CREATE INDEX IF NOT EXISTS "business_listings_name_trgm_idx" ON "business_listings" USING GIN ("businessName" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "business_listings_locality_trgm_idx" ON "business_listings" USING GIN ("locality" gin_trgm_ops);

CREATE INDEX IF NOT EXISTS "property_listings_createdById_isDeleted_idx" ON "property_listings"("createdById", "isDeleted");
CREATE INDEX IF NOT EXISTS "property_listings_paid_isFeatured_createdAt_idx" ON "property_listings"("paid", "isFeatured", "createdAt" DESC);
CREATE INDEX IF NOT EXISTS "property_listings_updatedAt_idx" ON "property_listings"("updatedAt" DESC);
CREATE INDEX IF NOT EXISTS "property_listings_public_list_idx" ON "property_listings"("isDeleted", "status", "isPublished", "createdAt" DESC);
CREATE INDEX IF NOT EXISTS "property_listings_paymentModes_gin" ON "property_listings" USING GIN ("paymentModes");
CREATE INDEX IF NOT EXISTS "property_listings_title_trgm_idx" ON "property_listings" USING GIN ("title" gin_trgm_ops);

CREATE INDEX IF NOT EXISTS "marketplace_listings_createdById_isDeleted_idx" ON "marketplace_listings"("createdById", "isDeleted");
CREATE INDEX IF NOT EXISTS "marketplace_listings_paid_isFeatured_createdAt_idx" ON "marketplace_listings"("paid", "isFeatured", "createdAt" DESC);
CREATE INDEX IF NOT EXISTS "marketplace_listings_updatedAt_idx" ON "marketplace_listings"("updatedAt" DESC);
CREATE INDEX IF NOT EXISTS "marketplace_listings_public_list_idx" ON "marketplace_listings"("isDeleted", "status", "isPublished", "createdAt" DESC);
CREATE INDEX IF NOT EXISTS "marketplace_listings_title_trgm_idx" ON "marketplace_listings" USING GIN ("title" gin_trgm_ops);

CREATE INDEX IF NOT EXISTS "job_listings_createdById_isDeleted_idx" ON "job_listings"("createdById", "isDeleted");
CREATE INDEX IF NOT EXISTS "job_listings_paid_isFeatured_createdAt_idx" ON "job_listings"("paid", "isFeatured", "createdAt" DESC);
CREATE INDEX IF NOT EXISTS "job_listings_updatedAt_idx" ON "job_listings"("updatedAt" DESC);
CREATE INDEX IF NOT EXISTS "job_listings_views_idx" ON "job_listings"("views" DESC);
CREATE INDEX IF NOT EXISTS "job_listings_title_trgm_idx" ON "job_listings" USING GIN ("title" gin_trgm_ops);

CREATE INDEX IF NOT EXISTS "listing_stats_model_type_createdAt_idx" ON "listing_stats"("listingModel", "type", "createdAt");
CREATE INDEX IF NOT EXISTS "listing_enquiries_model_listingId_isDeleted_idx" ON "listing_enquiries"("listingModel", "listingId", "isDeleted");
CREATE INDEX IF NOT EXISTS "listing_reviews_lookup_idx" ON "listing_reviews"("listingId", "listingModel", "status", "isDeleted");
CREATE INDEX IF NOT EXISTS "listing_reviews_status_deleted_created_idx" ON "listing_reviews"("status", "isDeleted", "createdAt" DESC);
CREATE INDEX IF NOT EXISTS "locations_type_status_deletedAt_idx" ON "locations"("type", "status", "deletedAt");
CREATE INDEX IF NOT EXISTS "categories_deleted_active_idx" ON "categories"("isDeleted", "isActive", "deletedAt");
CREATE INDEX IF NOT EXISTS "users_deletedAt_idx" ON "users"("deletedAt");
CREATE INDEX IF NOT EXISTS "users_statsTotalListings_idx" ON "users"("statsTotalListings" DESC);
