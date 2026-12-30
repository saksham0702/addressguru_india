import { Router } from "express";
import {
  listJobs,
  listAdminJobs,
  getJobMeta,
  getMyJobs,
  getJobBySlug,
  createJobListing,
  updateJobListing,
  updateJobStep,
  updateJobStatus,
  publishJob,
  unpublishJob,
  deleteJob,
  applyJob,
  getJobApplications,
} from "./job.controller.js";
import { validateRequest } from "../../middleware/validate-request.js";
import {
  createJobListingSchema,
  updateJobListingSchema,
  updateJobStepParamsSchema,
  updateJobStatusSchema,
  applyJobSchema,
  jobSlugParamsSchema,
} from "./job.schema.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { requireAuth, optionalAuth, requireRoles } from "../../middleware/auth.js";

export const jobRouter = Router();

// ─── Static / Dashboard / Public Routes ──────────────────────────────────────
jobRouter.get("/", optionalAuth, asyncHandler(listJobs));
jobRouter.get("/admin", requireAuth, requireRoles("ADMIN", "MODERATOR"), asyncHandler(listAdminJobs));
jobRouter.get("/meta", asyncHandler(getJobMeta));
jobRouter.get("/user/me", requireAuth, asyncHandler(getMyJobs));

// ─── Creation & Updation ─────────────────────────────────────────────────────
jobRouter.post(
  "/",
  requireAuth,
  validateRequest({ body: createJobListingSchema }),
  asyncHandler(createJobListing)
);

jobRouter.put(
  "/:slug",
  requireAuth,
  validateRequest({
    params: jobSlugParamsSchema,
    body: updateJobListingSchema,
  }),
  asyncHandler(updateJobListing)
);

jobRouter.put(
  "/:slug/step/:step",
  requireAuth,
  validateRequest({
    params: updateJobStepParamsSchema,
    body: updateJobListingSchema,
  }),
  asyncHandler(updateJobStep)
);

// ─── Applications ────────────────────────────────────────────────────────────
jobRouter.post(
  "/:slug/apply",
  validateRequest({ params: jobSlugParamsSchema, body: applyJobSchema }),
  asyncHandler(applyJob)
);

jobRouter.get(
  "/:slug/applications",
  requireAuth,
  validateRequest({ params: jobSlugParamsSchema }),
  asyncHandler(getJobApplications)
);

// ─── Status & Lifecycle ──────────────────────────────────────────────────────
jobRouter.patch(
  "/:id/status",
  requireAuth,
  requireRoles("ADMIN", "MODERATOR"),
  validateRequest({ body: updateJobStatusSchema }),
  asyncHandler(updateJobStatus)
);

jobRouter.patch(
  "/:slug/publish",
  requireAuth,
  validateRequest({ params: jobSlugParamsSchema }),
  asyncHandler(publishJob)
);

jobRouter.patch(
  "/:slug/unpublish",
  requireAuth,
  validateRequest({ params: jobSlugParamsSchema }),
  asyncHandler(unpublishJob)
);

// ─── Single Item & Deletion ──────────────────────────────────────────────────
jobRouter.get(
  "/:slug",
  optionalAuth,
  validateRequest({ params: jobSlugParamsSchema }),
  asyncHandler(getJobBySlug)
);

jobRouter.delete(
  "/:slug",
  requireAuth,
  validateRequest({ params: jobSlugParamsSchema }),
  asyncHandler(deleteJob)
);
