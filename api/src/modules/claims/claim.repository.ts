import { prisma } from "../../lib/prisma.js";
import type { SubmitClaimInput, AdminClaimsQuery } from "./claim.types.js";

export class ClaimRepository {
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

  async findPendingClaim(listingId: number, listingModel: string) {
    return prisma.listingClaim.findFirst({
      where: {
        listingId,
        listingModel,
        status: "pending",
        isDeleted: false,
      },
    });
  }

  async createClaim(
    listingId: number,
    listingModel: string,
    listingSlug: string,
    claimedById: number | null,
    data: SubmitClaimInput,
  ) {
    const cleanCc = (data.countryCode || "+91").trim();
    const formattedCountryCode = cleanCc.startsWith("+") ? cleanCc : `+${cleanCc.replace(/\D/g, "")}`;

    return prisma.listingClaim.create({
      data: {
        listingId,
        listingModel,
        listingSlug,
        claimedById,
        fullName: data.fullName,
        email: data.email,
        countryCode: formattedCountryCode,
        mobileNumber: String(data.mobileNumber),
        idProofImage: data.idProofImage ?? null,
        reasonForClaim: data.reasonForClaim ?? data.message ?? null,
        message: data.message ?? data.reasonForClaim ?? null,
        ipAddress: data.ipAddress ?? null,
        userAgent: data.userAgent ?? null,
      },
    });
  }

  async getLatestClaim(listingId: number, listingModel: string) {
    return prisma.listingClaim.findFirst({
      where: { listingId, listingModel, isDeleted: false },
      orderBy: { createdAt: "desc" },
    });
  }

  async findByUser(userId: number, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const where = { claimedById: userId, isDeleted: false };

    const [claims, total, pendingCount, approvedCount, rejectedCount] = await Promise.all([
      prisma.listingClaim.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.listingClaim.count({ where }),
      prisma.listingClaim.count({ where: { ...where, status: "pending" } }),
      prisma.listingClaim.count({ where: { ...where, status: "approved" } }),
      prisma.listingClaim.count({ where: { ...where, status: "rejected" } }),
    ]);

    return {
      claims,
      total,
      statistics: {
        total,
        pending: pendingCount,
        approved: approvedCount,
        rejected: rejectedCount,
      },
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findAllAdmin(query: AdminClaimsQuery) {
    const page = Math.max(1, query.page || 1);
    const limit = Math.min(100, Math.max(1, query.limit || 20));
    const skip = (page - 1) * limit;

    const where: any = { isDeleted: false };
    if (query.status) where.status = query.status.toLowerCase();
    if (query.listingModel && query.listingModel !== "all") {
      where.listingModel = query.listingModel;
    }

    if (query.search) {
      where.OR = [
        { fullName: { contains: query.search, mode: "insensitive" } },
        { email: { contains: query.search, mode: "insensitive" } },
        { listingSlug: { contains: query.search, mode: "insensitive" } },
        { reasonForClaim: { contains: query.search, mode: "insensitive" } },
        { message: { contains: query.search, mode: "insensitive" } },
      ];
    }

    const [claims, total, pendingCount, approvedCount, rejectedCount] = await Promise.all([
      prisma.listingClaim.findMany({
        where,
        include: {
          claimedBy: { select: { id: true, name: true, email: true } },
          approvedBy: { select: { id: true, name: true, email: true } },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.listingClaim.count({ where }),
      prisma.listingClaim.count({ where: { ...where, status: "pending" } }),
      prisma.listingClaim.count({ where: { ...where, status: "approved" } }),
      prisma.listingClaim.count({ where: { ...where, status: "rejected" } }),
    ]);

    return {
      claims,
      total,
      statistics: {
        total,
        pending: pendingCount,
        approved: approvedCount,
        rejected: rejectedCount,
      },
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findById(claimId: number) {
    return prisma.listingClaim.findFirst({
      where: { id: claimId, isDeleted: false },
    });
  }

  async reviewClaim(
    claimId: number,
    status: "approved" | "rejected",
    adminId?: number,
    adminNote?: string,
  ) {
    return prisma.listingClaim.update({
      where: { id: claimId },
      data: {
        status,
        adminNote: adminNote ?? null,
        approvedById: adminId ?? null,
        reviewedAt: new Date(),
      },
    });
  }

  async transferListingOwnership(listingId: number, listingModel: string, targetUserId: number) {
    if (listingModel === "BusinessListing") {
      return prisma.businessListing.update({
        where: { id: listingId },
        data: {
          createdById: targetUserId,
          isClaimed: true,
          claimedById: targetUserId,
          isVerified: true,
        },
      });
    }

    if (listingModel === "Job") {
      return prisma.jobListing.update({
        where: { id: listingId },
        data: {
          createdById: targetUserId,
          isClaimed: true,
          claimedById: targetUserId,
          isVerified: true,
        },
      });
    }

    if (listingModel === "PropertyListing") {
      return prisma.propertyListing.update({
        where: { id: listingId },
        data: {
          createdById: targetUserId,
          isClaimed: true,
          claimedById: targetUserId,
          isVerified: true,
        },
      });
    }

    if (listingModel === "MarketplaceListing") {
      return prisma.marketplaceListing.update({
        where: { id: listingId },
        data: {
          createdById: targetUserId,
          isClaimed: true,
          claimedById: targetUserId,
          isVerified: true,
        },
      });
    }

    return null;
  }
}

export const claimRepository = new ClaimRepository();
