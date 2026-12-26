import { Router } from "express";
import {
  listJobs,
  getJobMeta,
  getMyJobs,
  getJobBySlug,
  createJobListing,
  updateJobListing,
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
  updateJobStatusSchema,
  applyJobSchema,
  jobSlugParamsSchema,
} from "./job.schema.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { requireAuth, optionalAuth } from "../../middleware/auth.js";

export const jobRouter = Router();

// ─── Static / Dashboard / Public Routes ──────────────────────────────────────
jobRouter.get("/", optionalAuth, asyncHandler(listJobs));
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
    body: createJobListingSchema.partial(),
  }),
  asyncHandler(updateJobListing)
);

// ─── Applications ────────────────────────────────────────────────────────────
jobRouter.post(
  "/:slug/apply",
  validateRequest({ params: jobSlugParamsSchema, body: applyJobSchema }),
  asyncHandler(applyJob)
);

jobRouter.get(
  "/:slug/applications",
  validateRequest({ params: jobSlugParamsSchema }),
  asyncHandler(getJobApplications)
);

// ─── Status & Lifecycle ──────────────────────────────────────────────────────
jobRouter.patch(
  "/:id/status",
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
