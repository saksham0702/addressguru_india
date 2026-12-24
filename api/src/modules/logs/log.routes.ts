import { Router, type Request, type Response } from "express";
import { prisma } from "../../lib/prisma.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { requireAuth, requireRoles } from "../../middleware/auth.js";
import { sendSuccess } from "../../common/utils/response.js";

export const logRouter = Router();

logRouter.get(
  "/",
  requireAuth,
  requireRoles("ADMIN", "MODERATOR"),
  asyncHandler(async (req: Request, res: Response) => {
    const limit = Math.min(500, Math.max(1, Number(req.query["limit"] || 200)));
    const moduleFilter = typeof req.query["module"] === "string" ? req.query["module"].trim() : "";
    const methodFilter = typeof req.query["method"] === "string" ? req.query["method"].trim().toUpperCase() : "";
    const statusFilter = req.query["statusCode"] ? Number(req.query["statusCode"]) : undefined;
    const search = typeof req.query["search"] === "string" ? req.query["search"].trim() : "";

    const where: any = {};
    if (moduleFilter) where.module = moduleFilter;
    if (methodFilter) where.method = methodFilter;
    if (statusFilter && !Number.isNaN(statusFilter)) where.statusCode = statusFilter;
    if (search) {
      where.OR = [
        { endpoint: { contains: search, mode: "insensitive" } },
        { userName: { contains: search, mode: "insensitive" } },
        { ip: { contains: search, mode: "insensitive" } },
        { summary: { contains: search, mode: "insensitive" } },
      ];
    }

    const rows = await prisma.activityLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: limit,
    });

    sendSuccess(
      res,
      {
        logs: rows.map((r) => ({
          ...r,
          id: String(r.id),
          createdAt: r.createdAt.toISOString(),
        })),
        total: rows.length,
      },
      "Activity logs retrieved successfully"
    );
  })
);
