import { Router } from "express";
import {
  listMarketplace,
  listAdminMarketplace,
  getApprovedMarketplace,
  getMyMarketplace,
  getMarketplaceBySlug,
  createMarketplaceListing,
  updateMarketplaceListing,
  updateMarketplaceStep,
  updateMarketplaceStatus,
  markAsSold,
  publishMarketplace,
  unpublishMarketplace,
  deleteMarketplace,
} from "./marketplace.controller.js";
import { validateRequest } from "../../middleware/validate-request.js";
import {
  createMarketplaceListingSchema,
  updateMarketplaceListingSchema,
  updateMarketplaceStepParamsSchema,
  updateMarketplaceStatusSchema,
  marketplaceSlugParamsSchema,
} from "./marketplace.schema.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { requireAuth, optionalAuth, requireRoles } from "../../middleware/auth.js";
import { sendSuccess } from "../../common/utils/response.js";
import { prisma } from "../../lib/prisma.js";
import { getCached, setCached } from "../../lib/memory-cache.js";

export const marketplaceRouter = Router();

// ─── Static / Dashboard / Public Routes ──────────────────────────────────────
marketplaceRouter.get(
  "/meta",
  asyncHandler(async (_req, res) => {
    const cacheKey = "marketplace:meta";
    const cached = getCached<any>(cacheKey);
    if (cached) {
      sendSuccess(res, cached, "Marketplace metadata fetched successfully");
      return;
    }
    const [options, categories] = await Promise.all([
      prisma.marketplaceDropdownOption.findMany({
        where: { status: true, deletedAt: null },
        orderBy: [{ type: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
      }),
      prisma.category.findMany({
        where: { type: "MARKETPLACE", isActive: true, isDeleted: false },
        select: { id: true, name: true, slug: true, parentId: true, icon: true, color: true, sortOrder: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      }),
    ]);
    const dropdowns: Record<string, string[]> = {};
    for (const opt of options) {
      const arr = dropdowns[opt.type] ?? [];
      arr.push(opt.name);
      dropdowns[opt.type] = arr;
    }
    const payload = { dropdowns, categories };
    setCached(cacheKey, payload, 5 * 60 * 1000);
    sendSuccess(res, payload, "Marketplace metadata fetched successfully");
  })
);
marketplaceRouter.get("/", optionalAuth, asyncHandler(listMarketplace));
marketplaceRouter.get("/admin", requireAuth, requireRoles("ADMIN", "MODERATOR"), asyncHandler(listAdminMarketplace));
marketplaceRouter.get("/public/approved", asyncHandler(getApprovedMarketplace));
marketplaceRouter.get("/user/me", requireAuth, asyncHandler(getMyMarketplace));

// ─── Creation & Updation ─────────────────────────────────────────────────────
marketplaceRouter.post(
  "/",
  requireAuth,
  validateRequest({ body: createMarketplaceListingSchema }),
  asyncHandler(createMarketplaceListing)
);

marketplaceRouter.put(
  "/:slug",
  requireAuth,
  validateRequest({ params: marketplaceSlugParamsSchema, body: updateMarketplaceListingSchema }),
  asyncHandler(updateMarketplaceListing)
);

marketplaceRouter.put(
  "/:slug/step/:step",
  requireAuth,
  validateRequest({ params: updateMarketplaceStepParamsSchema, body: updateMarketplaceListingSchema }),
  asyncHandler(updateMarketplaceStep)
);

// ─── Status & Lifecycle ──────────────────────────────────────────────────────
marketplaceRouter.patch(
  "/:id/status",
  requireAuth,
  requireRoles("ADMIN", "MODERATOR"),
  validateRequest({ body: updateMarketplaceStatusSchema }),
  asyncHandler(updateMarketplaceStatus)
);

marketplaceRouter.patch(
  "/:slug/sold",
  requireAuth,
  validateRequest({ params: marketplaceSlugParamsSchema }),
  asyncHandler(markAsSold)
);

marketplaceRouter.patch(
  "/:slug/publish",
  requireAuth,
  validateRequest({ params: marketplaceSlugParamsSchema }),
  asyncHandler(publishMarketplace)
);

marketplaceRouter.patch(
  "/:slug/unpublish",
  requireAuth,
  validateRequest({ params: marketplaceSlugParamsSchema }),
  asyncHandler(unpublishMarketplace)
);

// ─── Single Item & Deletion ──────────────────────────────────────────────────
marketplaceRouter.get(
  "/:slug",
  optionalAuth,
  validateRequest({ params: marketplaceSlugParamsSchema }),
  asyncHandler(getMarketplaceBySlug)
);

marketplaceRouter.delete(
  "/:slug",
  requireAuth,
  validateRequest({ params: marketplaceSlugParamsSchema }),
  asyncHandler(deleteMarketplace)
);
