import type { Request, Response } from "express";
import { statService } from "./stat.service.js";
import { sendSuccess } from "../../common/utils/response.js";
import { getRequiredUserId, hasAdminRole } from "../../common/utils/listing-auth.js";
import { prisma } from "../../lib/prisma.js";
import type { RecordStatInput } from "./stat.types.js";

let liveCountsCache: {
  at: number;
  data: {
    totalLiveAds: number;
    businesses: number;
    jobs: number;
    properties: number;
    marketplace: number;
  };
} | null = null;

const LIVE_COUNTS_TTL_MS = 5 * 60 * 1000;

export async function getPublicLiveCounts(_req: Request, res: Response): Promise<void> {
  const now = Date.now();
  if (liveCountsCache && now - liveCountsCache.at < LIVE_COUNTS_TTL_MS) {
    res.setHeader("Cache-Control", "public, max-age=300, stale-while-revalidate=600");
    sendSuccess(res, liveCountsCache.data, "Live listing counts retrieved successfully");
    return;
  }

  const [businesses, jobs, properties, marketplace] = await Promise.all([
    prisma.businessListing.count({ where: { isDeleted: false, status: "APPROVED", isPublished: true } }),
    prisma.jobListing.count({ where: { isDeleted: false, status: "APPROVED", isPublished: true } }),
    prisma.propertyListing.count({ where: { isDeleted: false, status: "APPROVED", isPublished: true } }),
    prisma.marketplaceListing.count({ where: { isDeleted: false, status: "APPROVED", isPublished: true } }),
  ]);

  const data = {
    totalLiveAds: businesses + jobs + properties + marketplace,
    businesses,
    jobs,
    properties,
    marketplace,
  };
  liveCountsCache = { at: now, data };
  res.setHeader("Cache-Control", "public, max-age=300, stale-while-revalidate=600");
  sendSuccess(res, data, "Live listing counts retrieved successfully");
}

export async function getMyOverviewStats(req: Request, res: Response): Promise<void> {
  const userId = getRequiredUserId(req);
  const data = await statService.getUserOverview(userId);
  sendSuccess(res, data, "Dashboard overview stats retrieved successfully");
}

export async function getAdminOverviewCounts(_req: Request, res: Response): Promise<void> {
  const [
    bizTotal,
    bizPending,
    bizApproved,
    bizRejected,
    propTotal,
    propPending,
    propApproved,
    propRejected,
    mktTotal,
    mktPending,
    mktApproved,
    mktRejected,
    jobTotal,
    jobPending,
    jobApproved,
    jobRejected,
    usersTotal,
    claimsPending,
    reviewsTotal,
    reviewsPending,
    enquiriesTotal,
    reportsPending,
    applicationsTotal,
    plansTotal,
    paymentsTotal,
    bizAgg,
    propAgg,
    mktAgg,
    jobAgg,
  ] = await Promise.all([
    prisma.businessListing.count({ where: { isDeleted: false } }),
    prisma.businessListing.count({ where: { isDeleted: false, status: "PENDING" } }),
    prisma.businessListing.count({ where: { isDeleted: false, status: "APPROVED" } }),
    prisma.businessListing.count({ where: { isDeleted: false, status: "REJECTED" } }),
    prisma.propertyListing.count({ where: { isDeleted: false } }),
    prisma.propertyListing.count({ where: { isDeleted: false, status: "PENDING" } }),
    prisma.propertyListing.count({ where: { isDeleted: false, status: "APPROVED" } }),
    prisma.propertyListing.count({ where: { isDeleted: false, status: "REJECTED" } }),
    prisma.marketplaceListing.count({ where: { isDeleted: false } }),
    prisma.marketplaceListing.count({ where: { isDeleted: false, status: "PENDING" } }),
    prisma.marketplaceListing.count({ where: { isDeleted: false, status: "APPROVED" } }),
    prisma.marketplaceListing.count({ where: { isDeleted: false, status: "REJECTED" } }),
    prisma.jobListing.count({ where: { isDeleted: false } }),
    prisma.jobListing.count({ where: { isDeleted: false, status: "PENDING" } }),
    prisma.jobListing.count({ where: { isDeleted: false, status: "APPROVED" } }),
    prisma.jobListing.count({ where: { isDeleted: false, status: "REJECTED" } }),
    prisma.user.count({ where: { deletedAt: null } }),
    prisma.listingClaim.count({ where: { isDeleted: false, status: "pending" } }),
    prisma.listingReview.count({ where: { isDeleted: false } }),
    prisma.listingReview.count({ where: { isDeleted: false, status: "pending" } }),
    prisma.listingEnquiry.count({ where: { isDeleted: false } }),
    prisma.reportedListing.count({ where: { isDeleted: false, status: "pending" } }),
    prisma.jobApplication.count({ where: { isDeleted: false } }),
    prisma.plan.count({ where: { isActive: true } }),
    prisma.payment.count(),
    prisma.businessListing.aggregate({
      where: { isDeleted: false },
      _sum: { views: true, callCount: true, whatsappCount: true, websiteVisitCount: true },
    }),
    prisma.propertyListing.aggregate({
      where: { isDeleted: false },
      _sum: { views: true, callCount: true, whatsappCount: true, websiteVisitCount: true },
    }),
    prisma.marketplaceListing.aggregate({
      where: { isDeleted: false },
      _sum: { views: true, callCount: true, whatsappCount: true, websiteVisitCount: true },
    }),
    prisma.jobListing.aggregate({
      where: { isDeleted: false },
      _sum: { views: true, callCount: true, whatsappCount: true, websiteVisitCount: true },
    }),
  ]);

  const num = (v: unknown) => Number(v ?? 0);
  sendSuccess(
    res,
    {
      businesses: { total: bizTotal, pending: bizPending, approved: bizApproved, rejected: bizRejected },
      properties: { total: propTotal, pending: propPending, approved: propApproved, rejected: propRejected },
      marketplace: { total: mktTotal, pending: mktPending, approved: mktApproved, rejected: mktRejected },
      jobs: { total: jobTotal, pending: jobPending, approved: jobApproved, rejected: jobRejected },
      users: usersTotal,
      claimsPending,
      reviews: reviewsTotal,
      reviewsPending,
      enquiries: enquiriesTotal,
      applicationsTotal,
      reportsPending,
      plans: plansTotal,
      payments: paymentsTotal,
      totalViews: num(bizAgg._sum.views) + num(propAgg._sum.views) + num(mktAgg._sum.views) + num(jobAgg._sum.views),
      totalCalls: num(bizAgg._sum.callCount) + num(propAgg._sum.callCount) + num(mktAgg._sum.callCount) + num(jobAgg._sum.callCount),
      totalWhatsapp: num(bizAgg._sum.whatsappCount) + num(propAgg._sum.whatsappCount) + num(mktAgg._sum.whatsappCount) + num(jobAgg._sum.whatsappCount),
      totalWebsiteVisits:
        num(bizAgg._sum.websiteVisitCount) +
        num(propAgg._sum.websiteVisitCount) +
        num(mktAgg._sum.websiteVisitCount) +
        num(jobAgg._sum.websiteVisitCount),
    },
    "Admin overview counts retrieved successfully"
  );
}

export async function recordStatEvent(req: Request, res: Response): Promise<void> {
  const type = req.params["type"] as string;
  const slug = req.params["slug"] as string;
  const { eventType } = req.body;
  const userId = req.user?.id ? Number(req.user.id) : null;

  const result = await statService.recordEvent(type, slug, {
    listingType: type,
    listingSlug: slug,
    eventType,
    userId,
    ipAddress: req.ip,
    userAgent: req.headers["user-agent"],
  } as RecordStatInput);

  sendSuccess(res, { id: result.id, type: result.type }, "Stat event recorded successfully", 201);
}

export async function getListingStats(req: Request, res: Response): Promise<void> {
  const type = req.params["type"] as string;
  const slug = req.params["slug"] as string;
  const requesterId = getRequiredUserId(req);
  const dateFrom = req.query["dateFrom"] as string | undefined;
  const dateTo = req.query["dateTo"] as string | undefined;

  const data = await statService.getListingStats(
    type,
    slug,
    requesterId,
    hasAdminRole(req),
    dateFrom,
    dateTo
  );
  sendSuccess(res, data, "Listing stats retrieved successfully");
}

export async function getCategoryListingCounts(req: Request, res: Response): Promise<void> {
  const type = (req.query["type"] as string) || "business";
  const data = await statService.getCategoryListingCounts(type);
  sendSuccess(res, data, "Category listing counts retrieved successfully");
}

export async function getAdminModuleTracking(req: Request, res: Response): Promise<void> {
  const moduleType = (req.query["module"] as string) || "business";
  const categoryIdRaw = req.query["categoryId"] as string | undefined;
  const cityIdRaw = req.query["cityId"] as string | undefined;
  const search = (req.query["search"] as string) || "";
  const sortBy = (req.query["sortBy"] as string) || "views";
  const activity = (req.query["activity"] as string) || "";
  const minViewsRaw = req.query["minViews"] as string | undefined;
  const dateFrom = (req.query["dateFrom"] as string) || undefined;
  const dateTo = (req.query["dateTo"] as string) || undefined;
  const page = Number(req.query["page"] || 1);
  const limit = Number(req.query["limit"] || 20);

  const data = await statService.getAdminModuleTracking({
    module: moduleType,
    categoryId: categoryIdRaw ? Number(categoryIdRaw) : undefined,
    cityId: cityIdRaw ? Number(cityIdRaw) : undefined,
    search,
    sortBy,
    activity,
    minViews: minViewsRaw !== undefined && minViewsRaw !== "" ? Number(minViewsRaw) : undefined,
    dateFrom,
    dateTo,
    page,
    limit,
  });

  sendSuccess(res, data, "Module tracking stats retrieved successfully");
}
