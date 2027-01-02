import { prisma } from "../../lib/prisma.js";
import {
  HAS_IMAGES_WHERE,
  MARKETPLACE_INCOMPLETE_WHERE,
  MARKETPLACE_COMPLETED_WHERE,
} from "../../common/utils/plan-access.js";
import { getStartOfTodayIst } from "../../common/utils/date.js";
import type {
  CreateMarketplaceListingInput,
  UpdateMarketplaceListingInput,
  MarketplaceListingFilterQuery,
} from "./marketplace.types.js";

export class MarketplaceRepository {
  async findAll(query: MarketplaceListingFilterQuery) {
    const page = Number.isFinite(Number(query.page)) ? Math.max(1, Number(query.page)) : 1;
    const maxLimit = (query as any).isAdminQuery ? 100 : 50;
    const limit = Number.isFinite(Number(query.limit)) ? Math.min(maxLimit, Math.max(1, Number(query.limit))) : 12;
    const skip = (page - 1) * limit;

    const isAdminQuery = Boolean((query as any).isAdminQuery);
    const viewType = String((query as any).viewType ?? "all").toLowerCase();
    const dateFilter = String((query as any).dateFilter ?? "").toLowerCase();
    const where: any = isAdminQuery && viewType === "deleted"
      ? { isDeleted: true }
      : { isDeleted: false };

    if (isAdminQuery && viewType === "incomplete") {
      where.AND = [...(Array.isArray(where.AND) ? where.AND : []), MARKETPLACE_INCOMPLETE_WHERE];
    } else if (isAdminQuery && viewType === "completed") {
      where.AND = [...(Array.isArray(where.AND) ? where.AND : []), MARKETPLACE_COMPLETED_WHERE];
    }
    if (isAdminQuery && dateFilter === "today") {
      where.createdAt = { gte: getStartOfTodayIst() };
    }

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
    if (query.condition) {
      const normalizedCond = String(query.condition).trim().toLowerCase();
      if (normalizedCond === "used") {
        where.condition = { in: ["used", "Used", "Used - Good", "good", "fair", "like_new", "Like New"], mode: "insensitive" };
      } else if (normalizedCond === "new") {
        where.condition = { in: ["new", "New", "brand new", "Brand New"], mode: "insensitive" };
      } else {
        where.condition = { equals: String(query.condition).trim(), mode: "insensitive" };
      }
    }
    if (query.isPublished !== undefined) where.isPublished = query.isPublished;
    if (query.isVerified !== undefined) where.isVerified = query.isVerified;
    if (query.isSold !== undefined) where.isSold = query.isSold;
    if (query.isFree !== undefined) where.isFree = query.isFree;

    if (query.status) {
      where.status = String(query.status).toUpperCase();
    }

    if (query.priceMin !== undefined || query.priceMax !== undefined) {
      where.priceAmount = {};
      if (query.priceMin !== undefined) where.priceAmount.gte = query.priceMin;
      if (query.priceMax !== undefined) where.priceAmount.lte = query.priceMax;
    }

    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: "insensitive" } },
        { description: { contains: query.search, mode: "insensitive" } },
        { address: { contains: query.search, mode: "insensitive" } },
        { locality: { contains: query.search, mode: "insensitive" } },
      ];
    }

    if ((query as any).requireMedia) {
      where.AND = [...(Array.isArray(where.AND) ? where.AND : []), HAS_IMAGES_WHERE];
    }

    const needCounts = Boolean((query as any).includeStatusCounts);
    const todayStart = getStartOfTodayIst();
    const countBaseWhere = { ...where };
    delete countBaseWhere.status;
    const orderBy: any = isAdminQuery
      ? [{ createdAt: "desc" }, { id: "desc" }]
      : [{ paid: "desc" }, { isFeatured: "desc" }, { createdAt: "desc" }];

    const [
      listings,
      total,
      totalAll,
      totalPending,
      totalApproved,
      totalRejected,
      incompleteCount,
      deletedCount,
      todayCount,
    ] = await Promise.all([
      prisma.marketplaceListing.findMany({
        where,
        select: {
          id: true,
          categoryId: true,
          subCategoryId: true,
          title: true,
          slug: true,
          condition: true,
          priceAmount: true,
          priceCurrency: true,
          isNegotiable: true,
          isFixed: true,
          isFree: true,
          priceType: true,
          images: true,
          locality: true,
          address: true,
          pincode: true,
          contactPersonName: true,
          email: true,
          mobileNumber: true,
          countryCode: true,
          status: true,
          rejectionReason: true,
          isVerified: true,
          isPublished: true,
          isSold: true,
          paid: true,
          isFeatured: true,
          stepCompleted: true,
          views: true,
          callCount: true,
          whatsappCount: true,
          enquiryCount: true,
          websiteVisitCount: true,
          rating: true,
          reviewCount: true,
          isClaimed: true,
          createdAt: true,
          updatedAt: true,
          category: { select: { id: true, name: true, slug: true } },
          city: { select: { id: true, name: true, slug: true } },
          plan: { select: { id: true, name: true, slug: true } },
          createdBy: { select: { id: true, name: true, email: true, roles: true } },
        },
        orderBy,
        skip,
        take: limit,
      }),
      prisma.marketplaceListing.count({ where }),
      needCounts ? prisma.marketplaceListing.count({ where: { isDeleted: false } }) : Promise.resolve(0),
      needCounts ? prisma.marketplaceListing.count({ where: { ...countBaseWhere, status: "PENDING" } }) : Promise.resolve(0),
      needCounts ? prisma.marketplaceListing.count({ where: { ...countBaseWhere, status: "APPROVED" } }) : Promise.resolve(0),
      needCounts ? prisma.marketplaceListing.count({ where: { ...countBaseWhere, status: "REJECTED" } }) : Promise.resolve(0),
      needCounts ? prisma.marketplaceListing.count({ where: { isDeleted: false, ...MARKETPLACE_INCOMPLETE_WHERE } }) : Promise.resolve(0),
      needCounts ? prisma.marketplaceListing.count({ where: { isDeleted: true } }) : Promise.resolve(0),
      needCounts ? prisma.marketplaceListing.count({ where: { isDeleted: false, createdAt: { gte: todayStart } } }) : Promise.resolve(0),
    ]);

    return {
      listings,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
      ...(needCounts
        ? {
            totalAll,
            incompleteCount,
            deletedCount,
            todayCount,
            statusCounts: {
              pending: totalPending,
              approved: totalApproved,
              rejected: totalRejected,
            },
          }
        : {}),
    };
  }

  async findById(id: number) {
    return prisma.marketplaceListing.findFirst({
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
    return prisma.marketplaceListing.findFirst({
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
    if (/^\d+$/.test(str)) {
      const byId = await this.findById(Number.parseInt(str, 10));
      if (byId) return byId;
    }
    return this.findBySlug(str);
  }

  async findByUser(userId: number, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const where = { createdById: userId, isDeleted: false };

    const [listings, total, pendingCount, approvedCount, rejectedCount, publishedCount, verifiedCount] =
      await Promise.all([
        prisma.marketplaceListing.findMany({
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
        prisma.marketplaceListing.count({ where }),
        prisma.marketplaceListing.count({ where: { ...where, status: "PENDING" } }),
        prisma.marketplaceListing.count({ where: { ...where, status: "APPROVED" } }),
        prisma.marketplaceListing.count({ where: { ...where, status: "REJECTED" } }),
        prisma.marketplaceListing.count({ where: { ...where, isPublished: true } }),
        prisma.marketplaceListing.count({ where: { ...where, isVerified: true } }),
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
    const where = {
      isDeleted: false,
      status: "APPROVED" as const,
      ...HAS_IMAGES_WHERE,
    };

    const [listings, total] = await Promise.all([
      prisma.marketplaceListing.findMany({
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
      prisma.marketplaceListing.count({ where }),
    ]);

    return {
      listings,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async create(data: CreateMarketplaceListingInput) {
    const baseSlug =
      data.slug ||
      data.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "") ||
      "item";
    let slug = baseSlug;
    let suffix = 2;
    while (await prisma.marketplaceListing.findUnique({ where: { slug }, select: { id: true } })) {
      slug = `${baseSlug}-${suffix++}`;
    }

    return prisma.marketplaceListing.create({
      data: {
        categoryId: data.categoryId,
        subCategoryId: data.subCategoryId ?? null,
        title: data.title,
        description: data.description,
        condition: data.condition || "good",
        priceAmount: data.priceAmount ?? null,
        priceCurrency: data.priceCurrency || "INR",
        isNegotiable: data.isNegotiable ?? false,
        isFixed: data.isFixed ?? false,
        isFree: data.isFree ?? false,
        priceType: data.priceType || (data.isFree ? "free" : "amount"),
        additionalFields: data.additionalFields || {},
        images: Array.isArray(data.images) ? data.images : [],
        contactPersonName: data.contactPersonName ?? null,
        email: data.email ?? null,
        countryCode: data.countryCode ?? "+91",
        mobileNumber: data.mobileNumber ?? null,
        altCountryCode: data.altCountryCode ?? null,
        alternateMobileNumber: data.alternateMobileNumber ?? null,
        locality: data.locality ?? null,
        address: data.address ?? null,
        pincode: data.pincode ?? null,
        cityId: data.cityId ?? null,
        hasWebsite: data.hasWebsite ?? null,
        websiteLink: data.websiteLink ?? null,
        videoLink: data.videoLink ?? null,
        socialLinks: data.socialLinks ?? undefined,
        planId: data.planId ?? null,
        slug,
        createdById: data.createdById ?? null,
        seo: data.seo ?? { title: data.title, description: (data.description || "").slice(0, 160) },
        stepCompleted: data.stepCompleted ?? 1,
      },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        city: { select: { id: true, name: true, stateName: true } },
        plan: true,
      },
    });
  }

  async update(id: number, data: UpdateMarketplaceListingInput) {
    const cleanData: any = {};
    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined) cleanData[key] = value;
    }

    return prisma.marketplaceListing.update({
      where: { id },
      data: cleanData,
      include: {
        category: { select: { id: true, name: true, slug: true } },
        city: { select: { id: true, name: true, stateName: true } },
        plan: true,
        createdBy: { select: { id: true, name: true, email: true, roles: true } },
      },
    });
  }

  async updateStep(id: number, step: number, data: UpdateMarketplaceListingInput) {
    const existing = await prisma.marketplaceListing.findUnique({
      where: { id },
      select: { stepCompleted: true },
    });

    const newStep = Math.max(existing?.stepCompleted || 1, step);
    const cleanData: any = {};
    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined) cleanData[key] = value;
    }

    return prisma.marketplaceListing.update({
      where: { id },
      data: {
        ...cleanData,
        stepCompleted: newStep,
      },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        city: { select: { id: true, name: true, stateName: true } },
        plan: true,
        createdBy: { select: { id: true, name: true, email: true, roles: true } },
      },
    });
  }

  async updateStatus(
    id: number,
    status: "APPROVED" | "REJECTED" | "PENDING",
    adminId?: number,
    rejectionReason?: string,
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
      data.isPublished = false;
    } else {
      data.approvedById = null;
      data.rejectedById = null;
      data.rejectionReason = null;
      data.isPublished = false;
    }

    return prisma.marketplaceListing.update({
      where: { id },
      data,
    });
  }

  async markAsSold(id: number) {
    return prisma.marketplaceListing.update({
      where: { id },
      data: { isSold: true },
    });
  }

  async setPublished(id: number, isPublished: boolean) {
    return prisma.marketplaceListing.update({
      where: { id },
      data: { isPublished },
    });
  }

  async incrementViews(id: number) {
    return prisma.marketplaceListing.update({
      where: { id },
      data: { views: { increment: 1 } },
    });
  }

  async softDelete(id: number) {
    return prisma.marketplaceListing.update({
      where: { id },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
        isPublished: false,
      },
    });
  }
}

export const marketplaceRepository = new MarketplaceRepository();
