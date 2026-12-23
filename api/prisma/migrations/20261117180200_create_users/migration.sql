-- CreateEnum
CREATE TYPE "Role" AS ENUM ('USER', 'BUSINESS_OWNER', 'ADMIN', 'MODERATOR');

-- CreateEnum
CREATE TYPE "AccountStatus" AS ENUM ('ACTIVE', 'PENDING', 'SUSPENDED', 'DEACTIVATED');

-- CreateTable
CREATE TABLE "users" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "whatsappSame" BOOLEAN NOT NULL DEFAULT false,
    "passwordHash" TEXT,
    "avatar" TEXT,
    "roles" "Role"[] DEFAULT ARRAY['USER']::"Role"[],
    "permissions" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "countryCode" TEXT NOT NULL DEFAULT '+91',
    "loginType" TEXT NOT NULL DEFAULT 'standard',
    "provider" TEXT,
    "providerId" TEXT,
    "refreshTokenEncrypted" TEXT,
    "verifiedEmail" BOOLEAN NOT NULL DEFAULT false,
    "verifiedPhone" BOOLEAN NOT NULL DEFAULT false,
    "otp" TEXT,
    "otpCreatedAt" TIMESTAMP(3),
    "rememberToken" TEXT,
    "dob" TIMESTAMP(3),
    "hobbies" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "socialLinks" JSONB,
    "bio" TEXT,
    "designation" TEXT,
    "website" TEXT,
    "locationEmirate" TEXT,
    "locationArea" TEXT,
    "locationCoordinates" JSONB,
    "savedJobIds" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    "membershipType" TEXT NOT NULL DEFAULT 'free',
    "membershipExpiresAt" TIMESTAMP(3),
    "statsTotalListings" INTEGER NOT NULL DEFAULT 0,
    "statsProductListings" INTEGER NOT NULL DEFAULT 0,
    "statsMarketplaceListings" INTEGER NOT NULL DEFAULT 0,
    "statsJobsListings" INTEGER NOT NULL DEFAULT 0,
    "statsPropertiesListings" INTEGER NOT NULL DEFAULT 0,
    "statsTotalViews" INTEGER NOT NULL DEFAULT 0,
    "statsTotalCalls" INTEGER NOT NULL DEFAULT 0,
    "statsTotalLeads" INTEGER NOT NULL DEFAULT 0,
    "statsTotalReviews" INTEGER NOT NULL DEFAULT 0,
    "statsTotalWebsiteVisits" INTEGER NOT NULL DEFAULT 0,
    "statsRating" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "statsActiveListings" INTEGER NOT NULL DEFAULT 0,
    "statsSoldItems" INTEGER NOT NULL DEFAULT 0,
    "notifyEmail" BOOLEAN NOT NULL DEFAULT true,
    "notifySms" BOOLEAN NOT NULL DEFAULT true,
    "notifyPush" BOOLEAN NOT NULL DEFAULT true,
    "language" TEXT NOT NULL DEFAULT 'en',
    "lastLoginIp" TEXT,
    "lastLoginBrowser" TEXT,
    "lastSeenAt" TIMESTAMP(3),
    "lastLoginAt" TIMESTAMP(3),
    "lastLogoutAt" TIMESTAMP(3),
    "fcmToken" TEXT,
    "isOnline" BOOLEAN NOT NULL DEFAULT false,
    "registrationSource" TEXT,
    "registrationUrl" TEXT,
    "lastPage" TEXT,
    "secondLastPage" TEXT,
    "referrer" TEXT,
    "utmSource" TEXT,
    "utmMedium" TEXT,
    "utmCampaign" TEXT,
    "utmTerm" TEXT,
    "utmContent" TEXT,
    "status" "AccountStatus" NOT NULL DEFAULT 'ACTIVE',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "legacyRoleId" INTEGER,
    "categoryId" INTEGER,
    "stateId" INTEGER,
    "cityId" INTEGER,
    "createdById" INTEGER,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_social_logins" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "provider" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "email" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_social_logins_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_phone_key" ON "users"("phone");

-- CreateIndex
CREATE INDEX "users_email_idx" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_phone_idx" ON "users"("phone");

-- CreateIndex
CREATE INDEX "users_status_idx" ON "users"("status");

-- CreateIndex
CREATE INDEX "users_cityId_idx" ON "users"("cityId");

-- CreateIndex
CREATE INDEX "users_stateId_idx" ON "users"("stateId");

-- CreateIndex
CREATE INDEX "users_categoryId_idx" ON "users"("categoryId");

-- CreateIndex
CREATE INDEX "users_registrationSource_idx" ON "users"("registrationSource");

-- CreateIndex
CREATE INDEX "users_createdAt_idx" ON "users"("createdAt");

-- CreateIndex
CREATE INDEX "user_social_logins_userId_idx" ON "user_social_logins"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "user_social_logins_provider_providerId_key" ON "user_social_logins"("provider", "providerId");

-- AddForeignKey (Users -> Category)
ALTER TABLE "users" ADD CONSTRAINT "users_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey (Users -> Location State)
ALTER TABLE "users" ADD CONSTRAINT "users_stateId_fkey" FOREIGN KEY ("stateId") REFERENCES "locations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey (Users -> Location City)
ALTER TABLE "users" ADD CONSTRAINT "users_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "locations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey (Users -> Users createdBy)
ALTER TABLE "users" ADD CONSTRAINT "users_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey (UserSocialLogins -> User)
ALTER TABLE "user_social_logins" ADD CONSTRAINT "user_social_logins_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey (Locations -> User addedBy)
ALTER TABLE "locations" ADD CONSTRAINT "locations_addedById_fkey" FOREIGN KEY ("addedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
