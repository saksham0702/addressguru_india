import { Router } from "express";
import {
  listMarketplace,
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
  updateMarketplaceStepParamsSchema,
  updateMarketplaceStatusSchema,
  marketplaceSlugParamsSchema,
} from "./marketplace.schema.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { requireAuth, optionalAuth } from "../../middleware/auth.js";

export const marketplaceRouter = Router();

// ─── Static / Dashboard / Public Routes ──────────────────────────────────────
marketplaceRouter.get("/", optionalAuth, asyncHandler(listMarketplace));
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
  validateRequest({ params: marketplaceSlugParamsSchema }),
  asyncHandler(updateMarketplaceListing)
);

marketplaceRouter.put(
  "/:slug/step/:step",
  requireAuth,
  validateRequest({ params: updateMarketplaceStepParamsSchema }),
  asyncHandler(updateMarketplaceStep)
);

// ─── Status & Lifecycle ──────────────────────────────────────────────────────
marketplaceRouter.patch(
  "/:id/status",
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
