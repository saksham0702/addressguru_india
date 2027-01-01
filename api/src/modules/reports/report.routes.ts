import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { asyncHandler } from "../../middleware/async-handler.js";
import { sendSuccess } from "../../common/utils/response.js";
import { BadRequestError, NotFoundError, TooManyRequestsError } from "../../common/errors/app-error.js";
import { optionalAuth, requireAuth, requireRoles } from "../../middleware/auth.js";
import { hasAdminRole, getRequiredUserId } from "../../common/utils/listing-auth.js";
import { createRateLimiter } from "../../middleware/rate-limit.js";
import { validateRequest } from "../../middleware/validate-request.js";
import {
  resolveListingByType,
  normalizeListingModel,
  batchFetchListingSummaries,
  getListingDelegate,
  resolveOwnerListingRefs,
  type CanonicalListingModel,
} from "../../common/utils/listing-resolver.js";
import { prisma } from "../../lib/prisma.js";

export const reportRouter = Router();
const submitLimiter = createRateLimiter("submission");

// Match AddressGuru AE report reasons exactly
export const REPORT_REASONS = [
  "Illegal/Fraudulent",
  "Spam Ad",
  "Duplicate Ad",
  "Ad is in the wrong category",
  "Against Posting Rules",
  "Adult Content",
  "Other",
] as const;

const createReportSchema = z.object({
  listingId: z.coerce.number().int().positive().optional(),
  listingModel: z.string().optional(),
  listingSlug: z.string().trim().max(255).optional(),
  reason: z.string().trim().min(2, "Report reason is required").max(200),
  description: z.string().trim().max(500).optional().nullable(),
  email: z.string().trim().email("Valid email required").optional().or(z.literal("")),
});

const updateReportSchema = z.object({
  status: z.enum(["pending", "reviewed", "dismissed", "action_taken"]).optional(),
  adminNote: z.string().trim().max(1000).optional().nullable(),
  listingAction: z.enum(["none", "unpublish", "reject", "delete"]).optional(),
});

function formatReport(r: any, summary?: any, includeReporterEmail = true) {
  const out: any = {
    id: String(r.id),
    listingId: String(r.listingId),
    listingModel: r.listingModel,
    listingSlug: r.listingSlug || summary?.slug || "",
    listingTitle: summary?.title || r.listingSlug || "Listing",
    listingPublicPath: summary?.publicPath || `/${r.listingSlug || ""}`,
    listingStatus: summary?.status || null,
    listingIsPublished: summary?.isPublished ?? null,
    reason: r.reason,
    description: r.description || "",
    status: r.status,
    adminNote: r.adminNote || "",
    isLegacy: Boolean(r.isLegacy),
    createdAt: r.createdAt,
    reviewedAt: r.reviewedAt,
  };
  if (includeReporterEmail) {
    out.reporterEmail = r.reporterEmail || r.reportedBy?.email || "";
    out.reportedBy = r.reportedBy
      ? { id: String(r.reportedBy.id), name: r.reportedBy.name, email: r.reportedBy.email }
      : null;
  }
  return out;
}

reportRouter.get("/reasons", (_req: Request, res: Response) => {
  sendSuccess(res, { reasons: REPORT_REASONS }, "Report reasons retrieved");
});

reportRouter.get(
  "/count",
  optionalAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const listingSlug = String(req.query["listingSlug"] ?? "").trim();
    const listingId = Number(req.query["listingId"]) || 0;
    const rawModel = String(req.query["listingModel"] ?? "BusinessListing").trim();
    const listingModel = normalizeListingModel(rawModel) || "BusinessListing";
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
    const isAdmin = hasAdminRole(req);
    const uid = getRequiredUserId(req);
    const scope = String(req.query["scope"] ?? "").trim().toLowerCase();

    const baseWhere: any = { isDeleted: false };

    if (req.query["listingModel"] && req.query["listingModel"] !== "all") {
      baseWhere.listingModel =
        normalizeListingModel(String(req.query["listingModel"])) ||
        String(req.query["listingModel"]);
    }
    if (req.query["listingSlug"]) {
      baseWhere.listingSlug = String(req.query["listingSlug"]).trim();
    }
    if (req.query["listingId"]) {
      const lid = Number(req.query["listingId"]);
      if (Number.isInteger(lid) && lid > 0) baseWhere.listingId = lid;
    }

    if (scope === "my-reports") {
      baseWhere.reportedById = uid;
    } else if (scope === "my-listings" || !isAdmin) {
      const ownerRefs = await resolveOwnerListingRefs(uid);
      const orClauses: any[] = [];
      for (const ref of ownerRefs) {
        orClauses.push({ listingModel: ref.listingModel, listingId: { in: ref.ids } });
      }
      if (scope !== "my-listings") {
        orClauses.push({ reportedById: uid });
      }
      if (!orClauses.length) {
        sendSuccess(
          res,
          {
            reports: [],
            total: 0,
            counts: { all: 0, pending: 0, reviewed: 0, dismissed: 0, action_taken: 0 },
            page: 1,
            limit: 25,
            totalPages: 1,
          },
          "Reports fetched successfully"
        );
        return;
      }
      baseWhere.AND = [...(baseWhere.AND || []), { OR: orClauses }];
    }

    if (req.query["search"]) {
      const q = String(req.query["search"]).trim();
      baseWhere.AND = [
        ...(baseWhere.AND || []),
        {
          OR: [
            { reason: { contains: q, mode: "insensitive" } },
            { description: { contains: q, mode: "insensitive" } },
            { listingSlug: { contains: q, mode: "insensitive" } },
            ...(isAdmin ? [{ reporterEmail: { contains: q, mode: "insensitive" } }] : []),
          ],
        },
      ];
    }

    const where: any = { ...baseWhere };
    if (req.query["status"] && req.query["status"] !== "all") {
      where.status = String(req.query["status"]);
    }

    const page = Math.max(1, Number(req.query["page"]) || 1);
    const limit = Math.min(200, Math.max(1, Number(req.query["limit"]) || 25));

    const [rows, total, allCount, pendingCount, reviewedCount, dismissedCount, actionTakenCount] =
      await Promise.all([
        prisma.reportedListing.findMany({
          where,
          include: { reportedBy: { select: { id: true, name: true, email: true } } },
          orderBy: { createdAt: "desc" },
          skip: (page - 1) * limit,
          take: limit,
        }),
        prisma.reportedListing.count({ where }),
        prisma.reportedListing.count({ where: baseWhere }),
        prisma.reportedListing.count({ where: { ...baseWhere, status: "pending" } }),
        prisma.reportedListing.count({ where: { ...baseWhere, status: "reviewed" } }),
        prisma.reportedListing.count({ where: { ...baseWhere, status: "dismissed" } }),
        prisma.reportedListing.count({ where: { ...baseWhere, status: "action_taken" } }),
      ]);

    const summaries = await batchFetchListingSummaries(rows);
    const reports = rows.map((r) => {
      const s = summaries.get(`${normalizeListingModel(r.listingModel) || "BusinessListing"}:${r.listingId}`);
      const showEmail = isAdmin || (r.reportedById !== null && Number(r.reportedById) === uid);
      return formatReport(r, s, showEmail);
    });

    sendSuccess(
      res,
      {
        reports,
        total,
        counts: {
          all: allCount,
          pending: pendingCount,
          reviewed: reviewedCount,
          dismissed: dismissedCount,
          action_taken: actionTakenCount,
        },
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      "Reports fetched successfully"
    );
  })
);

async function handleCreateReport(req: Request, res: Response, typeOverride?: string, slugOverride?: string) {
  const { listingId, listingModel = "BusinessListing", listingSlug = "", reason, description, email } =
    req.body || {};

  const targetType = typeOverride || listingModel || "BusinessListing";
  const targetSlugOrId = slugOverride || listingSlug || (listingId ? String(listingId) : "");

  if (!targetSlugOrId) {
    throw new BadRequestError("Listing identifier (slug or id) is required");
  }

  const resolved = await resolveListingByType(targetType, targetSlugOrId);
  if (!resolved) {
    throw new NotFoundError(`Listing '${targetSlugOrId}' of type '${targetType}' not found`);
  }

  // Match AE 24-hour IP deduplication per listing
  const ipAddress = req.ip || "Unknown";
  const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  if (ipAddress && ipAddress !== "Unknown") {
    const duplicate = await prisma.reportedListing.findFirst({
      where: {
        listingId: resolved.listing.id,
        listingModel: resolved.modelName,
        ipAddress,
        isDeleted: false,
        createdAt: { gte: twentyFourHoursAgo },
      },
      select: { id: true },
    });
    if (duplicate) {
      throw new TooManyRequestsError(
        "You have already reported this listing within the last 24 hours."
      );
    }
  }

  const created = await prisma.reportedListing.create({
    data: {
      listingId: resolved.listing.id,
      listingModel: resolved.modelName,
      listingSlug: resolved.listing.slug,
      reportedById: req.user?.id ? Number(req.user.id) : null,
      reporterEmail: email ? String(email).trim().toLowerCase() : req.user?.email ?? null,
      reason: String(reason).trim(),
      description: description ? String(description).trim().slice(0, 500) : null,
      status: "pending",
      ipAddress,
      userAgent: (req.headers["user-agent"] as string) ?? null,
    },
  });

  sendSuccess(
    res,
    formatReport(created, { title: resolved.title, slug: resolved.listing.slug, publicPath: resolved.publicPath }),
    "Report submitted successfully and sent for admin review",
    201
  );
}

reportRouter.post(
  "/",
  submitLimiter,
  optionalAuth,
  validateRequest({ body: createReportSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    await handleCreateReport(req, res);
  })
);

reportRouter.post(
  "/:type/:slug",
  submitLimiter,
  optionalAuth,
  validateRequest({ body: createReportSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    await handleCreateReport(req, res, String(req.params["type"]), String(req.params["slug"]));
  })
);

reportRouter.patch(
  "/:id",
  requireAuth,
  requireRoles("ADMIN", "MODERATOR"),
  validateRequest({ body: updateReportSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const id = Number(req.params["id"]);
    if (!Number.isInteger(id) || id <= 0) throw new BadRequestError("Invalid report ID");

    const existing = await prisma.reportedListing.findFirst({ where: { id, isDeleted: false } });
    if (!existing) throw new NotFoundError("Report not found");

    const adminId = getRequiredUserId(req);
    const listingAction = req.body?.listingAction || "none";
    const nextStatus = req.body?.status
      ? String(req.body.status)
      : listingAction !== "none"
        ? "action_taken"
        : existing.status;

    const updated = await prisma.reportedListing.update({
      where: { id },
      data: {
        status: nextStatus,
        ...(req.body?.adminNote !== undefined ? { adminNote: req.body.adminNote || null } : {}),
        approvedById: adminId,
        reviewedAt: new Date(),
      },
      include: { reportedBy: { select: { id: true, name: true, email: true } } },
    });

    // Apply optional moderation action directly to the reported listing
    if (listingAction && listingAction !== "none") {
      const modelName = (normalizeListingModel(existing.listingModel) || "BusinessListing") as CanonicalListingModel;
      const delegate = getListingDelegate(modelName);
      if (listingAction === "unpublish") {
        await delegate.update({
          where: { id: existing.listingId },
          data: { isPublished: false },
        }).catch(() => {});
      } else if (listingAction === "reject") {
        await delegate.update({
          where: { id: existing.listingId },
          data: {
            status: "REJECTED",
            isPublished: false,
            isActive: false,
            rejectedById: adminId,
            rejectionReason: req.body?.adminNote || `Rejected due to report: ${existing.reason}`,
          },
        }).catch(() => {});
      } else if (listingAction === "delete") {
        await delegate.update({
          where: { id: existing.listingId },
          data: { isDeleted: true, isPublished: false, deletedAt: new Date() },
        }).catch(() => {});
      }
    }

    const summaries = await batchFetchListingSummaries([updated]);
    const s = summaries.get(`${normalizeListingModel(updated.listingModel) || "BusinessListing"}:${updated.listingId}`);
    sendSuccess(res, formatReport(updated, s, true), "Report updated successfully");
  })
);

reportRouter.delete(
  "/:id",
  requireAuth,
  requireRoles("ADMIN", "MODERATOR"),
  asyncHandler(async (req: Request, res: Response) => {
    const id = Number(req.params["id"]);
    if (!Number.isInteger(id) || id <= 0) throw new BadRequestError("Invalid report ID");
    const existing = await prisma.reportedListing.findFirst({ where: { id, isDeleted: false } });
    if (!existing) throw new NotFoundError("Report not found");

    await prisma.reportedListing.update({
      where: { id },
      data: { isDeleted: true, deletedAt: new Date() },
    });
    sendSuccess(res, { deleted: true }, "Report deleted");
  })
);
