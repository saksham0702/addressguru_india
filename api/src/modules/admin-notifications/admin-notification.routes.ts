import { Router, type Request, type Response } from "express";
import { asyncHandler } from "../../middleware/async-handler.js";
import { sendSuccess } from "../../common/utils/response.js";
import { requireAuth, requireRoles } from "../../middleware/auth.js";
import { prisma } from "../../lib/prisma.js";

export const adminNotificationRouter = Router();

adminNotificationRouter.get(
  "/badge-counts",
  requireAuth,
  requireRoles("ADMIN", "MODERATOR"),
  asyncHandler(async (_req: Request, res: Response) => {
    const [
      pendingBusinesses,
      pendingProperties,
      pendingMarketplace,
      pendingJobs,
      pendingClaims,
      pendingReviews,
      pendingReports,
      newEnquiries,
      openContacts,
      pendingApplications,
    ] = await Promise.all([
      prisma.businessListing.count({ where: { status: "PENDING", isDeleted: false } }),
      prisma.propertyListing.count({ where: { status: "PENDING", isDeleted: false } }),
      prisma.marketplaceListing.count({ where: { status: "PENDING", isDeleted: false } }),
      prisma.jobListing.count({ where: { status: "PENDING", isDeleted: false } }),
      prisma.listingClaim.count({ where: { status: { in: ["pending", "PENDING"] }, isDeleted: false } }),
      prisma.listingReview.count({ where: { status: { in: ["pending", "PENDING"] }, isDeleted: false } }),
      prisma.reportedListing.count({ where: { status: { in: ["pending", "PENDING"] }, isDeleted: false } }),
      prisma.listingEnquiry.count({
        where: {
          isDeleted: false,
          OR: [{ status: "new" }, { status: null }],
        },
      }),
      prisma.contactInquiry.count({ where: { status: "open", isDeleted: false } }),
      prisma.jobApplication.count({ where: { status: "pending", isDeleted: false } }),
    ]);

    sendSuccess(
      res,
      {
        businesses: pendingBusinesses,
        properties: pendingProperties,
        marketplace: pendingMarketplace,
        jobs: pendingJobs,
        claims: pendingClaims,
        reviews: pendingReviews,
        reports: pendingReports,
        enquiries: newEnquiries,
        contacts: openContacts,
        applications: pendingApplications,
        totalPending:
          pendingBusinesses +
          pendingProperties +
          pendingMarketplace +
          pendingJobs +
          pendingClaims +
          pendingReviews +
          pendingReports,
      },
      "Admin badge counts retrieved"
    );
  })
);
