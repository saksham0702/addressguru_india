import { Router } from "express";
import {
  recordStatEvent,
  getListingStats,
  getCategoryListingCounts,
  getAdminModuleTracking,
  getAdminOverviewCounts,
  getPublicLiveCounts,
} from "./stat.controller.js";
import { validateRequest } from "../../middleware/validate-request.js";
import { requireAuth, requireRoles } from "../../middleware/auth.js";
import { recordStatSchema, statParamsSchema } from "./stat.schema.js";
import { asyncHandler } from "../../middleware/async-handler.js";

export const statRouter = Router();

// ─── Public Cached Live Counts (Footer & Stats) ──────────────────────────────
statRouter.get("/public/live-counts", asyncHandler(getPublicLiveCounts));

// ─── Admin Overview & Module Tracking Analytics ─────────────────────────────
statRouter.get(
  "/admin/overview",
  requireAuth,
  requireRoles("ADMIN", "MODERATOR"),
  asyncHandler(getAdminOverviewCounts)
);

statRouter.get(
  "/category-counts",
  requireAuth,
  requireRoles("ADMIN", "MODERATOR"),
  asyncHandler(getCategoryListingCounts)
);

statRouter.get(
  "/admin/module-tracking",
  requireAuth,
  requireRoles("ADMIN", "MODERATOR"),
  asyncHandler(getAdminModuleTracking)
);

// ─── Polymorphic Listing Analytics & Events ─────────────────────────────────
statRouter.post(
  "/:type/:slug",
  validateRequest({ params: statParamsSchema, body: recordStatSchema }),
  asyncHandler(recordStatEvent)
);

statRouter.get(
  "/:type/:slug",
  validateRequest({ params: statParamsSchema }),
  asyncHandler(getListingStats)
);
