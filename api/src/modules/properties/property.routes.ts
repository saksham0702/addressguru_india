import { Router } from "express";
import {
  listProperties,
  getApprovedProperties,
  getAdminCompletedProperties,
  getMyProperties,
  getPropertyBySlug,
  createPropertyListing,
  updatePropertyListing,
  updatePropertyStep,
  upsertAdditionalFields,
  updatePropertyStatus,
  updateLeadStatus,
  markAsSold,
  publishProperty,
  unpublishProperty,
  deleteProperty,
} from "./property.controller.js";
import { validateRequest } from "../../middleware/validate-request.js";
import {
  createPropertyListingSchema,
  updatePropertyStepParamsSchema,
  updatePropertyStatusSchema,
  updatePropertyLeadStatusSchema,
  propertySlugParamsSchema,
} from "./property.schema.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { requireAuth, optionalAuth } from "../../middleware/auth.js";

export const propertyRouter = Router();

// ─── Static / Dashboard / Public Routes ──────────────────────────────────────
propertyRouter.get("/", optionalAuth, asyncHandler(listProperties));
propertyRouter.get("/public/approved", asyncHandler(getApprovedProperties));
propertyRouter.get("/admin/completed", asyncHandler(getAdminCompletedProperties));
propertyRouter.get("/user/me", requireAuth, asyncHandler(getMyProperties));

// ─── Creation & Updation ─────────────────────────────────────────────────────
propertyRouter.post(
  "/",
  requireAuth,
  validateRequest({ body: createPropertyListingSchema }),
  asyncHandler(createPropertyListing)
);

propertyRouter.put(
  "/:slug",
  requireAuth,
  validateRequest({ params: propertySlugParamsSchema }),
  asyncHandler(updatePropertyListing)
);

propertyRouter.put(
  "/:slug/step/:step",
  requireAuth,
  validateRequest({ params: updatePropertyStepParamsSchema }),
  asyncHandler(updatePropertyStep)
);

propertyRouter.put(
  "/:id/additional-fields",
  requireAuth,
  asyncHandler(upsertAdditionalFields)
);

// ─── Status & Lifecycle ──────────────────────────────────────────────────────
propertyRouter.patch(
  "/:id/status",
  validateRequest({ body: updatePropertyStatusSchema }),
  asyncHandler(updatePropertyStatus)
);

propertyRouter.patch(
  "/:id/lead-status",
  validateRequest({ body: updatePropertyLeadStatusSchema }),
  asyncHandler(updateLeadStatus)
);

propertyRouter.patch(
  "/:slug/sold",
  requireAuth,
  validateRequest({ params: propertySlugParamsSchema }),
  asyncHandler(markAsSold)
);

propertyRouter.patch(
  "/:slug/publish",
  requireAuth,
  validateRequest({ params: propertySlugParamsSchema }),
  asyncHandler(publishProperty)
);

propertyRouter.patch(
  "/:slug/unpublish",
  requireAuth,
  validateRequest({ params: propertySlugParamsSchema }),
  asyncHandler(unpublishProperty)
);

// ─── Single Item & Deletion ──────────────────────────────────────────────────
propertyRouter.get(
  "/:slug",
  optionalAuth,
  validateRequest({ params: propertySlugParamsSchema }),
  asyncHandler(getPropertyBySlug)
);

propertyRouter.delete(
  "/:slug",
  requireAuth,
  validateRequest({ params: propertySlugParamsSchema }),
  asyncHandler(deleteProperty)
);
