import { Router } from "express";
import {
  listCategories,
  getCategoryTree,
  getSubCategories,
  getCategoryByIdOrSlug,
  createCategory,
  updateCategory,
  deleteCategory,
} from "./category.controller.js";
import { validateRequest } from "../../middleware/validate-request.js";
import {
  getCategoryParamsSchema,
  createCategorySchema,
  updateCategorySchema,
  listCategoriesQuerySchema,
} from "./category.schema.js";
import { asyncHandler } from "../../middleware/async-handler.js";

export const categoryRouter = Router();

categoryRouter.get("/", validateRequest({ query: listCategoriesQuerySchema }), asyncHandler(listCategories));
categoryRouter.get("/tree", asyncHandler(getCategoryTree));
categoryRouter.get("/:idOrSlug/subcategories", validateRequest({ params: getCategoryParamsSchema }), asyncHandler(getSubCategories));
categoryRouter.get("/:idOrSlug", validateRequest({ params: getCategoryParamsSchema }), asyncHandler(getCategoryByIdOrSlug));

categoryRouter.post("/", validateRequest({ body: createCategorySchema }), asyncHandler(createCategory));
categoryRouter.put("/:id", validateRequest({ body: updateCategorySchema }), asyncHandler(updateCategory));
categoryRouter.patch("/:id/customization", validateRequest({ body: updateCategorySchema }), asyncHandler(updateCategory));
categoryRouter.patch("/:id", validateRequest({ body: updateCategorySchema }), asyncHandler(updateCategory));
categoryRouter.delete("/:id", asyncHandler(deleteCategory));
