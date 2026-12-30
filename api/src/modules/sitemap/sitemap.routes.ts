import { Router, type Request, type Response } from "express";
import { asyncHandler } from "../../middleware/async-handler.js";
import { sendSuccess } from "../../common/utils/response.js";
import { prisma } from "../../lib/prisma.js";
import {
  BUSINESS_HAS_MEDIA_WHERE,
  HAS_IMAGES_WHERE,
  JOB_HAS_MEDIA_WHERE,
} from "../../common/utils/plan-access.js";

export const sitemapRouter = Router();

sitemapRouter.get(
  "/summary",
  asyncHandler(async (_req: Request, res: Response) => {
    const [businesses, properties, marketplace, jobs, categories, locations] = await Promise.all([
      prisma.businessListing.count({ where: { status: "APPROVED", isPublished: true, isDeleted: false, AND: [BUSINESS_HAS_MEDIA_WHERE] } }),
      prisma.propertyListing.count({ where: { status: "APPROVED", isPublished: true, isDeleted: false, AND: [HAS_IMAGES_WHERE] } }),
      prisma.marketplaceListing.count({ where: { status: "APPROVED", isPublished: true, isDeleted: false, AND: [HAS_IMAGES_WHERE] } }),
      prisma.jobListing.count({ where: { status: "APPROVED", isPublished: true, isDeleted: false, AND: [JOB_HAS_MEDIA_WHERE] } }),
      prisma.category.count({ where: { isDeleted: false } }),
      prisma.location.count({ where: { deletedAt: null, type: "CITY" } }),
    ]);

    sendSuccess(
      res,
      { businesses, properties, marketplace, jobs, categories, locations },
      "Sitemap summary retrieved"
    );
  })
);

sitemapRouter.get(
  "/:type",
  asyncHandler(async (req: Request, res: Response) => {
    const type = String(req.params["type"] || "").toLowerCase();
    const page = Math.max(1, Number(req.query["page"]) || 1);
    const limit = Math.min(5000, Math.max(1, Number(req.query["limit"]) || 1000));
    const skip = (page - 1) * limit;

    let items: Array<{ slug: string; updatedAt: Date }> = [];
    if (type === "businesses") {
      items = await prisma.businessListing.findMany({
        where: { status: "APPROVED", isPublished: true, isDeleted: false, AND: [BUSINESS_HAS_MEDIA_WHERE] },
        select: { slug: true, updatedAt: true },
        skip,
        take: limit,
        orderBy: { updatedAt: "desc" },
      });
    } else if (type === "properties") {
      items = await prisma.propertyListing.findMany({
        where: { status: "APPROVED", isPublished: true, isDeleted: false, AND: [HAS_IMAGES_WHERE] },
        select: { slug: true, updatedAt: true },
        skip,
        take: limit,
        orderBy: { updatedAt: "desc" },
      });
    } else if (type === "marketplace") {
      items = await prisma.marketplaceListing.findMany({
        where: { status: "APPROVED", isPublished: true, isDeleted: false, AND: [HAS_IMAGES_WHERE] },
        select: { slug: true, updatedAt: true },
        skip,
        take: limit,
        orderBy: { updatedAt: "desc" },
      });
    } else if (type === "jobs") {
      items = await prisma.jobListing.findMany({
        where: { status: "APPROVED", isPublished: true, isDeleted: false, AND: [JOB_HAS_MEDIA_WHERE] },
        select: { slug: true, updatedAt: true },
        skip,
        take: limit,
        orderBy: { updatedAt: "desc" },
      });
    } else if (type === "categories") {
      items = await prisma.category.findMany({
        where: { isDeleted: false },
        select: { slug: true, updatedAt: true },
        skip,
        take: limit,
      });
    }

    sendSuccess(res, { type, page, limit, items }, "Sitemap entries retrieved");
  })
);
