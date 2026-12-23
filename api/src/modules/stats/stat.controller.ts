import type { Request, Response } from "express";
import { statService } from "./stat.service.js";
import { sendSuccess } from "../../common/utils/response.js";
import type { RecordStatInput } from "./stat.types.js";

export async function recordStatEvent(req: Request, res: Response): Promise<void> {
  const type = req.params["type"] as string;
  const slug = req.params["slug"] as string;
  const { eventType } = req.body;
  const userId = (req as any).user?.id || null;

  const result = await statService.recordEvent(type, slug, {
    listingType: type,
    listingSlug: slug,
    eventType,
    userId,
    ipAddress: req.ip,
    userAgent: req.headers["user-agent"],
  } as RecordStatInput);

  sendSuccess(res, { id: result.id, type: result.type }, "Stat event recorded successfully", 201);
}

export async function getListingStats(req: Request, res: Response): Promise<void> {
  const type = req.params["type"] as string;
  const slug = req.params["slug"] as string;

  const data = await statService.getListingStats(type, slug);
  sendSuccess(res, data, "Listing stats retrieved successfully");
}

export async function getCategoryListingCounts(req: Request, res: Response): Promise<void> {
  const type = (req.query["type"] as string) || "business";
  const data = await statService.getCategoryListingCounts(type);
  sendSuccess(res, data, "Category listing counts retrieved successfully");
}

export async function getAdminModuleTracking(req: Request, res: Response): Promise<void> {
  const moduleType = (req.query["module"] as string) || "business";
  const categoryIdRaw = req.query["categoryId"] as string | undefined;
  const cityIdRaw = req.query["cityId"] as string | undefined;
  const search = (req.query["search"] as string) || "";
  const sortBy = (req.query["sortBy"] as string) || "views";
  const activity = (req.query["activity"] as string) || "";
  const minViewsRaw = req.query["minViews"] as string | undefined;
  const dateFrom = (req.query["dateFrom"] as string) || undefined;
  const dateTo = (req.query["dateTo"] as string) || undefined;
  const page = Number(req.query["page"] || 1);
  const limit = Number(req.query["limit"] || 20);

  const data = await statService.getAdminModuleTracking({
    module: moduleType,
    categoryId: categoryIdRaw ? Number(categoryIdRaw) : undefined,
    cityId: cityIdRaw ? Number(cityIdRaw) : undefined,
    search,
    sortBy,
    activity,
    minViews: minViewsRaw !== undefined && minViewsRaw !== "" ? Number(minViewsRaw) : undefined,
    dateFrom,
    dateTo,
    page,
    limit,
  });

  sendSuccess(res, data, "Module tracking stats retrieved successfully");
}
