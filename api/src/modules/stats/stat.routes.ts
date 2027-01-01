import { Router } from "express";
import {
  recordStatEvent,
  getListingStats,
  getMyOverviewStats,
  getCategoryListingCounts,
  getAdminModuleTracking,
  getAdminOverviewCounts,
  getPublicLiveCounts,
} from "./stat.controller.js";
import { validateRequest } from "../../middleware/validate-request.js";
import { optionalAuth, requireAuth, requireRoles } from "../../middleware/auth.js";
import { createRateLimiter } from "../../middleware/rate-limit.js";
import { recordStatSchema, statParamsSchema } from "./stat.schema.js";
import { asyncHandler } from "../../middleware/async-handler.js";

export const statRouter = Router();
const trackLimiter = createRateLimiter("submission");

// ─── Public Cached Live Counts (Footer & Stats) ──────────────────────────────
statRouter.get("/public/live-counts", asyncHandler(getPublicLiveCounts));

// ─── User Dashboard Overview (All 4 modules + 7-day trend) ───────────────────
statRouter.get("/my-overview", requireAuth, asyncHandler(getMyOverviewStats));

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
  trackLimiter,
  optionalAuth,
  validateRequest({ params: statParamsSchema, body: recordStatSchema }),
  asyncHandler(recordStatEvent)
);

statRouter.get(
  "/:type/:slug",
  requireAuth,
  validateRequest({ params: statParamsSchema }),
  asyncHandler(getListingStats)
);
