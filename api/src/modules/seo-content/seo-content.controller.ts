import type { Request, Response } from "express";
import { seoContentService } from "./seo-content.service.js";
import { sendSuccess } from "../../common/utils/response.js";

export async function listSeoContents(_req: Request, res: Response): Promise<void> {
  const entries = await seoContentService.listAll();
  sendSuccess(res, entries, "SEO content entries retrieved successfully");
}

export async function lookupSeoContent(req: Request, res: Response): Promise<void> {
  const categoryId = req.query["categoryId"] ? Number(req.query["categoryId"]) : undefined;
  const cityId = req.query["cityId"] ? Number(req.query["cityId"]) : undefined;
  const categorySlug = req.query["categorySlug"] as string | undefined;
  const citySlug = req.query["citySlug"] as string | undefined;

  const entry = await seoContentService.lookup({
    categoryId,
    cityId,
    categorySlug,
    citySlug,
  });
  sendSuccess(res, entry, "SEO content lookup completed");
}

export async function upsertSeoContent(req: Request, res: Response): Promise<void> {
  const entry = await seoContentService.upsert(req.body);
  sendSuccess(res, entry, "SEO content saved successfully", 201);
}

export async function updateSeoContent(req: Request, res: Response): Promise<void> {
  const id = Number(req.params["id"]);
  const entry = await seoContentService.updateById(id, req.body);
  sendSuccess(res, entry, "SEO content updated successfully");
}

export async function deleteSeoContent(req: Request, res: Response): Promise<void> {
  const id = Number(req.params["id"]);
  await seoContentService.deleteById(id);
  sendSuccess(res, { id }, "SEO content deleted successfully");
}
