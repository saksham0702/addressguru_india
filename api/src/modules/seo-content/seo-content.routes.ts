import { Router } from "express";
import {
  listSeoContents,
  lookupSeoContent,
  upsertSeoContent,
  updateSeoContent,
  deleteSeoContent,
} from "./seo-content.controller.js";
import { validateRequest } from "../../middleware/validate-request.js";
import {
  upsertSeoContentSchema,
  updateSeoContentSchema,
  seoContentIdParamsSchema,
} from "./seo-content.schema.js";
import { asyncHandler } from "../../middleware/async-handler.js";

export const seoContentRouter = Router();

seoContentRouter.get("/", asyncHandler(listSeoContents));
seoContentRouter.get("/lookup", asyncHandler(lookupSeoContent));
seoContentRouter.post("/", validateRequest({ body: upsertSeoContentSchema }), asyncHandler(upsertSeoContent));
seoContentRouter.put(
  "/:id",
  validateRequest({ params: seoContentIdParamsSchema, body: updateSeoContentSchema }),
  asyncHandler(updateSeoContent)
);
seoContentRouter.delete(
  "/:id",
  validateRequest({ params: seoContentIdParamsSchema }),
  asyncHandler(deleteSeoContent)
);
