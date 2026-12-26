import { prisma } from "../../lib/prisma.js";
import type {
  CreatePropertyListingInput,
  UpdatePropertyListingInput,
  PropertyListingFilterQuery,
} from "./property.types.js";

export class PropertyRepository {
  async findAll(query: PropertyListingFilterQuery) {
    const page = Math.max(1, query.page || 1);
    const limit = Math.min(50, Math.max(1, query.limit || 10));
    const skip = (page - 1) * limit;

    const where: any = { isDeleted: false };

    if (query.categoryId) where.categoryId = query.categoryId;
    if (query.subCategoryId) where.subCategoryId = query.subCategoryId;
    if (query.cityId) where.cityId = query.cityId;
    if ((query as any).categorySlug && String((query as any).categorySlug).toLowerCase() !== "all") {
      where.category = {
        is: { slug: { equals: String((query as any).categorySlug).toLowerCase(), mode: "insensitive" } },
      };
    }
    if ((query as any).citySlug && !["all", "india"].includes(String((query as any).citySlug).toLowerCase())) {
      const cs = String((query as any).citySlug).toLowerCase().replace(/\s+/g, "-");
      where.city = {
        is: {
          OR: [
            { slug: { equals: cs, mode: "insensitive" } },
            { name: { equals: String((query as any).citySlug), mode: "insensitive" } },
          ],
        },
      };
    }
    if (query.purpose) where.purpose = { contains: query.purpose, mode: "insensitive" };
    if (query.isPublished !== undefined) where.isPublished = query.isPublished;
    if (query.isVerified !== undefined) where.isVerified = query.isVerified;
    if (query.isSold !== undefined) where.isSold = query.isSold;
    if (query.provider) where.provider = query.provider;

    if (query.status) {
      where.status = String(query.status).toUpperCase();
    }

    if (query.priceMin !== undefined || query.priceMax !== undefined) {
      where.priceAmount = {};
      if (query.priceMin !== undefined) where.priceAmount.gte = query.priceMin;
      if (query.priceMax !== undefined) where.priceAmount.lte = query.priceMax;
    }

    if (query.paymentModes && query.paymentModes.length > 0) {
      where.paymentModes = { hasSome: query.paymentModes };
    }

    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: "insensitive" } },
        { description: { contains: query.search, mode: "insensitive" } },
        { address: { contains: query.search, mode: "insensitive" } },
        { locality: { contains: query.search, mode: "insensitive" } },
      ];
    }

    const [listings, total, totalAll, totalPending, totalApproved, totalRejected] =
      await Promise.all([
        prisma.propertyListing.findMany({
          where,
          include: {
            category: { select: { id: true, name: true, slug: true, iconSvg: true } },
            city: { select: { id: true, name: true, slug: true } },
            plan: { select: { id: true, name: true, slug: true } },
            createdBy: { select: { id: true, name: true, email: true, phone: true, avatar: true } },
            approvedBy: { select: { id: true, name: true, email: true } },
            rejectedBy: { select: { id: true, name: true, email: true } },
          },
          orderBy: [{ paid: "desc" }, { isFeatured: "desc" }, { createdAt: "desc" }],
          skip,
          take: limit,
        }),
        prisma.propertyListing.count({ where }),
        prisma.propertyListing.count({ where: { isDeleted: false } }),
        prisma.propertyListing.count({ where: { isDeleted: false, status: "PENDING" } }),
        prisma.propertyListing.count({ where: { isDeleted: false, status: "APPROVED" } }),
        prisma.propertyListing.count({ where: { isDeleted: false, status: "REJECTED" } }),
      ]);

    return {
      listings,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      totalAll,
      statusCounts: {
        pending: totalPending,
        approved: totalApproved,
        rejected: totalRejected,
      },
    };
  }

  async findById(id: number) {
    return prisma.propertyListing.findFirst({
      where: { id, isDeleted: false },
      include: {
        category: true,
        city: true,
        plan: true,
        createdBy: { select: { id: true, name: true, email: true, phone: true, avatar: true } },
      },
    });
  }

  async findBySlug(slug: string) {
    return prisma.propertyListing.findFirst({
      where: { slug, isDeleted: false },
      include: {
        category: true,
        city: true,
        plan: true,
        createdBy: { select: { id: true, name: true, email: true, phone: true, avatar: true } },
      },
    });
  }

  async findBySlugOrId(identifier: string | number) {
    const str = String(identifier).trim();
    const isNum = !Number.isNaN(Number(str)) && !str.includes("-");
    if (isNum) {
      const byId = await this.findById(Number(str));
      if (byId) return byId;
    }
    return this.findBySlug(str);
  }

  async findByUser(userId: number, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const where = { createdById: userId, isDeleted: false };

    const [listings, total, pendingCount, approvedCount, rejectedCount, publishedCount, verifiedCount] =
      await Promise.all([
        prisma.propertyListing.findMany({
          where,
          include: {
            category: { select: { id: true, name: true, iconSvg: true } },
            city: { select: { id: true, name: true } },
            plan: { select: { id: true, name: true } },
            createdBy: { select: { id: true, name: true, email: true, phone: true, avatar: true } },
          },
          orderBy: [{ paid: "desc" }, { isFeatured: "desc" }, { createdAt: "desc" }],
          skip,
          take: limit,
        }),
        prisma.propertyListing.count({ where }),
        prisma.propertyListing.count({ where: { ...where, status: "PENDING" } }),
        prisma.propertyListing.count({ where: { ...where, status: "APPROVED" } }),
        prisma.propertyListing.count({ where: { ...where, status: "REJECTED" } }),
        prisma.propertyListing.count({ where: { ...where, isPublished: true } }),
        prisma.propertyListing.count({ where: { ...where, isVerified: true } }),
      ]);

    return {
      listings,
      total,
      statistics: {
        pending: pendingCount,
        approved: approvedCount,
        rejected: rejectedCount,
        published: publishedCount,
        verified: verifiedCount,
      },
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findApproved(page = 1, limit = 10) {
    const skip = (page - 1) * limit;
    const where = { isDeleted: false, status: "APPROVED" as const };

    const [listings, total] = await Promise.all([
      prisma.propertyListing.findMany({
        where,
        include: {
          category: { select: { id: true, name: true, slug: true } },
          city: { select: { id: true, name: true, slug: true } },
          plan: { select: { id: true, name: true } },
        },
        orderBy: [{ paid: "desc" }, { isFeatured: "desc" }, { createdAt: "desc" }],
        skip,
        take: limit,
      }),
      prisma.propertyListing.count({ where }),
    ]);

    return {
      listings,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findCompleted(page = 1, limit = 10, status?: string) {
    const skip = (page - 1) * limit;
    const where: any = {
      isDeleted: false,
      OR: [{ isPublished: true }, { stepCompleted: { gte: 4 } }],
    };
    if (status) where.status = String(status).toUpperCase();

    const [listings, total] = await Promise.all([
      prisma.propertyListing.findMany({
        where,
        include: {
          category: { select: { id: true, name: true } },
          city: { select: { id: true, name: true } },
          createdBy: { select: { id: true, name: true, email: true, phone: true } },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.propertyListing.count({ where }),
    ]);

    return {
      listings,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async create(data: CreatePropertyListingInput) {
    const baseSlug =
      data.slug ||
      data.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "") ||
      "property";
    let slug = baseSlug;
    let suffix = 2;
    while (await prisma.propertyListing.findUnique({ where: { slug }, select: { id: true } })) {
      slug = `${baseSlug}-${suffix++}`;
    }

    return prisma.propertyListing.create({
      data: {
        categoryId: data.categoryId,
        subCategoryId: data.subCategoryId ?? null,
        soldBy: data.soldBy || "owner",
        caeNumber: data.caeNumber ?? null,
        title: data.title,
        description: data.description,
        purpose: data.purpose || "sale",
        priceAmount: data.priceAmount ?? null,
        priceCurrency: data.priceCurrency || "INR",
        priceNegotiable: data.priceNegotiable ?? false,
        pricePeriod: data.pricePeriod || (data.purpose === "sale" ? "one-time" : "yearly"),
        priceType: data.priceType ?? "amount",
        areaSize: data.areaSize ?? null,
        areaUnit: data.areaUnit || "sqft",
        floorNumber: data.floorNumber ?? null,
        paymentModes: data.paymentModes || [],
        additionalFields: data.additionalFields || [],
        images: Array.isArray(data.images) ? data.images : [],
        contactPersonName: data.contactPersonName ?? null,
        email: data.email ?? null,
        cityId: data.cityId ?? null,
        countryCode: data.countryCode ?? "+91",
        mobileNumber: data.mobileNumber ?? null,
        altCountryCode: data.altCountryCode ?? null,
        alternateMobileNumber: data.alternateMobileNumber ?? null,
        address: data.address ?? null,
        locality: data.locality ?? null,
        hasWebsite: data.hasWebsite ?? null,
        websiteLink: data.websiteLink ?? null,
        videoLink: data.videoLink ?? null,
        socialLinks: data.socialLinks ?? undefined,
        planId: data.planId ?? null,
        slug,
        createdById: data.createdById ?? null,
        seo: data.seo ?? { title: data.title, description: (data.description || "").slice(0, 160) },
        stepCompleted: data.stepCompleted ?? 4,
      },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        city: { select: { id: true, name: true, stateName: true } },
        plan: true,
      },
    });
  }

  async update(id: number, data: UpdatePropertyListingInput) {
    const cleanData: any = {};
    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined) cleanData[key] = value;
    }

    return prisma.propertyListing.update({
      where: { id },
      data: cleanData,
      include: {
        category: { select: { id: true, name: true, slug: true } },
        city: { select: { id: true, name: true, stateName: true } },
        plan: true,
      },
    });
  }

  async updateStep(id: number, step: number, data: UpdatePropertyListingInput) {
    const existing = await prisma.propertyListing.findUnique({
      where: { id },
      select: { stepCompleted: true },
    });

    const newStep = Math.max(existing?.stepCompleted || 1, step);
    const cleanData: any = {};
    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined) cleanData[key] = value;
    }

    return prisma.propertyListing.update({
      where: { id },
      data: {
        ...cleanData,
        stepCompleted: newStep,
      },
    });
  }

  async updateStatus(
    id: number,
    status: "APPROVED" | "REJECTED" | "PENDING",
    adminId?: number,
    rejectionReason?: string,
    adminNote?: string,
  ) {
    const data: any = { status };
    if (status === "APPROVED") {
      data.approvedById = adminId ?? null;
      data.rejectedById = null;
      data.rejectionReason = null;
      data.isPublished = true;
    } else if (status === "REJECTED") {
      data.rejectedById = adminId ?? null;
      data.rejectionReason = rejectionReason ?? null;
      data.approvedById = null;
    } else {
      data.approvedById = null;
      data.rejectedById = null;
      data.rejectionReason = null;
    }
    if (adminNote !== undefined) data.adminNote = adminNote;

    return prisma.propertyListing.update({
      where: { id },
      data,
    });
  }

  async updateLeadStatus(id: number, leadStatus: "HOT" | "WARM" | "COLD" | "NEW") {
    return prisma.propertyListing.update({
      where: { id },
      data: { leadStatus },
    });
  }

  async markAsSold(id: number) {
    return prisma.propertyListing.update({
      where: { id },
      data: { isSold: true },
    });
  }

  async setPublished(id: number, isPublished: boolean) {
    return prisma.propertyListing.update({
      where: { id },
      data: { isPublished },
    });
  }

  async incrementViews(id: number) {
    return prisma.propertyListing.update({
      where: { id },
      data: { views: { increment: 1 } },
    });
  }

  async softDelete(id: number) {
    return prisma.propertyListing.update({
      where: { id },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
        isPublished: false,
      },
    });
  }
}

export const propertyRepository = new PropertyRepository();
