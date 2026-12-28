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
  "/count",
  optionalAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const listingSlug = String(req.query["listingSlug"] ?? "").trim();
    const listingId = Number(req.query["listingId"]) || 0;
    const listingModel = String(req.query["listingModel"] ?? "BusinessListing").trim();
    if (!listingSlug && !listingId) {
      throw new BadRequestError("listingSlug or listingId is required");
    }
    const where: any = { isDeleted: false, listingModel };
    if (listingId) where.listingId = listingId;
    else where.listingSlug = listingSlug;

    const count = await prisma.reportedListing.count({ where });
    sendSuccess(res, { count }, "Report count retrieved");
  })
);

reportRouter.get(
  "/",
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const where: any = { isDeleted: false };
    const isAdminOrMod = (req.user?.roles || []).some(
      (r) => r === "ADMIN" || r === "MODERATOR"
    );
    const scope = String(req.query["scope"] ?? "").trim().toLowerCase();

    if (req.query["status"] && req.query["status"] !== "all") {
      where.status = String(req.query["status"]);
    }
    if (req.query["listingModel"] && req.query["listingModel"] !== "all") {
      where.listingModel = String(req.query["listingModel"]);
    }
    if (req.query["listingSlug"]) {
      where.listingSlug = String(req.query["listingSlug"]).trim();
    }
    if (req.query["listingId"]) {
      const lid = Number(req.query["listingId"]);
      if (Number.isInteger(lid) && lid > 0) where.listingId = lid;
    }

    // Non-admins or scope=my-listings only see reports filed against their own listings or submitted by them
    if (scope === "my-listings" || !isAdminOrMod) {
      const uid = Number(req.user?.id || 0);
      const [myBiz, myProp, myMkt, myJob] = await Promise.all([
        prisma.businessListing.findMany({ where: { createdById: uid, isDeleted: false }, select: { id: true } }),
        prisma.propertyListing.findMany({ where: { createdById: uid, isDeleted: false }, select: { id: true } }),
        prisma.marketplaceListing.findMany({ where: { createdById: uid, isDeleted: false }, select: { id: true } }),
        prisma.jobListing.findMany({ where: { createdById: uid, isDeleted: false }, select: { id: true } }),
      ]);
      const orClauses: any[] = [{ reportedById: uid }];
      if (myBiz.length) orClauses.push({ listingModel: "BusinessListing", listingId: { in: myBiz.map((x) => x.id) } });
      if (myProp.length) orClauses.push({ listingModel: "PropertyListing", listingId: { in: myProp.map((x) => x.id) } });
      if (myMkt.length) orClauses.push({ listingModel: "MarketplaceListing", listingId: { in: myMkt.map((x) => x.id) } });
      if (myJob.length) orClauses.push({ listingModel: "Job", listingId: { in: myJob.map((x) => x.id) } });
      where.AND = [...(where.AND || []), { OR: orClauses }];
    }

    if (req.query["search"]) {
      const q = String(req.query["search"]).trim();
      where.AND = [
        ...(where.AND || []),
        {
          OR: [
            { reason: { contains: q, mode: "insensitive" } },
            { description: { contains: q, mode: "insensitive" } },
            { listingSlug: { contains: q, mode: "insensitive" } },
            { reporterEmail: { contains: q, mode: "insensitive" } },
          ],
        },
      ];
    }

    const page = Math.max(1, Number(req.query["page"]) || 1);
    const limit = Math.min(200, Math.max(1, Number(req.query["limit"]) || 25));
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
