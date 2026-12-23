import { Router } from "express";
import {
  sendEnquiry,
  getMyLeads,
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
import { optionalAuth } from "../../middleware/auth.js";

export const enquiryRouter = Router();

// ─── Dashboard & Admin Routes (Must precede dynamic :type/:slug) ─────────────
enquiryRouter.get("/my-leads", optionalAuth, asyncHandler(getMyLeads));
enquiryRouter.get("/admin", optionalAuth, asyncHandler(getAdminEnquiries));

// ─── Status Update ───────────────────────────────────────────────────────────
enquiryRouter.patch(
  "/:enquiryId/status",
  validateRequest({ body: updateEnquiryStatusSchema }),
  asyncHandler(updateEnquiryStatus)
);

// ─── Polymorphic Listing Enquiry Routes ──────────────────────────────────────
enquiryRouter.post(
  "/:type/:slug",
  validateRequest({ params: enquiryParamsSchema, body: sendEnquirySchema }),
  asyncHandler(sendEnquiry)
);

enquiryRouter.get(
  "/:type/:slug",
  validateRequest({ params: enquiryParamsSchema }),
  asyncHandler(getListingEnquiries)
);
