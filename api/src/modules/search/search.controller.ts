import type { Request, Response } from "express";
import { sendSuccess } from "../../common/utils/response.js";
import { searchService } from "./search.service.js";

export async function unifiedSearch(req: Request, res: Response): Promise<void> {
  const q = String(req.query["q"] ?? req.query["search"] ?? "").trim();
  const city = req.query["city"] ? String(req.query["city"]).trim() : undefined;
  const limit = req.query["limit"] ? Math.min(Number(req.query["limit"]), 30) : 10;

  const data = await searchService.unifiedSearch(q, city, limit);
  sendSuccess(res, data, "Search results retrieved successfully");
}
