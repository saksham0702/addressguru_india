import { Router } from "express";
import {
  submitClaim,
  getClaimStatus,
  getMyClaims,
  adminListClaims,
  adminReviewClaim,
  transferOwnership,
  sendClaimVerificationMessage,
} from "./claim.controller.js";
import { validateRequest } from "../../middleware/validate-request.js";
import {
  submitClaimSchema,
  claimParamsSchema,
  reviewClaimSchema,
  transferClaimSchema,
  sendClaimMessageSchema,
} from "./claim.schema.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { optionalAuth, requireAuth, requireRoles } from "../../middleware/auth.js";
import { createRateLimiter } from "../../middleware/rate-limit.js";

export const claimRouter = Router();
const submitLimiter = createRateLimiter("submission");

// ─── Dashboard & Admin Routes (Must precede dynamic :type/:slug) ─────────────
claimRouter.get("/my-claims", requireAuth, asyncHandler(getMyClaims));

claimRouter.get(
  "/admin",
  requireAuth,
  requireRoles("ADMIN", "MODERATOR"),
  asyncHandler(adminListClaims)
);

claimRouter.patch(
  "/admin/:claimId",
  requireAuth,
  requireRoles("ADMIN", "MODERATOR"),
  validateRequest({ body: reviewClaimSchema }),
  asyncHandler(adminReviewClaim)
);

claimRouter.patch(
  "/admin/:claimId/transfer",
  requireAuth,
  requireRoles("ADMIN", "MODERATOR"),
  validateRequest({ body: transferClaimSchema }),
  asyncHandler(transferOwnership)
);

claimRouter.post(
  "/admin/:claimId/send-message",
  requireAuth,
  requireRoles("ADMIN", "MODERATOR"),
  validateRequest({ body: sendClaimMessageSchema }),
  asyncHandler(sendClaimVerificationMessage)
);

// ─── Polymorphic Listing Claim Routes ────────────────────────────────────────
claimRouter.post(
  "/:type/:slug",
  submitLimiter,
  optionalAuth,
  validateRequest({ params: claimParamsSchema, body: submitClaimSchema }),
  asyncHandler(submitClaim)
);

claimRouter.get(
  "/:type/:slug",
  optionalAuth,
  validateRequest({ params: claimParamsSchema }),
  asyncHandler(getClaimStatus)
);
