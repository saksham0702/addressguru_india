import { prisma } from "../../lib/prisma.js";
import {
  HAS_IMAGES_WHERE,
  PROPERTY_INCOMPLETE_WHERE,
  PROPERTY_COMPLETED_WHERE,
} from "../../common/utils/plan-access.js";
import { getStartOfTodayIst } from "../../common/utils/date.js";
import type {
  CreatePropertyListingInput,
  UpdatePropertyListingInput,
  PropertyListingFilterQuery,
} from "./property.types.js";

export class PropertyRepository {
  async findAll(query: PropertyListingFilterQuery) {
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
      where.AND = [...(Array.isArray(where.AND) ? where.AND : []), PROPERTY_INCOMPLETE_WHERE];
    } else if (isAdminQuery && viewType === "completed") {
      where.AND = [...(Array.isArray(where.AND) ? where.AND : []), PROPERTY_COMPLETED_WHERE];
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
    if (query.purpose) {
      const normP = String(query.purpose).toLowerCase().trim().replace(/^for\s+/, "");
      where.purpose = { equals: normP, mode: "insensitive" };
    }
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

    if (query.areaMin !== undefined || query.areaMax !== undefined) {
      where.areaSize = {};
      if (query.areaMin !== undefined) where.areaSize.gte = query.areaMin;
      if (query.areaMax !== undefined) where.areaSize.lte = query.areaMax;
    }

    if (query.bedrooms) {
      const b = String(query.bedrooms).trim();
      const bedMap: Record<string, string[]> = {
        "1": ["1", "1 Room", "1 BHK"],
        "2": ["2", "2 Room", "2 BHK"],
        "3": ["3", "3 Room", "3 BHK"],
        "4": ["4", "4 Room", "4 BHK", "4+", "4+ Room", "5", "5 Room", "5+"],
        "4+": ["4", "4 Room", "4 BHK", "4+", "4+ Room", "5", "5 Room", "5+"],
      };
      const variants = bedMap[b];
      if (variants) {
        where.AND = [
          ...(Array.isArray(where.AND) ? where.AND : []),
          {
            OR: variants.map((v) => ({
              additionalFields: { path: ["bedroom"], equals: v },
            })),
          },
        ];
      }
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
        { city: { is: { name: { contains: query.search, mode: "insensitive" } } } },
        { city: { is: { stateName: { contains: query.search, mode: "insensitive" } } } },
      ];
    }

    if ((query as any).requireMedia) {
      where.AND = [...(Array.isArray(where.AND) ? where.AND : []), HAS_IMAGES_WHERE];
    }

    const needCounts = Boolean((query as any).includeStatusCounts);
    const selectClause = needCounts
      ? {
          id: true,
          categoryId: true,
          subCategoryId: true,
          title: true,
          slug: true,
          purpose: true,
          priceAmount: true,
          priceCurrency: true,
          priceNegotiable: true,
          pricePeriod: true,
          priceType: true,
          areaSize: true,
          areaUnit: true,
          floorNumber: true,
          images: true,
          address: true,
          locality: true,
          pincode: true,
          soldBy: true,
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
        }
      : {
          id: true,
          title: true,
          slug: true,
          purpose: true,
          priceAmount: true,
          pricePeriod: true,
          areaSize: true,
          areaUnit: true,
          images: true,
          address: true,
          locality: true,
          pincode: true,
          mobileNumber: true,
          countryCode: true,
          isVerified: true,
          isClaimed: true,
          paid: true,
          isFeatured: true,
          views: true,
          callCount: true,
          whatsappCount: true,
          enquiryCount: true,
          rating: true,
          reviewCount: true,
          additionalFields: true,
          category: { select: { name: true, slug: true } },
          city: { select: { name: true, stateName: true } },
        };

    const todayStart = getStartOfTodayIst();
    const countBaseWhere = { ...where };
    delete countBaseWhere.status;
    let orderBy: any = isAdminQuery
      ? [{ createdAt: "desc" }, { id: "desc" }]
      : [{ paid: "desc" }, { isFeatured: "desc" }, { createdAt: "desc" }];
    if (!isAdminQuery && query.sortBy) {
      if (query.sortBy === "price_asc") {
        orderBy = [{ priceAmount: { sort: "asc", nulls: "last" } }, { createdAt: "desc" }];
      } else if (query.sortBy === "price_desc") {
        orderBy = [{ priceAmount: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }];
      } else if (query.sortBy === "area_desc") {
        orderBy = [{ areaSize: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }];
      }
    }

    const needCatCounts = Boolean(query.includeCategoryCounts) && !isAdminQuery;
    const catCountWhere: any = {
      isDeleted: false,
      status: "APPROVED",
      isPublished: true,
      ...HAS_IMAGES_WHERE,
    };
    if (query.purpose) {
      const normP = String(query.purpose).toLowerCase().trim().replace(/^for\s+/, "");
      catCountWhere.purpose = { equals: normP, mode: "insensitive" };
    }

    const [
      rawListings,
      total,
      totalAll,
      totalPending,
      totalApproved,
      totalRejected,
      incompleteCount,
      deletedCount,
      todayCount,
      catCountGroups,
    ] = await Promise.all([
      prisma.propertyListing.findMany({
        where,
        select: selectClause,
        orderBy,
        skip,
        take: limit,
      }),
      prisma.propertyListing.count({ where }),
      needCounts ? prisma.propertyListing.count({ where: { isDeleted: false } }) : Promise.resolve(0),
      needCounts ? prisma.propertyListing.count({ where: { ...countBaseWhere, status: "PENDING" } }) : Promise.resolve(0),
      needCounts ? prisma.propertyListing.count({ where: { ...countBaseWhere, status: "APPROVED" } }) : Promise.resolve(0),
      needCounts ? prisma.propertyListing.count({ where: { ...countBaseWhere, status: "REJECTED" } }) : Promise.resolve(0),
      needCounts ? prisma.propertyListing.count({ where: { isDeleted: false, ...PROPERTY_INCOMPLETE_WHERE } }) : Promise.resolve(0),
      needCounts ? prisma.propertyListing.count({ where: { isDeleted: true } }) : Promise.resolve(0),
      needCounts ? prisma.propertyListing.count({ where: { isDeleted: false, createdAt: { gte: todayStart } } }) : Promise.resolve(0),
      needCatCounts
        ? prisma.propertyListing.groupBy({ by: ["categoryId"], where: catCountWhere, _count: { id: true } })
        : Promise.resolve([]),
    ]);

    const parseRoomCount = (raw: unknown): number | undefined => {
      if (raw === null || raw === undefined) return undefined;
      const m = String(raw).match(/\d+/);
      if (!m) return undefined;
      const n = Number(m[0]);
      return Number.isFinite(n) && n > 0 ? n : undefined;
    };

    const listings = needCounts
      ? rawListings
      : rawListings.map((row: any) => {
          const af = row.additionalFields && typeof row.additionalFields === "object" ? row.additionalFields : {};
          const { additionalFields: _drop, ...rest } = row;
          const bedrooms = parseRoomCount(af.bedroom);
          const bathrooms = parseRoomCount(af.bathroom);
          return {
            ...rest,
            images: Array.isArray(row.images) ? row.images.slice(0, 5) : [],
            ...(bedrooms !== undefined ? { bedrooms } : {}),
            ...(bathrooms !== undefined ? { bathrooms } : {}),
          };
        });

    let categoryCounts: Record<string, number> | undefined;
    if (needCatCounts && Array.isArray(catCountGroups)) {
      const catIds = catCountGroups.map((g: any) => g.categoryId).filter(Boolean);
      const cats = catIds.length
        ? await prisma.category.findMany({ where: { id: { in: catIds } }, select: { id: true, slug: true } })
        : [];
      const slugById = new Map(cats.map((c) => [c.id, c.slug]));
      categoryCounts = {};
      for (const g of catCountGroups as any[]) {
        const slug = slugById.get(g.categoryId);
        if (slug) categoryCounts[slug] = g._count.id;
        categoryCounts[String(g.categoryId)] = g._count.id;
      }
    }

    return {
      listings,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
      ...(categoryCounts ? { categoryCounts } : {}),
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
    const where = {
      isDeleted: false,
      status: "APPROVED" as const,
      ...HAS_IMAGES_WHERE,
    };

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
      ...PROPERTY_COMPLETED_WHERE,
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
        additionalFields: data.additionalFields || {},
        images: Array.isArray(data.images) ? data.images : [],
        contactPersonName: data.contactPersonName ?? null,
        email: data.email ?? null,
        cityId: data.cityId ?? null,
        cityNameLower: data.cityId
          ? ((await prisma.location.findUnique({ where: { id: data.cityId }, select: { name: true } }))?.name?.toLowerCase() ?? "")
          : "",
        countryCode: data.countryCode ?? "+91",
        mobileNumber: data.mobileNumber ?? null,
        altCountryCode: data.altCountryCode ?? null,
        alternateMobileNumber: data.alternateMobileNumber ?? null,
        address: data.address ?? null,
        locality: data.locality ?? null,
        pincode: data.pincode ?? null,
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

  async update(id: number, data: UpdatePropertyListingInput) {
    const cleanData: any = {};
    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined) cleanData[key] = value;
    }
    if ("cityId" in cleanData) {
      cleanData.cityNameLower = cleanData.cityId
        ? ((await prisma.location.findUnique({ where: { id: cleanData.cityId }, select: { name: true } }))?.name?.toLowerCase() ?? "")
        : "";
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
    if ("cityId" in cleanData) {
      cleanData.cityNameLower = cleanData.cityId
        ? ((await prisma.location.findUnique({ where: { id: cleanData.cityId }, select: { name: true } }))?.name?.toLowerCase() ?? "")
        : "";
    }

    return prisma.propertyListing.update({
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
      data.isPublished = false;
    } else {
      data.approvedById = null;
      data.rejectedById = null;
      data.rejectionReason = null;
      data.isPublished = false;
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
