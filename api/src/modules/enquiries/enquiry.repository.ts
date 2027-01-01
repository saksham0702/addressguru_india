import { prisma } from "../../lib/prisma.js";
import {
  resolveListingByType,
  normalizeListingModel,
  batchFetchListingSummaries,
  type CanonicalListingModel,
} from "../../common/utils/listing-resolver.js";
import type { SendEnquiryInput, MyLeadsQuery, AdminEnquiryQuery } from "./enquiry.types.js";

export class EnquiryRepository {
  async resolveListing(type: string, slug: string) {
    return resolveListingByType(type, slug, { includePlan: true, includeOwner: true });
  }

  async createEnquiry(
    listingId: number,
    listingModel: CanonicalListingModel,
    listingSlug: string,
    listingOwnerId: number | null,
    data: SendEnquiryInput
  ) {
    const cleanCc = (data.countryCode || "+91").trim();
    const ccDigits = cleanCc.replace(/\D/g, "") || "91";
    const formattedCountryCode = `+${ccDigits}`;
    let digits = String(data.mobileNumber).replace(/[^\d]/g, "");
    // Strip leading country code if caller accidentally sent "+91 7017690266" or "917017690266" (when > 10 digits)
    if (digits.length > 10 && digits.startsWith(ccDigits)) {
      digits = digits.slice(ccDigits.length);
    }
    const cleanMobile = digits || String(data.mobileNumber).replace(/^\+\d+\s*/, "").trim();

    return prisma.$transaction(async (tx) => {
      const enquiry = await tx.listingEnquiry.create({
        data: {
          listingId,
          listingModel,
          listingSlug,
          listingOwnerId,
          userId: data.userId ?? null,
          postId: data.postId ?? (listingModel === "BusinessListing" ? listingId : null),
          productId: data.productId ?? (listingModel === "MarketplaceListing" ? listingId : null),
          jobId: data.jobId ?? (listingModel === "Job" ? listingId : null),
          fullName: data.fullName.trim(),
          email: data.email.trim().toLowerCase(),
          countryCode: formattedCountryCode || "+91",
          mobileNumber: cleanMobile,
          message: data.message?.trim() ?? null,
          skills: data.skills?.trim() ?? null,
          exp: data.exp?.trim() ?? null,
          status: "new",
          ipAddress: data.ipAddress ?? null,
          userAgent: data.userAgent ?? null,
        },
      });

      await tx.listingStat.create({
        data: {
          listingId,
          listingModel,
          type: "lead",
          userId: data.userId ?? null,
          ipAddress: data.ipAddress || "Unknown",
          userAgent: data.userAgent ?? null,
        },
      });

      const txDelegate =
        listingModel === "Job"
          ? tx.jobListing
          : listingModel === "PropertyListing"
            ? tx.propertyListing
            : listingModel === "MarketplaceListing"
              ? tx.marketplaceListing
              : tx.businessListing;

      await (txDelegate as any)
        .update({
          where: { id: listingId },
          data: { enquiryCount: { increment: 1 } },
        })
        .catch(() => {});

      if (listingOwnerId) {
        await tx.user
          .update({
            where: { id: listingOwnerId },
            data: { statsTotalLeads: { increment: 1 } },
          })
          .catch(() => {});
      }

      return enquiry;
    });
  }

  async findByOwner(
    userId: number,
    query: MyLeadsQuery & { status?: string | undefined; search?: string | undefined }
  ) {
    const page = Math.max(1, query.page || 1);
    const limit = Math.min(100, Math.max(1, query.limit || 25));
    const skip = (page - 1) * limit;

    const baseOwnerWhere: any = {
      listingOwnerId: userId,
      isDeleted: false,
    };

    const where: any = { ...baseOwnerWhere };

    if (query.category && query.category !== "all") {
      const model = normalizeListingModel(query.category);
      if (model) where.listingModel = model;
    }

    if (query.listingId) {
      where.listingId = Number(query.listingId);
    }

    if (query.status && query.status !== "all") {
      where.status = query.status;
    }

    if (query.search?.trim()) {
      const q = query.search.trim();
      where.OR = [
        { fullName: { contains: q, mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
        { listingSlug: { contains: q, mode: "insensitive" } },
        { mobileNumber: { contains: q, mode: "insensitive" } },
        { message: { contains: q, mode: "insensitive" } },
      ];
    }

    const [enquiries, total, allCount, businessCount, propertyCount, jobCount, marketplaceCount] =
      await Promise.all([
        prisma.listingEnquiry.findMany({
          where,
          include: {
            user: { select: { id: true, name: true, email: true } },
          },
          orderBy: { createdAt: "desc" },
          skip,
          take: limit,
        }),
        prisma.listingEnquiry.count({ where }),
        prisma.listingEnquiry.count({ where: baseOwnerWhere }),
        prisma.listingEnquiry.count({ where: { ...baseOwnerWhere, listingModel: "BusinessListing" } }),
        prisma.listingEnquiry.count({ where: { ...baseOwnerWhere, listingModel: "PropertyListing" } }),
        prisma.listingEnquiry.count({ where: { ...baseOwnerWhere, listingModel: "Job" } }),
        prisma.listingEnquiry.count({ where: { ...baseOwnerWhere, listingModel: "MarketplaceListing" } }),
      ]);

    // Compute per-listing chronological rank (oldest 7 leads unlocked on free plans)
    const listingKeys = new Set(enquiries.map((e) => `${e.listingModel}:${e.listingId}`));
    const rankMap = new Map<number, number>();
    if (listingKeys.size > 0) {
      const orListings = enquiries.reduce<Array<{ listingModel: string; listingId: number }>>((acc, e) => {
        const k = `${e.listingModel}:${e.listingId}`;
        if (!acc.some((x) => `${x.listingModel}:${x.listingId}` === k)) {
          acc.push({ listingModel: e.listingModel, listingId: e.listingId });
        }
        return acc;
      }, []);

      const chronologicalIds = await prisma.listingEnquiry.findMany({
        where: {
          listingOwnerId: userId,
          isDeleted: false,
          OR: orListings,
        },
        select: { id: true, listingId: true, listingModel: true },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      });
      const perListingCounter = new Map<string, number>();
      for (const row of chronologicalIds) {
        const k = `${row.listingModel}:${row.listingId}`;
        const next = (perListingCounter.get(k) || 0) + 1;
        perListingCounter.set(k, next);
        rankMap.set(row.id, next);
      }
    }

    const summaries = await batchFetchListingSummaries(enquiries);

    return {
      enquiries,
      rankMap,
      summaries,
      total,
      categoryCounts: {
        all: allCount,
        business: businessCount,
        properties: propertyCount,
        jobs: jobCount,
        marketplace: marketplaceCount,
      },
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async findByListing(listingId: number, listingModel: string, page = 1, limit = 20, status?: string) {
    const skip = (page - 1) * limit;
    const where: any = {
      listingId,
      listingModel,
      isDeleted: false,
    };
    if (status && status !== "all") where.status = status;

    const [enquiries, total] = await Promise.all([
      prisma.listingEnquiry.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, email: true } },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.listingEnquiry.count({ where }),
    ]);

    return {
      enquiries,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async findAllAdmin(query: AdminEnquiryQuery) {
    const page = Math.max(1, query.page || 1);
    const limit = Math.min(100, Math.max(1, query.limit || 20));
    const skip = (page - 1) * limit;

    const where: any = { isDeleted: false };

    if (query.status && query.status !== "all") where.status = query.status;

    const modelFilterRaw = query.listingModel || query.type;
    if (modelFilterRaw && modelFilterRaw !== "all") {
      const normModel = normalizeListingModel(modelFilterRaw);
      where.listingModel = normModel || modelFilterRaw;
    }

    if (query.search?.trim()) {
      const q = query.search.trim();
      where.OR = [
        { fullName: { contains: q, mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
        { listingSlug: { contains: q, mode: "insensitive" } },
        { message: { contains: q, mode: "insensitive" } },
        { mobileNumber: { contains: q, mode: "insensitive" } },
        { skills: { contains: q, mode: "insensitive" } },
        { exp: { contains: q, mode: "insensitive" } },
      ];
    }

    const [enquiries, total, allCount, businessCount, propertyCount, jobCount, marketplaceCount] =
      await Promise.all([
        prisma.listingEnquiry.findMany({
          where,
          include: {
            listingOwner: { select: { id: true, name: true, email: true, phone: true } },
            user: { select: { id: true, name: true, email: true } },
          },
          orderBy: { createdAt: "desc" },
          skip,
          take: limit,
        }),
        prisma.listingEnquiry.count({ where }),
        prisma.listingEnquiry.count({ where: { isDeleted: false } }),
        prisma.listingEnquiry.count({ where: { isDeleted: false, listingModel: "BusinessListing" } }),
        prisma.listingEnquiry.count({ where: { isDeleted: false, listingModel: "PropertyListing" } }),
        prisma.listingEnquiry.count({ where: { isDeleted: false, listingModel: "Job" } }),
        prisma.listingEnquiry.count({ where: { isDeleted: false, listingModel: "MarketplaceListing" } }),
      ]);

    const summaries = await batchFetchListingSummaries(enquiries);
    const hydrated = enquiries.map((e) => {
      const s = summaries.get(`${normalizeListingModel(e.listingModel) || "BusinessListing"}:${e.listingId}`);
      return {
        ...e,
        listingTitle: s?.title || e.listingSlug || "Listing",
        listingPublicPath: s?.publicPath || `/${e.listingSlug || ""}`,
        isPaidPlan: Boolean(s?.isPaidPlan),
        listingOwner: e.listingOwner || s?.owner || null,
      };
    });

    return {
      enquiries: hydrated,
      total,
      counts: {
        all: allCount,
        business: businessCount,
        properties: propertyCount,
        jobs: jobCount,
        marketplace: marketplaceCount,
      },
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async findById(enquiryId: number) {
    return prisma.listingEnquiry.findFirst({
      where: { id: enquiryId, isDeleted: false },
    });
  }

  async updateStatus(enquiryId: number, status: string) {
    const updated = await prisma.listingEnquiry.update({
      where: { id: enquiryId },
      data: { status },
    });

    // Mirror status change onto JobApplication when applicable (AE parity)
    if (updated.listingModel === "Job" && updated.email) {
      const jobAppStatusMap: Record<string, string> = {
        accepted: "shortlisted",
        pending: "pending",
        reviewing: "reviewing",
        shortlisted: "shortlisted",
        interview: "interview",
        offered: "offered",
        hired: "hired",
        rejected: "rejected",
        withdrawn: "withdrawn",
      };
      const mapped = jobAppStatusMap[status.toLowerCase()];
      if (mapped) {
        await prisma.jobApplication
          .updateMany({
            where: {
              jobId: updated.listingId,
              email: { equals: updated.email, mode: "insensitive" },
              isDeleted: false,
            },
            data: { status: mapped },
          })
          .catch(() => {});
      }
    }

    return updated;
  }
}

export const enquiryRepository = new EnquiryRepository();
