import { Router, type Request, type Response } from "express";
import { asyncHandler } from "../../middleware/async-handler.js";
import { sendSuccess } from "../../common/utils/response.js";
import { prisma } from "../../lib/prisma.js";
import { getCached, setCached } from "../../lib/memory-cache.js";

export const bankRouter = Router();

bankRouter.get(
  "/meta",
  asyncHandler(async (_req: Request, res: Response) => {
    const cacheKey = "banks:meta";
    const cached = getCached<any>(cacheKey);
    if (cached) {
      sendSuccess(res, cached, "Bank metadata retrieved");
      return;
    }

    const [categories, types, bankCatRow] = await Promise.all([
      prisma.bankCategory.findMany({ where: { isActive: true }, orderBy: { id: "asc" } }),
      prisma.bankType.findMany({ where: { isActive: true }, orderBy: { id: "asc" } }),
      prisma.category.findFirst({ where: { slug: "banks", isDeleted: false }, select: { id: true, name: true, slug: true } }),
    ]);

    let facilities: any[] = [];
    let services: any[] = [];
    let branchCount = 0;
    if (bankCatRow) {
      const [cf, cnt] = await Promise.all([
        prisma.categoryFeature.findFirst({ where: { categoryId: bankCatRow.id, subCategoryId: null } }),
        prisma.businessListing.count({ where: { categoryId: bankCatRow.id, isDeleted: false, status: "APPROVED" } }),
      ]);
      branchCount = cnt;
      const featIds = [...(cf?.facilities || []), ...(cf?.services || [])];
      if (featIds.length > 0) {
        const feats = await prisma.feature.findMany({
          where: { id: { in: featIds }, isDeleted: false },
          select: { id: true, name: true, slug: true, type: true },
        });
        facilities = feats.filter((f) => f.type === "FACILITY");
        services = feats.filter((f) => f.type === "SERVICE");
      }
    }

    const payload = {
      category: bankCatRow,
      bankCategories: categories,
      bankTypes: types,
      facilities,
      services,
      branchCount,
    };
    setCached(cacheKey, payload, 5 * 60 * 1000);
    sendSuccess(res, payload, "Bank metadata retrieved");
  })
);
