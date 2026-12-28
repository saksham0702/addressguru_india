import type { Request, Response } from "express";
import { categoryService } from "./category.service.js";
import { sendSuccess } from "../../common/utils/response.js";
import type { CategoryFilterQuery } from "./category.types.js";

export async function listCategories(req: Request, res: Response): Promise<void> {
  const type = req.query["type"] as string | undefined;
  const parentId = req.query["parentId"] as string | undefined;
  const onlyParentsRaw = req.query["onlyParents"] as string | undefined;
  const popularRaw = req.query["popular"] as string | undefined;
  const treeRaw = req.query["tree"] as string | undefined;
  const includeSubsRaw = req.query["includeSubcategories"] as string | undefined;
  const includeSvgRaw = req.query["includeSvg"] as string | undefined;
  const search = req.query["search"] as string | undefined;

  const onlyParents = onlyParentsRaw === "true" || onlyParentsRaw === "1";
  const isPopular = popularRaw !== undefined ? (popularRaw === "true" || popularRaw === "1") : undefined;
  const tree = treeRaw === "true" || treeRaw === "1";
  const includeSubcategories = includeSubsRaw !== undefined ? (includeSubsRaw === "true" || includeSubsRaw === "1") : true;
  const includeSvg = includeSvgRaw !== undefined ? (includeSvgRaw !== "false" && includeSvgRaw !== "0") : true;

  if (tree) {
    const treeData = await categoryService.getCategoryTree(type);
    sendSuccess(res, treeData, "Category tree retrieved successfully");
    return;
  }

  const options: CategoryFilterQuery = {
    type,
    parentId: parentId !== undefined ? (parentId === "null" ? null : Number(parentId)) : undefined,
    onlyParents,
    isPopular,
    includeSubcategories,
    includeSvg,
    search,
  };

  const categories = await categoryService.listCategories(options);
  sendSuccess(res, categories, "Categories retrieved successfully");
}

export async function getCategoryTree(req: Request, res: Response): Promise<void> {
  const type = req.query["type"] as string | undefined;
  const tree = await categoryService.getCategoryTree(type);
  sendSuccess(res, tree, "Category tree retrieved successfully");
}

export async function getSubCategories(req: Request, res: Response): Promise<void> {
  const idOrSlug = req.params["idOrSlug"] as string;
  const subCategories = await categoryService.getSubCategories(idOrSlug);
  sendSuccess(res, subCategories, "Subcategories retrieved successfully");
}

export async function getCategoryByIdOrSlug(req: Request, res: Response): Promise<void> {
  const idOrSlug = req.params["idOrSlug"] as string;
  const category = await categoryService.getCategory(idOrSlug);
  sendSuccess(res, category, "Category retrieved successfully");
}

export async function createCategory(req: Request, res: Response): Promise<void> {
  const category = await categoryService.createCategory(req.body);
  sendSuccess(res, category, "Category created successfully", 201);
}

export async function updateCategory(req: Request, res: Response): Promise<void> {
  const id = Number(req.params["id"]);
  const category = await categoryService.updateCategory(id, req.body);
  sendSuccess(res, category, "Category updated successfully");
}

export async function deleteCategory(req: Request, res: Response): Promise<void> {
  const id = Number(req.params["id"]);
  await categoryService.deleteCategory(id);
  sendSuccess(res, { deleted: true }, "Category deleted successfully");
}
