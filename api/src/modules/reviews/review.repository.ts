import { prisma } from "../../lib/prisma.js";
import {
  resolveListingByType,
  normalizeListingModel,
  batchFetchListingSummaries,
  resolveOwnerListingRefs,
  recalculateListingRating,
} from "../../common/utils/listing-resolver.js";
import type { SubmitReviewInput, ReviewFilterQuery } from "./review.types.js";

function formatPublicReview(r: any) {
  return {
    id: String(r.id),
    listingId: String(r.listingId),
    listingModel: r.listingModel,
    listingSlug: r.listingSlug,
    reviewerName: r.fullName,
    rating: r.rating,
    comment: r.reviewText || "",
    reviewText: r.reviewText || "",
    status: r.status,
    createdAt: r.createdAt,
  };
}

function formatModerationReview(r: any, summary?: any) {
  return {
    id: r.id,
    listingId: r.listingId,
    listingModel: r.listingModel,
    listingSlug: r.listingSlug || summary?.slug || "",
    listingTitle: summary?.title || r.listingSlug || "Listing",
    listingPublicPath: summary?.publicPath || `/${r.listingSlug || ""}`,
    owner: summary?.owner || null,
    fullName: r.fullName,
    reviewerName: r.fullName,
    email: r.email,
    reviewerEmail: r.email,
    rating: r.rating,
    reviewText: r.reviewText || "",
    comment: r.reviewText || "",
    status: r.status,
    approvedBy: r.approvedBy || null,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  };
}

export class ReviewRepository {
  async resolveListing(type: string, slug: string) {
    return resolveListingByType(type, slug);
  }

  async findExistingReview(listingId: number, listingModel: string, email: string) {
    const cleanEmail = email.trim().toLowerCase();
    return prisma.listingReview.findFirst({
      where: {
        listingId,
        listingModel,
        email: { equals: cleanEmail, mode: "insensitive" },
      },
    });
  }

  async createOrRestoreReview(
    listingId: number,
    listingModel: string,
    listingSlug: string,
    reviewerId: number | null,
    data: SubmitReviewInput,
    restoreExistingId?: number
  ) {
    const cleanEmail = data.email.trim().toLowerCase();
    const review = restoreExistingId
      ? await prisma.listingReview.update({
          where: { id: restoreExistingId },
          data: {
            reviewerId,
            fullName: data.fullName.trim(),
            rating: data.rating,
            reviewText: data.reviewText?.trim() ?? null,
            status: "pending",
            approvedById: null,
            isDeleted: false,
            deletedAt: null,
            ipAddress: data.ipAddress ?? null,
            userAgent: data.userAgent ?? null,
          },
        })
      : await prisma.listingReview.create({
          data: {
            listingId,
            listingModel,
            listingSlug,
            reviewerId,
            fullName: data.fullName.trim(),
            email: cleanEmail,
            rating: data.rating,
            reviewText: data.reviewText?.trim() ?? null,
            status: "pending",
            ipAddress: data.ipAddress ?? null,
            userAgent: data.userAgent ?? null,
          },
        });

    await prisma.listingStat
      .create({
        data: {
          listingId,
          listingModel,
          type: "review",
          userId: reviewerId,
          ipAddress: data.ipAddress || "Unknown",
          userAgent: data.userAgent ?? null,
        },
      })
      .catch(() => {});

    return review;
  }

  async findApprovedByListing(listingId: number, listingModel: string, page = 1, limit = 20, sort = "newest") {
    const safePage = Math.max(1, page || 1);
    const safeLimit = Math.min(50, Math.max(1, limit || 20));
    const skip = (safePage - 1) * safeLimit;
    const where = {
      listingId,
      listingModel,
      status: "approved",
      isDeleted: false,
    };

    const orderBy: any =
      sort === "oldest"
        ? { createdAt: "asc" }
        : sort === "highest"
          ? [{ rating: "desc" }, { createdAt: "desc" }]
          : sort === "lowest"
            ? [{ rating: "asc" }, { createdAt: "desc" }]
            : { createdAt: "desc" };

    const [reviews, total, aggregate, distRows] = await Promise.all([
      prisma.listingReview.findMany({
        where,
        orderBy,
        skip,
        take: safeLimit,
        select: {
          id: true,
          listingId: true,
          listingModel: true,
          listingSlug: true,
          fullName: true,
          rating: true,
          reviewText: true,
          status: true,
          createdAt: true,
        },
      }),
      prisma.listingReview.count({ where }),
      prisma.listingReview.aggregate({
        where,
        _avg: { rating: true },
      }),
      prisma.listingReview.groupBy({
        by: ["rating"],
        where,
        _count: { id: true },
      }),
    ]);

    const distribution: Record<string, number> = { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 };
    for (const d of distRows) {
      distribution[String(d.rating)] = Number(d._count.id || 0);
    }

    return {
      reviews: reviews.map(formatPublicReview),
      total,
      averageRating: aggregate._avg.rating ? Number(Number(aggregate._avg.rating).toFixed(1)) : 0,
      distribution,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    };
  }

  async findByOwner(userId: number, query: { page?: number | undefined; limit?: number | undefined; status?: string | undefined; listingModel?: string | undefined }) {
    const page = Math.max(1, query.page || 1);
    const limit = Math.min(100, Math.max(1, query.limit || 20));
    const skip = (page - 1) * limit;

    const ownerRefs = await resolveOwnerListingRefs(userId);
    if (!ownerRefs.length) {
      return {
        reviews: [],
        total: 0,
        averageRating: 0,
        counts: { total: 0, pending: 0, approved: 0, rejected: 0 },
        page,
        limit,
        totalPages: 1,
      };
    }

    const filterModel = query.listingModel && query.listingModel !== "all"
      ? normalizeListingModel(query.listingModel)
      : null;

    const orClauses = ownerRefs
      .filter((ref) => !filterModel || ref.listingModel === filterModel)
      .map((ref) => ({ listingModel: ref.listingModel, listingId: { in: ref.ids } }));

    if (!orClauses.length) {
      return {
        reviews: [],
        total: 0,
        averageRating: 0,
        counts: { total: 0, pending: 0, approved: 0, rejected: 0 },
        page,
        limit,
        totalPages: 1,
      };
    }

    const baseWhere: any = { isDeleted: false, OR: orClauses };
    const where: any = { ...baseWhere };
    if (query.status && query.status !== "all") where.status = query.status.toLowerCase();

    const [rows, total, allCount, pendingCount, approvedCount, rejectedCount, avgAgg] =
      await Promise.all([
        prisma.listingReview.findMany({
          where,
          orderBy: { createdAt: "desc" },
          skip,
          take: limit,
        }),
        prisma.listingReview.count({ where }),
        prisma.listingReview.count({ where: baseWhere }),
        prisma.listingReview.count({ where: { ...baseWhere, status: "pending" } }),
        prisma.listingReview.count({ where: { ...baseWhere, status: "approved" } }),
        prisma.listingReview.count({ where: { ...baseWhere, status: "rejected" } }),
        prisma.listingReview.aggregate({
          where: { ...baseWhere, status: "approved" },
          _avg: { rating: true },
        }),
      ]);

    const summaries = await batchFetchListingSummaries(rows);
    const reviews = rows.map((r) => {
      const mod = formatModerationReview(
        r,
        summaries.get(`${normalizeListingModel(r.listingModel) || "BusinessListing"}:${r.listingId}`)
      );
      // Do not expose reviewer email to non-admin owners
      delete (mod as any).email;
      delete (mod as any).reviewerEmail;
      return mod;
    });

    return {
      reviews,
      total,
      averageRating: avgAgg._avg.rating ? Number(Number(avgAgg._avg.rating).toFixed(1)) : 0,
      counts: {
        total: allCount,
        pending: pendingCount,
        approved: approvedCount,
        rejected: rejectedCount,
      },
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async findAllAdmin(query: ReviewFilterQuery & { search?: string | undefined }) {
    const page = Math.max(1, query.page || 1);
    const limit = Math.min(100, Math.max(1, query.limit || 20));
    const skip = (page - 1) * limit;

    const baseWhere: any = { isDeleted: false };
    if (query.listingModel && query.listingModel !== "all") {
      baseWhere.listingModel = normalizeListingModel(query.listingModel) || query.listingModel;
    }
    if (query.search?.trim()) {
      const q = query.search.trim();
      baseWhere.OR = [
        { fullName: { contains: q, mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
        { listingSlug: { contains: q, mode: "insensitive" } },
        { reviewText: { contains: q, mode: "insensitive" } },
      ];
    }

    const where: any = { ...baseWhere };
    if (query.status && query.status !== "all") {
      where.status = query.status.toLowerCase();
    }

    const [rows, total, allCount, pendingCount, approvedCount, rejectedCount, avgAgg] =
      await Promise.all([
        prisma.listingReview.findMany({
          where,
          include: {
            reviewer: { select: { id: true, name: true, email: true } },
            approvedBy: { select: { id: true, name: true, email: true } },
          },
          orderBy: { createdAt: "desc" },
          skip,
          take: limit,
        }),
        prisma.listingReview.count({ where }),
        prisma.listingReview.count({ where: baseWhere }),
        prisma.listingReview.count({ where: { ...baseWhere, status: "pending" } }),
        prisma.listingReview.count({ where: { ...baseWhere, status: "approved" } }),
        prisma.listingReview.count({ where: { ...baseWhere, status: "rejected" } }),
        prisma.listingReview.aggregate({
          where: { ...baseWhere, status: "approved" },
          _avg: { rating: true },
        }),
      ]);

    const summaries = await batchFetchListingSummaries(rows);
    const reviews = rows.map((r) =>
      formatModerationReview(
        r,
        summaries.get(`${normalizeListingModel(r.listingModel) || "BusinessListing"}:${r.listingId}`)
      )
    );

    return {
      reviews,
      total,
      averageRating: avgAgg._avg.rating ? Number(Number(avgAgg._avg.rating).toFixed(1)) : 0,
      counts: {
        total: allCount,
        pending: pendingCount,
        approved: approvedCount,
        rejected: rejectedCount,
      },
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async findById(reviewId: number) {
    return prisma.listingReview.findFirst({
      where: { id: reviewId, isDeleted: false },
    });
  }

  async updateStatus(reviewId: number, status: string, adminId?: number) {
    const normStatus = status.toLowerCase();
    const updated = await prisma.listingReview.update({
      where: { id: reviewId },
      data: {
        status: normStatus,
        approvedById: normStatus === "approved" ? adminId ?? null : null,
      },
    });
    await recalculateListingRating(updated.listingId, updated.listingModel);
    return updated;
  }

  async softDelete(reviewId: number) {
    const updated = await prisma.listingReview.update({
      where: { id: reviewId },
      data: { isDeleted: true, deletedAt: new Date() },
    });
    await recalculateListingRating(updated.listingId, updated.listingModel);
    return updated;
  }
}

export const reviewRepository = new ReviewRepository();
