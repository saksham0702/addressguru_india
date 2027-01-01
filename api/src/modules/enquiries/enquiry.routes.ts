import { Router } from "express";
import {
  sendEnquiry,
  getMyLeads,
  getMyLeadsStats,
  getListingEnquiries,
  getAdminEnquiries,
  updateEnquiryStatus,
} from "./enquiry.controller.js";
import { validateRequest } from "../../middleware/validate-request.js";
import {
  sendEnquirySchema,
  enquiryParamsSchema,
  updateEnquiryStatusSchema,
} from "./enquiry.schema.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { optionalAuth, requireAuth, requireRoles } from "../../middleware/auth.js";
import { createRateLimiter } from "../../middleware/rate-limit.js";

export const enquiryRouter = Router();
const submitLimiter = createRateLimiter("submission");

// ─── Dashboard & Admin Routes (Must precede dynamic :type/:slug) ─────────────
enquiryRouter.get("/my-leads", requireAuth, asyncHandler(getMyLeads));
enquiryRouter.get("/my-leads/stats", requireAuth, asyncHandler(getMyLeadsStats));

enquiryRouter.get(
  "/admin",
  requireAuth,
  requireRoles("ADMIN", "MODERATOR"),
  asyncHandler(getAdminEnquiries)
);

// ─── Status Update (Owner or Admin/Mod) ──────────────────────────────────────
enquiryRouter.patch(
  "/:enquiryId/status",
  requireAuth,
  validateRequest({ body: updateEnquiryStatusSchema }),
  asyncHandler(updateEnquiryStatus)
);

// ─── Polymorphic Listing Enquiry Routes ──────────────────────────────────────
enquiryRouter.post(
  "/:type/:slug",
  submitLimiter,
  optionalAuth,
  validateRequest({ params: enquiryParamsSchema, body: sendEnquirySchema }),
  asyncHandler(sendEnquiry)
);

enquiryRouter.get(
  "/:type/:slug",
  requireAuth,
  validateRequest({ params: enquiryParamsSchema }),
  asyncHandler(getListingEnquiries)
);
