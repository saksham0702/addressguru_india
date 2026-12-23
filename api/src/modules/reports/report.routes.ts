import { Router, type Request, type Response } from "express";
import { asyncHandler } from "../../middleware/async-handler.js";
import { sendSuccess } from "../../common/utils/response.js";
import { BadRequestError, NotFoundError } from "../../common/errors/app-error.js";
import { optionalAuth, requireAuth } from "../../middleware/auth.js";
import { prisma } from "../../lib/prisma.js";

export const reportRouter = Router();

function formatReport(r: any) {
  return {
    id: String(r.id),
    listingId: String(r.listingId),
    listingModel: r.listingModel,
    listingSlug: r.listingSlug,
    reason: r.reason,
    description: r.description || "",
    reporterEmail: r.reporterEmail || r.reportedBy?.email || "",
    reportedBy: r.reportedBy
      ? { id: String(r.reportedBy.id), name: r.reportedBy.name, email: r.reportedBy.email }
      : null,
    status: r.status,
    adminNote: r.adminNote || "",
    isLegacy: Boolean(r.isLegacy),
    createdAt: r.createdAt,
    reviewedAt: r.reviewedAt,
  };
}

reportRouter.get(
  "/",
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const where: any = { isDeleted: false };
    if (req.query["status"] && req.query["status"] !== "all") {
      where.status = String(req.query["status"]);
    }
    if (req.query["listingModel"] && req.query["listingModel"] !== "all") {
      where.listingModel = String(req.query["listingModel"]);
    }
    if (req.query["search"]) {
      const q = String(req.query["search"]).trim();
      where.OR = [
        { reason: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
        { listingSlug: { contains: q, mode: "insensitive" } },
        { reporterEmail: { contains: q, mode: "insensitive" } },
      ];
    }

    const page = Math.max(1, Number(req.query["page"]) || 1);
    const limit = Math.min(200, Math.max(1, Number(req.query["limit"]) || 50));
    const [rows, total] = await Promise.all([
      prisma.reportedListing.findMany({
        where,
        include: { reportedBy: { select: { id: true, name: true, email: true } } },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.reportedListing.count({ where }),
    ]);

    sendSuccess(
      res,
      { reports: rows.map(formatReport), total, page, limit, totalPages: Math.ceil(total / limit) || 1 },
      "Reports fetched successfully"
    );
  })
);

reportRouter.post(
  "/",
  optionalAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const { listingId, listingModel = "BusinessListing", listingSlug = "", reason, description, email } =
      req.body || {};
    if (!reason) throw new BadRequestError("Report reason is required");

    let numericListingId = Number(listingId) || 0;
    let resolvedSlug = String(listingSlug || "").trim();

    if (!numericListingId && resolvedSlug) {
      const biz = await prisma.businessListing.findFirst({ where: { slug: resolvedSlug } });
      if (biz) numericListingId = biz.id;
    }

    const created = await prisma.reportedListing.create({
      data: {
        listingId: numericListingId,
        listingModel: String(listingModel),
        listingSlug: resolvedSlug,
        reportedById: req.user?.id ? Number(req.user.id) : null,
        reporterEmail: email ? String(email).trim() : req.user?.email ?? null,
        reason: String(reason).trim(),
        description: description ? String(description).trim().slice(0, 500) : null,
        status: "pending",
        ipAddress: req.ip ?? null,
        userAgent: (req.headers["user-agent"] as string) ?? null,
      },
    });
    sendSuccess(res, formatReport(created), "Report submitted successfully", 201);
  })
);

reportRouter.patch(
  "/:id",
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const id = Number(req.params["id"]);
    const existing = await prisma.reportedListing.findFirst({ where: { id, isDeleted: false } });
    if (!existing) throw new NotFoundError("Report not found");

    const updated = await prisma.reportedListing.update({
      where: { id },
      data: {
        ...(req.body?.status ? { status: String(req.body.status) } : {}),
        ...(req.body?.adminNote !== undefined ? { adminNote: String(req.body.adminNote) } : {}),
        approvedById: req.user?.id ? Number(req.user.id) : null,
        reviewedAt: new Date(),
      },
      include: { reportedBy: { select: { id: true, name: true, email: true } } },
    });
    sendSuccess(res, formatReport(updated), "Report updated successfully");
  })
);

reportRouter.delete(
  "/:id",
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const id = Number(req.params["id"]);
    await prisma.reportedListing.update({
      where: { id },
      data: { isDeleted: true, deletedAt: new Date() },
    });
    sendSuccess(res, { deleted: true }, "Report deleted");
  })
);
