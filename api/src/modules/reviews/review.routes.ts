import { Router } from "express";
import {
  submitReview,
  getListingReviews,
  getMyReviews,
  getMyReviewsStats,
  adminListReviews,
  updateReviewStatus,
  deleteReview,
} from "./review.controller.js";
import { validateRequest } from "../../middleware/validate-request.js";
import {
  submitReviewSchema,
  reviewParamsSchema,
  updateReviewStatusSchema,
} from "./review.schema.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { optionalAuth, requireAuth, requireRoles } from "../../middleware/auth.js";
import { createRateLimiter } from "../../middleware/rate-limit.js";

export const reviewRouter = Router();
const submitLimiter = createRateLimiter("submission");

// ─── Dashboard & Moderation / Admin Routes (Must precede :type/:slug) ───────
reviewRouter.get("/my-reviews", requireAuth, asyncHandler(getMyReviews));
reviewRouter.get("/my-reviews/stats", requireAuth, asyncHandler(getMyReviewsStats));

reviewRouter.get(
  "/admin",
  requireAuth,
  requireRoles("ADMIN", "MODERATOR"),
  asyncHandler(adminListReviews)
);
reviewRouter.get(
  "/",
  requireAuth,
  requireRoles("ADMIN", "MODERATOR"),
  asyncHandler(adminListReviews)
);

reviewRouter.patch(
  "/:reviewId/status",
  requireAuth,
  requireRoles("ADMIN", "MODERATOR"),
  validateRequest({ body: updateReviewStatusSchema }),
  asyncHandler(updateReviewStatus)
);

reviewRouter.delete(
  "/:reviewId",
  requireAuth,
  requireRoles("ADMIN", "MODERATOR"),
  asyncHandler(deleteReview)
);

// ─── Polymorphic Listing Review Routes ───────────────────────────────────────
reviewRouter.post(
  "/:type/:slug",
  submitLimiter,
  optionalAuth,
  validateRequest({ params: reviewParamsSchema, body: submitReviewSchema }),
  asyncHandler(submitReview)
);

reviewRouter.get(
  "/:type/:slug",
  validateRequest({ params: reviewParamsSchema }),
  asyncHandler(getListingReviews)
);
