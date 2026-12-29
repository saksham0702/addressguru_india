import { Router } from "express";
import {
  listBusinesses,
  getBusinessByIdOrSlug,
  getMyListings,
  getRecentListings,
  getApprovedListings,
  getAdminCompletedListings,
  getListingsByCategoryAndCity,
  getFeaturesAndAdditionalFieldsByCategory,
  getFeaturesAndAdditionalFieldsByCategorySlug,
  createBusinessListing,
  updateBusinessListing,
  updateListingStep,
  upsertAdditionalFields,
  updateBusinessStatus,
  updateLeadStatus,
  publishListing,
  unpublishListing,
  deleteBusinessListing,
  sendBusinessDigestMail,
} from "./business.controller.js";
import { validateRequest } from "../../middleware/validate-request.js";
import {
  getBusinessParamsSchema,
  createBusinessListingSchema,
  updateBusinessListingSchema,
  updateBusinessStatusSchema,
  updateListingStepParamsSchema,
  updateLeadStatusSchema,
  categoryCityParamsSchema,
  categorySlugParamsSchema,
  categoryIdParamsSchema,
  sendBusinessDigestMailSchema,
} from "./business.schema.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { requireAuth, optionalAuth, requireRoles } from "../../middleware/auth.js";

export const businessRouter = Router();

// ─── Static & Dashboard Routes (Must precede dynamic /:idOrSlug) ─────────────
businessRouter.get("/", optionalAuth, asyncHandler(listBusinesses));
businessRouter.get("/user/me", requireAuth, asyncHandler(getMyListings));
businessRouter.get("/public/recent", optionalAuth, asyncHandler(getRecentListings));
businessRouter.get("/public/approved", optionalAuth, asyncHandler(getApprovedListings));
businessRouter.get(
  "/admin/completed",
  requireAuth,
  requireRoles("ADMIN", "MODERATOR"),
  asyncHandler(getAdminCompletedListings)
);

// ─── Category & City Discovery Routes ────────────────────────────────────────
businessRouter.get(
  "/category/:categoryId/fields-and-features",
  validateRequest({ params: categoryIdParamsSchema }),
  asyncHandler(getFeaturesAndAdditionalFieldsByCategory),
);

businessRouter.get(
  "/category/slug/:categorySlug/fields-and-features",
  validateRequest({ params: categorySlugParamsSchema }),
  asyncHandler(getFeaturesAndAdditionalFieldsByCategorySlug),
);

businessRouter.get(
  "/category/:categorySlug/city/:citySlug",
  optionalAuth,
  validateRequest({ params: categoryCityParamsSchema }),
  asyncHandler(getListingsByCategoryAndCity),
);

// ─── Creation & Email Utility Routes ─────────────────────────────────────────
businessRouter.post(
  "/",
  requireAuth,
  validateRequest({ body: createBusinessListingSchema }),
  asyncHandler(createBusinessListing),
);

businessRouter.post(
  "/digest-mail",
  validateRequest({ body: sendBusinessDigestMailSchema }),
  asyncHandler(sendBusinessDigestMail),
);

// ─── Step & Field Management Routes ──────────────────────────────────────────
businessRouter.put(
  "/:identifier/steps/:step",
  requireAuth,
  validateRequest({ params: updateListingStepParamsSchema }),
  asyncHandler(updateListingStep),
);

businessRouter.put(
  "/:identifier/additional-fields",
  requireAuth,
  asyncHandler(upsertAdditionalFields),
);

// ─── Lifecycle & Status Routes ───────────────────────────────────────────────
businessRouter.patch(
  "/:id/status",
  requireAuth,
  requireRoles("ADMIN", "MODERATOR"),
  validateRequest({ body: updateBusinessStatusSchema }),
  asyncHandler(updateBusinessStatus),
);

businessRouter.patch(
  "/:id/lead-status",
  requireAuth,
  requireRoles("ADMIN", "MODERATOR"),
  validateRequest({ body: updateLeadStatusSchema }),
  asyncHandler(updateLeadStatus),
);

businessRouter.patch("/:id/publish", requireAuth, asyncHandler(publishListing));
businessRouter.patch("/:id/unpublish", requireAuth, asyncHandler(unpublishListing));

// ─── Single Item CRUD Routes ─────────────────────────────────────────────────
businessRouter.get(
  "/:idOrSlug",
  optionalAuth,
  validateRequest({ params: getBusinessParamsSchema }),
  asyncHandler(getBusinessByIdOrSlug),
);

businessRouter.put(
  "/:id",
  requireAuth,
  validateRequest({ body: updateBusinessListingSchema }),
  asyncHandler(updateBusinessListing),
);

businessRouter.delete("/:id", requireAuth, asyncHandler(deleteBusinessListing));
