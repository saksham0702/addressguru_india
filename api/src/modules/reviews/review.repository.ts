import { prisma } from "../../lib/prisma.js";
import type { SubmitReviewInput, ReviewFilterQuery } from "./review.types.js";

export class ReviewRepository {
  async resolveListing(type: string, slug: string) {
    const norm = type.toLowerCase().replace(/s$/, "");

    if (norm === "business") {
      const listing = await prisma.businessListing.findFirst({
        where: { slug, isDeleted: false },
      });
      return listing ? { listing, modelName: "BusinessListing" } : null;
    }

    if (norm === "job") {
      const listing = await prisma.jobListing.findFirst({
        where: { slug, isDeleted: false },
      });
      return listing ? { listing, modelName: "Job" } : null;
    }

    if (norm === "property") {
      const listing = await prisma.propertyListing.findFirst({
        where: { slug, isDeleted: false },
      });
      return listing ? { listing, modelName: "PropertyListing" } : null;
    }

    if (norm === "marketplace" || norm === "market") {
      const listing = await prisma.marketplaceListing.findFirst({
        where: { slug, isDeleted: false },
      });
      return listing ? { listing, modelName: "MarketplaceListing" } : null;
    }

    return null;
  }

  async findExistingReview(listingId: number, listingModel: string, email: string) {
    return prisma.listingReview.findUnique({
      where: {
        listingId_listingModel_email: {
          listingId,
          listingModel,
          email,
        },
      },
    });
  }

  async createReview(
    listingId: number,
    listingModel: string,
    listingSlug: string,
    reviewerId: number | null,
    data: SubmitReviewInput,
  ) {
    return prisma.listingReview.create({
      data: {
        listingId,
        listingModel,
        listingSlug,
        reviewerId,
        fullName: data.fullName,
        email: data.email,
        rating: data.rating,
        reviewText: data.reviewText ?? null,
        status: "pending",
        ipAddress: data.ipAddress ?? null,
        userAgent: data.userAgent ?? null,
      },
    });
  }

  async findApprovedByListing(listingId: number, listingModel: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const where = {
      listingId,
      listingModel,
      status: "approved",
      isDeleted: false,
    };

    const [reviews, total, aggregate] = await Promise.all([
      prisma.listingReview.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.listingReview.count({ where }),
      prisma.listingReview.aggregate({
        where,
        _avg: { rating: true },
      }),
    ]);

    return {
      reviews,
      total,
      averageRating: aggregate._avg.rating ? Number(aggregate._avg.rating.toFixed(1)) : 0,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findAllAdmin(query: ReviewFilterQuery) {
    const page = Math.max(1, query.page || 1);
    const limit = Math.min(100, Math.max(1, query.limit || 20));
    const skip = (page - 1) * limit;

    const where: any = { isDeleted: false };
    if (query.status) where.status = query.status.toLowerCase();
    if (query.listingModel) where.listingModel = query.listingModel;

    const [reviews, total, pendingCount, approvedCount, rejectedCount] = await Promise.all([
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
      prisma.listingReview.count({ where: { ...where, status: "pending" } }),
      prisma.listingReview.count({ where: { ...where, status: "approved" } }),
      prisma.listingReview.count({ where: { ...where, status: "rejected" } }),
    ]);

    return {
      reviews,
      total,
      counts: {
        total,
        pending: pendingCount,
        approved: approvedCount,
        rejected: rejectedCount,
      },
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async updateStatus(reviewId: number, status: string, adminId?: number) {
    return prisma.listingReview.update({
      where: { id: reviewId },
      data: {
        status: status.toLowerCase(),
        approvedById: adminId ?? null,
      },
    });
  }
}

export const reviewRepository = new ReviewRepository();
