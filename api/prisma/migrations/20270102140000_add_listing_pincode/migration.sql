-- Additive non-destructive migration: store optional 6-digit postal PIN code on all 4 listing modules
ALTER TABLE "business_listings" ADD COLUMN IF NOT EXISTS "pincode" TEXT;
ALTER TABLE "job_listings" ADD COLUMN IF NOT EXISTS "pincode" TEXT;
ALTER TABLE "property_listings" ADD COLUMN IF NOT EXISTS "pincode" TEXT;
ALTER TABLE "marketplace_listings" ADD COLUMN IF NOT EXISTS "pincode" TEXT;
