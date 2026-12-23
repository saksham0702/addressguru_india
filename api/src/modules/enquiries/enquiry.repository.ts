import { prisma } from "../../lib/prisma.js";
import type { SendEnquiryInput, MyLeadsQuery, AdminEnquiryQuery } from "./enquiry.types.js";

export class EnquiryRepository {
  async resolveListing(type: string, slug: string) {
    const norm = type.toLowerCase().replace(/s$/, "");

    if (norm === "business") {
      const listing = await prisma.businessListing.findFirst({
        where: { slug, isDeleted: false },
        include: { plan: true },
      });
      return listing ? { listing, modelName: "BusinessListing" } : null;
    }

    if (norm === "job") {
      const listing = await prisma.jobListing.findFirst({
        where: { slug, isDeleted: false },
        include: { plan: true },
      });
      return listing ? { listing, modelName: "Job" } : null;
    }

    if (norm === "property") {
      const listing = await prisma.propertyListing.findFirst({
        where: { slug, isDeleted: false },
        include: { plan: true },
      });
      return listing ? { listing, modelName: "PropertyListing" } : null;
    }

    if (norm === "marketplace" || norm === "market") {
      const listing = await prisma.marketplaceListing.findFirst({
        where: { slug, isDeleted: false },
        include: { plan: true },
      });
      return listing ? { listing, modelName: "MarketplaceListing" } : null;
    }

    return null;
  }

  async createEnquiry(
    listingId: number,
    listingModel: string,
    listingSlug: string,
    listingOwnerId: number | null,
    data: SendEnquiryInput,
  ) {
    const cleanCc = (data.countryCode || "+91").trim();
    const formattedCountryCode = cleanCc.startsWith("+") ? cleanCc : `+${cleanCc.replace(/\D/g, "")}`;

    const enquiry = await prisma.listingEnquiry.create({
      data: {
        listingId,
        listingModel,
        listingSlug,
        listingOwnerId,
        userId: data.userId ?? null,
        postId: data.postId ?? (listingModel === "BusinessListing" ? listingId : null),
        productId: data.productId ?? (listingModel === "MarketplaceListing" ? listingId : null),
        jobId: data.jobId ?? (listingModel === "Job" ? listingId : null),
        fullName: data.fullName,
        email: data.email,
        countryCode: formattedCountryCode,
        mobileNumber: String(data.mobileNumber),
        message: data.message ?? null,
        skills: data.skills ?? null,
        exp: data.exp ?? null,
        ipAddress: data.ipAddress ?? null,
        userAgent: data.userAgent ?? null,
      },
    });

    // Automatically record a 'lead' event in listing stats
    await prisma.listingStat.create({
      data: {
        listingId,
        listingModel,
        type: "lead",
        userId: listingOwnerId,
        ipAddress: data.ipAddress || "Unknown",
        userAgent: data.userAgent ?? null,
      },
    });

    return enquiry;
  }

  async findByOwner(userId: number, query: MyLeadsQuery) {
    const page = Math.max(1, query.page || 1);
    const limit = Math.min(100, Math.max(1, query.limit || 50));
    const skip = (page - 1) * limit;

    const where: any = {
      listingOwnerId: userId,
      isDeleted: false,
    };

    if (query.listingId) {
      where.listingId = Number(query.listingId);
    }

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

    return { enquiries, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findByListing(listingId: number, listingModel: string, page = 1, limit = 20, status?: string) {
    const skip = (page - 1) * limit;
    const where: any = {
      listingId,
      listingModel,
      isDeleted: false,
    };
    if (status) where.status = status;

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

    return { enquiries, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findAllAdmin(query: AdminEnquiryQuery) {
    const page = Math.max(1, query.page || 1);
    const limit = Math.min(100, Math.max(1, query.limit || 20));
    const skip = (page - 1) * limit;

    const where: any = { isDeleted: false };

    if (query.status) where.status = query.status;
    if (query.listingModel && query.listingModel !== "all") {
      where.listingModel = query.listingModel;
    }

    if (query.search) {
      where.OR = [
        { fullName: { contains: query.search, mode: "insensitive" } },
        { email: { contains: query.search, mode: "insensitive" } },
        { listingSlug: { contains: query.search, mode: "insensitive" } },
        { message: { contains: query.search, mode: "insensitive" } },
        { mobileNumber: { contains: query.search, mode: "insensitive" } },
        { skills: { contains: query.search, mode: "insensitive" } },
        { exp: { contains: query.search, mode: "insensitive" } },
      ];
    }

    const [enquiries, total, businessCount, propertyCount, jobCount, marketplaceCount] =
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
        prisma.listingEnquiry.count({ where: { isDeleted: false, listingModel: "BusinessListing" } }),
        prisma.listingEnquiry.count({ where: { isDeleted: false, listingModel: "PropertyListing" } }),
        prisma.listingEnquiry.count({ where: { isDeleted: false, listingModel: "Job" } }),
        prisma.listingEnquiry.count({ where: { isDeleted: false, listingModel: "MarketplaceListing" } }),
      ]);

    return {
      enquiries,
      total,
      counts: {
        all: total,
        business: businessCount,
        properties: propertyCount,
        jobs: jobCount,
        marketplace: marketplaceCount,
      },
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async updateStatus(enquiryId: number, status: string) {
    return prisma.listingEnquiry.update({
      where: { id: enquiryId },
      data: { status },
    });
  }
}

export const enquiryRepository = new EnquiryRepository();
