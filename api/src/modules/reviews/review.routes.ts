import { Router } from "express";
import {
  submitReview,
  getListingReviews,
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
import { optionalAuth, requireAuth } from "../../middleware/auth.js";

export const reviewRouter = Router();

// ─── Moderation / Admin Routes (Must precede dynamic :type/:slug) ────────────
reviewRouter.get("/admin", optionalAuth, asyncHandler(adminListReviews));
reviewRouter.get("/", optionalAuth, asyncHandler(adminListReviews));

reviewRouter.patch(
  "/:reviewId/status",
  requireAuth,
  validateRequest({ body: updateReviewStatusSchema }),
  asyncHandler(updateReviewStatus)
);

reviewRouter.delete("/:reviewId", requireAuth, asyncHandler(deleteReview));

// ─── Polymorphic Listing Review Routes ───────────────────────────────────────
reviewRouter.post(
  "/:type/:slug",
  validateRequest({ params: reviewParamsSchema, body: submitReviewSchema }),
  asyncHandler(submitReview)
);

reviewRouter.get(
  "/:type/:slug",
  validateRequest({ params: reviewParamsSchema }),
  asyncHandler(getListingReviews)
);
