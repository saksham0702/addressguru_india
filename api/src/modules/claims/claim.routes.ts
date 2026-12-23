import { Router } from "express";
import {
  submitClaim,
  getClaimStatus,
  getMyClaims,
  adminListClaims,
  adminReviewClaim,
  transferOwnership,
} from "./claim.controller.js";
import { validateRequest } from "../../middleware/validate-request.js";
import {
  submitClaimSchema,
  claimParamsSchema,
  reviewClaimSchema,
} from "./claim.schema.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { optionalAuth } from "../../middleware/auth.js";

export const claimRouter = Router();

// ─── Dashboard & Admin Routes (Must precede dynamic :type/:slug) ─────────────
claimRouter.get("/my-claims", optionalAuth, asyncHandler(getMyClaims));
claimRouter.get("/admin", optionalAuth, asyncHandler(adminListClaims));

claimRouter.patch(
  "/admin/:claimId",
  validateRequest({ body: reviewClaimSchema }),
  asyncHandler(adminReviewClaim)
);

claimRouter.patch(
  "/admin/:claimId/transfer",
  asyncHandler(transferOwnership)
);

// ─── Polymorphic Listing Claim Routes ────────────────────────────────────────
claimRouter.post(
  "/:type/:slug",
  validateRequest({ params: claimParamsSchema, body: submitClaimSchema }),
  asyncHandler(submitClaim)
);

claimRouter.get(
  "/:type/:slug",
  validateRequest({ params: claimParamsSchema }),
  asyncHandler(getClaimStatus)
);
