import { Router } from "express";
import {
  listFeatures,
  getFeatureByIdOrSlug,
  createFeature,
  updateFeature,
  deleteFeature,
  getCategoryFeatures,
  assignCategoryFeatures,
} from "./feature.controller.js";
import { validateRequest } from "../../middleware/validate-request.js";
import {
  getFeatureParamsSchema,
  createFeatureSchema,
  updateFeatureSchema,
  assignCategoryFeaturesSchema,
} from "./feature.schema.js";
import { asyncHandler } from "../../middleware/async-handler.js";

export const featureRouter = Router();

featureRouter.get("/", asyncHandler(listFeatures));
featureRouter.get("/category/:categoryId", asyncHandler(getCategoryFeatures));
featureRouter.get("/category/:categoryId/subcategory/:subcategoryId", asyncHandler(getCategoryFeatures));
featureRouter.post("/category/assign", validateRequest({ body: assignCategoryFeaturesSchema }), asyncHandler(assignCategoryFeatures));
featureRouter.get("/:idOrSlug", validateRequest({ params: getFeatureParamsSchema }), asyncHandler(getFeatureByIdOrSlug));
featureRouter.post("/", validateRequest({ body: createFeatureSchema }), asyncHandler(createFeature));
featureRouter.put("/:id", validateRequest({ body: updateFeatureSchema }), asyncHandler(updateFeature));
featureRouter.delete("/:id", asyncHandler(deleteFeature));
