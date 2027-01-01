import { prisma } from "../../lib/prisma.js";
import {
  resolveListingByType,
  normalizeListingModel,
  batchFetchListingSummaries,
  formatMediaAccessUrl,
  getListingDelegate,
  type CanonicalListingModel,
} from "../../common/utils/listing-resolver.js";
import type { SubmitClaimInput, AdminClaimsQuery } from "./claim.types.js";

function formatClaimRow(c: any, summary?: any) {
  const proofUrl = formatMediaAccessUrl(c.idProofImage);
  return {
    ...c,
    id: c.id,
    listingId: c.listingId,
    listingModel: c.listingModel,
    listingSlug: c.listingSlug || summary?.slug || "",
    listingTitle: summary?.title || c.listingSlug || "Listing",
    listingPublicPath: summary?.publicPath || `/${c.listingSlug || ""}`,
    listingImage: summary?.image || null,
    listingIsClaimed: Boolean(summary?.isClaimed),
    currentOwner: summary?.owner || null,
    proofDocument: proofUrl,
    proofDocumentUrl: proofUrl,
    idProofImage: c.idProofImage || null,
  };
}

export class ClaimRepository {
  async resolveListing(type: string, slug: string) {
    return resolveListingByType(type, slug);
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
    data: SubmitClaimInput
  ) {
    const cleanCc = (data.countryCode || "+91").trim();
    const formattedCountryCode = cleanCc.startsWith("+")
      ? cleanCc
      : `+${cleanCc.replace(/\D/g, "")}`;

    return prisma.listingClaim.create({
      data: {
        listingId,
        listingModel,
        listingSlug,
        claimedById,
        fullName: data.fullName.trim(),
        email: data.email.trim().toLowerCase(),
        countryCode: formattedCountryCode || "+91",
        mobileNumber: String(data.mobileNumber).replace(/[^\d]/g, "") || String(data.mobileNumber).trim(),
        idProofImage: data.idProofImage ?? null,
        reasonForClaim: (data.reasonForClaim ?? data.message ?? "").trim() || null,
        message: (data.message ?? data.reasonForClaim ?? "").trim() || null,
        status: "pending",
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

  async findUserByEmail(email: string) {
    return prisma.user.findFirst({
      where: {
        email: { equals: email.trim().toLowerCase(), mode: "insensitive" },
        deletedAt: null,
      },
      select: { id: true, name: true, email: true },
    });
  }

  async findByUser(userId: number, page = 1, limit = 20, status?: string) {
    const safePage = Math.max(1, page || 1);
    const safeLimit = Math.min(100, Math.max(1, limit || 20));
    const skip = (safePage - 1) * safeLimit;
    const baseWhere = { claimedById: userId, isDeleted: false };
    const where: any = { ...baseWhere };
    if (status && status !== "all") where.status = status.toLowerCase();

    const [claims, total, allCount, pendingCount, approvedCount, rejectedCount] =
      await Promise.all([
        prisma.listingClaim.findMany({
          where,
          orderBy: { createdAt: "desc" },
          skip,
          take: safeLimit,
        }),
        prisma.listingClaim.count({ where }),
        prisma.listingClaim.count({ where: baseWhere }),
        prisma.listingClaim.count({ where: { ...baseWhere, status: "pending" } }),
        prisma.listingClaim.count({ where: { ...baseWhere, status: "approved" } }),
        prisma.listingClaim.count({ where: { ...baseWhere, status: "rejected" } }),
      ]);

    const summaries = await batchFetchListingSummaries(claims);
    const hydrated = claims.map((c) =>
      formatClaimRow(c, summaries.get(`${normalizeListingModel(c.listingModel) || "BusinessListing"}:${c.listingId}`))
    );

    return {
      claims: hydrated,
      total,
      statistics: {
        total: allCount,
        pending: pendingCount,
        approved: approvedCount,
        rejected: rejectedCount,
      },
      pagination: {
        total,
        page: safePage,
        limit: safeLimit,
        totalPages: Math.max(1, Math.ceil(total / safeLimit)),
      },
    };
  }

  async findAllAdmin(query: AdminClaimsQuery) {
    const page = Math.max(1, query.page || 1);
    const limit = Math.min(100, Math.max(1, query.limit || 20));
    const skip = (page - 1) * limit;

    const baseWhere: any = { isDeleted: false };
    if (query.listingModel && query.listingModel !== "all") {
      const normModel = normalizeListingModel(query.listingModel);
      baseWhere.listingModel = normModel || query.listingModel;
    }

    if (query.search?.trim()) {
      const q = query.search.trim();
      baseWhere.OR = [
        { fullName: { contains: q, mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
        { listingSlug: { contains: q, mode: "insensitive" } },
        { mobileNumber: { contains: q, mode: "insensitive" } },
        { reasonForClaim: { contains: q, mode: "insensitive" } },
        { message: { contains: q, mode: "insensitive" } },
      ];
    }

    const where: any = { ...baseWhere };
    if (query.status && query.status !== "all") {
      where.status = query.status.toLowerCase();
    }

    const [claims, total, allCount, pendingCount, approvedCount, rejectedCount] =
      await Promise.all([
        prisma.listingClaim.findMany({
          where,
          include: {
            claimedBy: { select: { id: true, name: true, email: true, phone: true } },
            approvedBy: { select: { id: true, name: true, email: true } },
          },
          orderBy: { createdAt: "desc" },
          skip,
          take: limit,
        }),
        prisma.listingClaim.count({ where }),
        prisma.listingClaim.count({ where: baseWhere }),
        prisma.listingClaim.count({ where: { ...baseWhere, status: "pending" } }),
        prisma.listingClaim.count({ where: { ...baseWhere, status: "approved" } }),
        prisma.listingClaim.count({ where: { ...baseWhere, status: "rejected" } }),
      ]);

    const summaries = await batchFetchListingSummaries(claims);
    const hydrated = claims.map((c) =>
      formatClaimRow(c, summaries.get(`${normalizeListingModel(c.listingModel) || "BusinessListing"}:${c.listingId}`))
    );

    return {
      claims: hydrated,
      total,
      statistics: {
        total: allCount,
        pending: pendingCount,
        approved: approvedCount,
        rejected: rejectedCount,
      },
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async findById(claimId: number) {
    return prisma.listingClaim.findFirst({
      where: { id: claimId, isDeleted: false },
      include: {
        claimedBy: { select: { id: true, name: true, email: true } },
      },
    });
  }

  async reviewAndMaybeTransferTx(params: {
    claimId: number;
    listingId: number;
    listingModel: string;
    status: "approved" | "rejected";
    targetUserId: number | null;
    adminId: number;
    adminNote?: string | null;
  }) {
    const canonicalModel = (normalizeListingModel(params.listingModel) || "BusinessListing") as CanonicalListingModel;
    return prisma.$transaction(async (tx) => {
      const updatedClaim = await tx.listingClaim.update({
        where: { id: params.claimId },
        data: {
          status: params.status,
          ...(params.adminNote !== undefined ? { adminNote: params.adminNote } : {}),
          approvedById: params.adminId,
          reviewedAt: new Date(),
          ...(params.status === "approved" && params.targetUserId
            ? { claimedById: params.targetUserId }
            : {}),
        },
        include: {
          claimedBy: { select: { id: true, name: true, email: true } },
          approvedBy: { select: { id: true, name: true, email: true } },
        },
      });

      if (params.status === "approved" && params.targetUserId) {
        const txDelegate =
          canonicalModel === "Job"
            ? tx.jobListing
            : canonicalModel === "PropertyListing"
              ? tx.propertyListing
              : canonicalModel === "MarketplaceListing"
                ? tx.marketplaceListing
                : tx.businessListing;

        await (txDelegate as any).update({
          where: { id: params.listingId },
          data: {
            createdById: params.targetUserId,
            isClaimed: true,
            claimedById: params.targetUserId,
            isVerified: true,
          },
        });

        // Reject any other competing pending claims for this listing
        await tx.listingClaim.updateMany({
          where: {
            listingId: params.listingId,
            listingModel: canonicalModel,
            status: "pending",
            id: { not: params.claimId },
            isDeleted: false,
          },
          data: {
            status: "rejected",
            adminNote: "Another claim for this listing was approved.",
            approvedById: params.adminId,
            reviewedAt: new Date(),
          },
        });
      }

      return updatedClaim;
    });
  }

  async appendAdminNote(claimId: number, adminId: number, noteEntry: string) {
    const existing = await prisma.listingClaim.findFirst({
      where: { id: claimId, isDeleted: false },
      select: { adminNote: true },
    });
    const combined = existing?.adminNote
      ? `${existing.adminNote}\n${noteEntry}`
      : noteEntry;

    return prisma.listingClaim.update({
      where: { id: claimId },
      data: {
        adminNote: combined.slice(0, 4000),
        approvedById: adminId,
      },
    });
  }

  async getListingTitleAndUrl(listingId: number, listingModel: string) {
    const canonicalModel = normalizeListingModel(listingModel) || "BusinessListing";
    const delegate = getListingDelegate(canonicalModel);
    const row = await delegate.findUnique({ where: { id: listingId } });
    return {
      title: row?.businessName || row?.title || row?.slug || "Listing",
      slug: row?.slug || "",
      model: canonicalModel,
    };
  }
}

export const claimRepository = new ClaimRepository();
