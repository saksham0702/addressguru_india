import type { Request, Response } from "express";
import { featureService } from "./feature.service.js";
import { sendSuccess } from "../../common/utils/response.js";

export async function listFeatures(req: Request, res: Response): Promise<void> {
  const type = req.query["type"] as any;
  const isActive = req.query["isActive"] !== undefined ? req.query["isActive"] === "true" : undefined;
  const wantsPagination = req.query["page"] !== undefined || req.query["paginated"] === "true";

  if (wantsPagination) {
    const page = Math.max(1, Number(req.query["page"]) || 1);
    const limit = Math.min(200, Math.max(1, Number(req.query["limit"]) || 50));
    const search = typeof req.query["search"] === "string" ? req.query["search"].trim() : undefined;
    const result = await featureService.listFeaturesPaginated({ type, isActive, search, page, limit });
    sendSuccess(res, result, "Features retrieved successfully");
    return;
  }

  const features = await featureService.listFeatures(type, isActive);
  sendSuccess(res, features, "Features retrieved successfully");
}

export async function getFeatureByIdOrSlug(req: Request, res: Response): Promise<void> {
  const idOrSlug = req.params["idOrSlug"] as string;
  const feature = await featureService.getFeature(idOrSlug);
  sendSuccess(res, feature, "Feature retrieved successfully");
}

export async function createFeature(req: Request, res: Response): Promise<void> {
  const feature = await featureService.createFeature(req.body);
  sendSuccess(res, feature, "Feature created successfully", 201);
}

export async function updateFeature(req: Request, res: Response): Promise<void> {
  const id = Number(req.params["id"]);
  const feature = await featureService.updateFeature(id, req.body);
  sendSuccess(res, feature, "Feature updated successfully");
}

export async function deleteFeature(req: Request, res: Response): Promise<void> {
  const id = Number(req.params["id"]);
  await featureService.deleteFeature(id);
  sendSuccess(res, { deleted: true }, "Feature deleted successfully");
}

export async function getCategoryFeatures(req: Request, res: Response): Promise<void> {
  const categoryId = Number(req.params["categoryId"]);
  const subCategoryId = req.params["subcategoryId"]
    ? Number(req.params["subcategoryId"])
    : req.query["subCategoryId"]
      ? Number(req.query["subCategoryId"])
      : null;
  const features = await featureService.getCategoryFeatures(categoryId, subCategoryId);
  sendSuccess(res, features || { facilities: [], services: [], courses: [], paymentModes: [] }, "Category features retrieved");
}

export async function assignCategoryFeatures(req: Request, res: Response): Promise<void> {
  const result = await featureService.assignCategoryFeatures(req.body);
  sendSuccess(res, result, "Features assigned to category successfully");
}
