import { prisma } from "../../lib/prisma.js";
import type {
  CreateBusinessListingInput,
  UpdateBusinessListingInput,
  BusinessListingFilterQuery,
  AdminCompletedListingsQuery,
} from "./business.types.js";

export class BusinessRepository {
  private async hydrateFeatures<T extends Record<string, any>>(rows: T[]): Promise<T[]> {
    if (!rows.length) return rows;

    const idSet = new Set<number>();
    for (const row of rows) {
      for (const field of ["facilities", "services", "courses", "paymentModes"] as const) {
        const arr = row[field];
        if (Array.isArray(arr)) {
          for (const val of arr) {
            const num = typeof val === "number" ? val : typeof val === "string" && /^\d+$/.test(val) ? Number(val) : NaN;
            if (Number.isInteger(num) && num > 0) idSet.add(num);
          }
        }
      }
    }

    const listingIds = rows
      .map((r) => Number(r["id"]))
      .filter((id) => Number.isInteger(id) && id > 0);

    const [features, reviewGroups] = await Promise.all([
      idSet.size > 0
        ? prisma.feature.findMany({
            where: { id: { in: Array.from(idSet) }, isDeleted: false },
            select: { id: true, name: true, slug: true, type: true, iconSvg: true },
          })
        : Promise.resolve([]),
      listingIds.length > 0
        ? prisma.listingReview.groupBy({
            by: ["listingId"],
            where: {
              listingId: { in: listingIds },
              listingModel: "BusinessListing",
              status: "approved",
              isDeleted: false,
            },
            _avg: { rating: true },
            _count: { id: true },
          })
        : Promise.resolve([]),
    ]);

    const featureMap = new Map(features.map((f) => [f.id, f]));
    const reviewStatsMap = new Map(
      reviewGroups.map((g) => [
        g.listingId,
        {
          rating: Number((Number(g._avg.rating ?? 0)).toFixed(1)),
          reviewCount: Number(g._count.id ?? 0),
        },
      ])
    );

    const mapArr = (arr: unknown) => {
      if (!Array.isArray(arr)) return [];
      return arr
        .map((val) => {
          if (val && typeof val === "object") return val;
          const num = typeof val === "number" ? val : typeof val === "string" && /^\d+$/.test(val) ? Number(val) : NaN;
          return Number.isInteger(num) ? featureMap.get(num) || null : null;
        })
        .filter(Boolean);
    };

    return rows.map((row) => {
      const stats = reviewStatsMap.get(Number(row["id"]));
      return {
        ...row,
        rating: stats?.rating ?? 0,
        reviewCount: stats?.reviewCount ?? 0,
        facilityIds: Array.isArray(row.facilities) ? row.facilities : [],
        serviceIds: Array.isArray(row.services) ? row.services : [],
        courseIds: Array.isArray(row.courses) ? row.courses : [],
        paymentModeIds: Array.isArray(row.paymentModes) ? row.paymentModes : [],
        facilities: mapArr(row.facilities),
        services: mapArr(row.services),
        courses: mapArr(row.courses),
        paymentModes: mapArr(row.paymentModes),
      };
    });
  }

  async findAll(query: BusinessListingFilterQuery) {
    const page = Math.max(1, query.page || 1);
    const limit = Math.min(50, Math.max(1, query.limit || 20));
    const skip = (page - 1) * limit;

    const where: any = { isDeleted: false };

    if (query.categoryId) where.categoryId = query.categoryId;
    if (query.subCategoryId) where.subCategoryId = query.subCategoryId;
    if (query.cityId) where.cityId = query.cityId;
    if (query.citySlug && query.citySlug.toLowerCase() !== "india" && query.citySlug.toLowerCase() !== "all") {
      where.city = {
        is: {
          OR: [
            { name: { equals: query.citySlug, mode: "insensitive" } },
            { slug: { equals: query.citySlug.toLowerCase().replace(/\s+/g, "-"), mode: "insensitive" } },
          ],
        },
      };
    }
    if (query.categorySlug && query.categorySlug.toLowerCase() !== "all") {
      where.category = {
        is: {
          OR: [
            { slug: { equals: query.categorySlug.toLowerCase(), mode: "insensitive" } },
            { name: { equals: query.categorySlug, mode: "insensitive" } },
          ],
        },
      };
    }
    if (query.status) where.status = query.status;
    if (query.isPublished !== undefined) where.isPublished = query.isPublished;
    if (query.isVerified !== undefined) where.isVerified = query.isVerified;
    if (query.leadStatus) where.leadStatus = query.leadStatus;
    if (query.provider) where.provider = query.provider;

    if (query.facilities && query.facilities.length > 0) {
      where.facilities = { hasSome: query.facilities };
    }
    if (query.services && query.services.length > 0) {
      where.services = { hasSome: query.services };
    }
    if (query.courses && query.courses.length > 0) {
      where.courses = { hasSome: query.courses };
    }
    if (query.paymentModes && query.paymentModes.length > 0) {
      where.paymentModes = { hasSome: query.paymentModes };
    }

    const andConditions: any[] = [];

    if (query.viewType === "completed") {
      andConditions.push({
        OR: [{ isPublished: true }, { stepCompleted: { gte: 4 } }],
      });
    }

    if (query.search) {
      andConditions.push({
        OR: [
          { businessName: { contains: query.search, mode: "insensitive" } },
          { description: { contains: query.search, mode: "insensitive" } },
          { locality: { contains: query.search, mode: "insensitive" } },
          { contactPersonName: { contains: query.search, mode: "insensitive" } },
        ],
      });
    }

    if (andConditions.length > 0) {
      where.AND = andConditions;
    }

    let orderBy: any = [{ paid: "desc" }, { createdAt: "desc" }];
    if (query.sort === "oldest") orderBy = [{ paid: "desc" }, { createdAt: "asc" }];
    else if (query.sort === "popular" || query.sort === "rating") {
      orderBy = [{ paid: "desc" }, { views: "desc" }, { createdAt: "desc" }];
    }

    const PINNED_TOP_SLUG = "dsom-dehradun-school-of-online-marketing";
    const includeConfig = {
      category: { select: { id: true, name: true, slug: true, iconSvg: true } },
      city: { select: { id: true, name: true, slug: true } },
      plan: {
        select: {
          id: true,
          name: true,
          slug: true,
          theme: true,
          price: true,
          flags: true,
          tableFeatures: true,
          planCode: true,
        },
      },
      createdBy: { select: { id: true, name: true, email: true, avatar: true, roles: true } },
    } as const;

    const [listings, total, pinnedRow] = await Promise.all([
      prisma.businessListing.findMany({
        where,
        include: includeConfig,
        orderBy,
        skip,
        take: limit,
      }),
      prisma.businessListing.count({ where }),
      page === 1
        ? prisma.businessListing.findFirst({
            where: { AND: [where, { slug: PINNED_TOP_SLUG }] },
            include: includeConfig,
          })
        : Promise.resolve(null),
    ]);

    let orderedListings = listings;
    if (page === 1 && pinnedRow) {
      orderedListings = [
        pinnedRow,
        ...listings.filter((l) => l.slug !== PINNED_TOP_SLUG),
      ].slice(0, limit);
    } else if (page > 1) {
      orderedListings = listings.filter((l) => l.slug !== PINNED_TOP_SLUG);
    }

    const hydrated = await this.hydrateFeatures(orderedListings);

    return {
      listings: hydrated,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  private async attachApprovedReviews<T extends Record<string, any>>(row: T): Promise<T> {
    const listingId = Number(row["id"]);
    if (!Number.isInteger(listingId) || listingId <= 0) return row;
    const rawReviews = await prisma.listingReview.findMany({
      where: {
        listingId,
        listingModel: "BusinessListing",
        status: "approved",
        isDeleted: false,
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    const reviews = rawReviews.map((r) => ({
      id: String(r.id),
      listingId: String(r.listingId),
      listingSlug: r.listingSlug,
      reviewerName: r.fullName,
      reviewerEmail: r.email,
      rating: r.rating,
      comment: r.reviewText || "",
      status: r.status,
      createdAt: r.createdAt,
    }));
    return { ...row, reviews };
  }

  async findById(id: number) {
    const row = await prisma.businessListing.findFirst({
      where: { id, isDeleted: false },
      include: {
        category: true,
        city: true,
        plan: true,
        createdBy: { select: { id: true, name: true, email: true, phone: true, avatar: true } },
      },
    });
    if (!row) return null;
    const [hydrated] = await this.hydrateFeatures([row]);
    return this.attachApprovedReviews(hydrated ?? row);
  }

  async findBySlug(slug: string) {
    const row = await prisma.businessListing.findFirst({
      where: { slug, isDeleted: false },
      include: {
        category: true,
        city: true,
        plan: true,
        createdBy: { select: { id: true, name: true, email: true, phone: true, avatar: true } },
      },
    });
    if (!row) return null;
    const [hydrated] = await this.hydrateFeatures([row]);
    return this.attachApprovedReviews(hydrated ?? row);
  }

  async findByIdOrSlug(identifier: string | number) {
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

    const [listings, total] = await Promise.all([
      prisma.businessListing.findMany({
        where,
        include: {
          category: { select: { id: true, name: true, iconSvg: true } },
          city: { select: { id: true, name: true } },
          plan: { select: { id: true, name: true } },
        },
        orderBy: [{ paid: "desc" }, { createdAt: "desc" }],
        skip,
        take: limit,
      }),
      prisma.businessListing.count({ where }),
    ]);

    const hydrated = await this.hydrateFeatures(listings);

    return {
      listings: hydrated,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findRecent(limit = 5) {
    return prisma.businessListing.findMany({
      where: {
        isDeleted: false,
        status: "APPROVED",
        isPublished: true,
      },
      select: {
        id: true,
        businessName: true,
        businessAddress: true,
        slug: true,
        images: true,
        logo: true,
        createdAt: true,
        planStatus: true,
        planExpiryDate: true,
        paymentStatus: true,
        paid: true,
        createdById: true,
        category: {
          select: { id: true, name: true, iconSvg: true, slug: true },
        },
        city: {
          select: { id: true, name: true, slug: true },
        },
        plan: {
          select: { id: true, name: true, slug: true, theme: true, price: true, flags: true, tableFeatures: true },
        },
      },
      orderBy: [{ paid: "desc" }, { createdAt: "desc" }],
      take: limit,
    });
  }

  async findApproved(page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const where = {
      isDeleted: false,
      status: "APPROVED" as const,
      isPublished: true,
    };

    const [listings, total] = await Promise.all([
      prisma.businessListing.findMany({
        where,
        include: {
          category: { select: { id: true, name: true, slug: true, iconSvg: true } },
          city: { select: { id: true, name: true, slug: true } },
          plan: {
            select: {
              id: true,
              name: true,
              slug: true,
              theme: true,
              price: true,
              flags: true,
              tableFeatures: true,
              planCode: true,
            },
          },
        },
        orderBy: [{ paid: "desc" }, { createdAt: "desc" }],
        skip,
        take: limit,
      }),
      prisma.businessListing.count({ where }),
    ]);

    const hydrated = await this.hydrateFeatures(listings);

    return {
      listings: hydrated,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findCompleted(query: AdminCompletedListingsQuery) {
    const page = Math.max(1, query.page || 1);
    const limit = Math.min(100, Math.max(1, query.limit || 10));
    const skip = (page - 1) * limit;

    const where: any = {};
    const andConditions: any[] = [];

    if (query.viewType === "deleted") {
      where.isDeleted = true;
    } else if (query.viewType === "incomplete") {
      where.isDeleted = false;
      where.isPublished = false;
      where.stepCompleted = { lt: 4 };
    } else if (query.viewType === "completed" || !query.viewType) {
      where.isDeleted = false;
      andConditions.push({
        OR: [{ isPublished: true }, { stepCompleted: { gte: 4 } }],
      });
    } else {
      where.isDeleted = false;
    }

    if (query.status) where.status = query.status;
    if (query.leadStatus) where.leadStatus = query.leadStatus;
    if (query.provider) where.provider = query.provider;
    if (query.cityId) where.cityId = query.cityId;
    if (query.categoryId) where.categoryId = query.categoryId;

    if (query.role && String(query.role) !== "all") {
      const roleStr = String(query.role).toUpperCase();
      const roleMap: Record<string, string> = {
        "1": "ADMIN",
        ADMIN: "ADMIN",
        "2": "MODERATOR",
        EDITOR: "MODERATOR",
        MODERATOR: "MODERATOR",
        "3": "BUSINESS_OWNER",
        AGENT: "BUSINESS_OWNER",
        BUSINESS_OWNER: "BUSINESS_OWNER",
        "4": "USER",
        "5": "USER",
        USER: "USER",
      };
      const mappedRole = roleMap[roleStr];
      if (mappedRole) {
        where.createdBy = { is: { roles: { has: mappedRole as any } } };
      }
    }

    if (query.planFilter && query.planFilter !== "all") {
      if (query.planFilter === "paid") {
        andConditions.push({
          OR: [
            { planStatus: "ACTIVE" },
            { paymentStatus: "PAID" },
            {
              paid: true,
              planStatus: { notIn: ["ADMIN_ASSIGNED", "EXPIRED", "FREE", "ROLE_FREE"] },
            },
            {
              plan: { is: { price: { gt: 0 } } },
              planStatus: { notIn: ["ADMIN_ASSIGNED", "EXPIRED", "FREE", "ROLE_FREE"] },
            },
          ],
        });
      } else if (query.planFilter === "admin_assigned") {
        where.planStatus = "ADMIN_ASSIGNED";
      } else if (query.planFilter === "expired") {
        where.planStatus = "EXPIRED";
      } else if (query.planFilter === "free") {
        where.planStatus = { in: ["FREE", "ROLE_FREE"] };
        where.paymentStatus = { not: "PAID" };
        where.paid = false;
      }
    }

    if (query.search) {
      andConditions.push({
        OR: [
          { businessName: { contains: query.search, mode: "insensitive" } },
          { description: { contains: query.search, mode: "insensitive" } },
          { contactPersonName: { contains: query.search, mode: "insensitive" } },
          { mobileNumber: { contains: query.search, mode: "insensitive" } },
        ],
      });
    }

    if (andConditions.length > 0) {
      where.AND = andConditions;
    }

    const baseWhere = { ...where };
    delete baseWhere.status;

    const sortField = query.sortBy || "createdAt";
    const sortOrder = query.order || "desc";
    const orderBy = { [sortField]: sortOrder };

    const analyticsPromise = query.includeAnalytics
      ? prisma.businessListing.findMany({
          where: {
            isDeleted: false,
            OR: [{ isPublished: true }, { stepCompleted: { gte: 4 } }],
          },
          select: {
            status: true,
            leadStatus: true,
            planStatus: true,
            paymentStatus: true,
            paid: true,
            createdAt: true,
            plan: { select: { id: true, name: true, price: true } },
            createdBy: { select: { roles: true } },
          },
        })
      : Promise.resolve(null);

    const [listings, total, pendingCount, approvedCount, rejectedCount, totalAll, analyticsRows] =
      await Promise.all([
        prisma.businessListing.findMany({
          where,
          include: {
            category: { select: { id: true, name: true, slug: true } },
            city: { select: { id: true, name: true, slug: true } },
            plan: { select: { id: true, name: true, price: true } },
            createdBy: {
              select: { id: true, name: true, email: true, phone: true, roles: true },
            },
          },
          orderBy,
          skip,
          take: limit,
        }),
        prisma.businessListing.count({ where }),
        prisma.businessListing.count({ where: { ...baseWhere, status: "PENDING" } }),
        prisma.businessListing.count({ where: { ...baseWhere, status: "APPROVED" } }),
        prisma.businessListing.count({ where: { ...baseWhere, status: "REJECTED" } }),
        prisma.businessListing.count({ where: { isDeleted: false } }),
        analyticsPromise,
      ]);

    let analytics: any = undefined;
    if (Array.isArray(analyticsRows)) {
      const planBreakdown = { paid: 0, adminAssigned: 0, expired: 0, free: 0 };
      const roleBreakdown = { User: 0, Agent: 0, Editor: 0, Admin: 0 };
      const leadBreakdown = { hot: 0, warm: 0, cold: 0, new: 0 };
      const planMap = new Map<string, { _id: string; price: number; total: number }>();

      const trendMap = new Map<string, { date: string; total: number; paid: number }>();
      for (let i = 13; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const key = d.toISOString().slice(0, 10);
        const label = d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
        trendMap.set(key, { date: label, total: 0, paid: 0 });
      }

      for (const row of analyticsRows) {
        const ps = String(row.planStatus || "FREE").toUpperCase();
        const payS = String(row.paymentStatus || "PENDING").toUpperCase();
        const planPrice = Number(row.plan?.price ?? 0);
        const isPaid =
          ps === "ACTIVE" ||
          payS === "PAID" ||
          ((Boolean(row.paid) || planPrice > 0) &&
            !["ADMIN_ASSIGNED", "EXPIRED", "FREE", "ROLE_FREE"].includes(ps));

        if (isPaid) planBreakdown.paid += 1;
        else if (ps === "ADMIN_ASSIGNED") planBreakdown.adminAssigned += 1;
        else if (ps === "EXPIRED") planBreakdown.expired += 1;
        else planBreakdown.free += 1;

        if (isPaid || ps === "ADMIN_ASSIGNED" || planPrice > 0) {
          const pName = row.plan?.name || (isPaid ? "Paid Plan" : "Assigned Plan");
          const existingPlan = planMap.get(pName) || { _id: pName, price: planPrice, total: 0 };
          existingPlan.total += 1;
          planMap.set(pName, existingPlan);
        }

        const roles = Array.isArray(row.createdBy?.roles) ? row.createdBy.roles : [];
        if (roles.includes("ADMIN")) roleBreakdown.Admin += 1;
        else if (roles.includes("MODERATOR")) roleBreakdown.Editor += 1;
        else if (roles.includes("BUSINESS_OWNER")) roleBreakdown.Agent += 1;
        else roleBreakdown.User += 1;

        const leadKey = String(row.leadStatus || "NEW").toLowerCase() as keyof typeof leadBreakdown;
        if (leadBreakdown[leadKey] !== undefined) leadBreakdown[leadKey] += 1;

        if (row.createdAt) {
          const dayKey = new Date(row.createdAt).toISOString().slice(0, 10);
          const entry = trendMap.get(dayKey);
          if (entry) {
            entry.total += 1;
            if (isPaid) entry.paid += 1;
          }
        }
      }

      analytics = {
        totalAnalyzed: analyticsRows.length,
        planBreakdown,
        roleBreakdown,
        leadBreakdown,
        trend14Days: Array.from(trendMap.values()),
        paidPlanBreakdown: Array.from(planMap.values()).sort((a, b) => b.total - a.total),
      };
    }

    return {
      listings,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      statusCounts: {
        pending: pendingCount,
        approved: approvedCount,
        rejected: rejectedCount,
      },
      totalAll,
      ...(analytics ? { analytics } : {}),
    };
  }

  async create(data: CreateBusinessListingInput) {
    const rawBaseSlug =
      data.slug ||
      data.businessName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
    const baseSlug = rawBaseSlug || "business";
    let slug = baseSlug;
    let suffix = 2;
    while (await prisma.businessListing.findUnique({ where: { slug }, select: { id: true } })) {
      slug = `${baseSlug}-${suffix++}`;
    }

    const seo = {
      title: data.seoTitle || data.businessName,
      description: data.seoDescription || (data.description || "").slice(0, 160),
    };

    return prisma.businessListing.create({
      data: {
        categoryId: data.categoryId,
        subCategoryId: data.subCategoryId ?? null,
        stateId: data.stateId ?? null,
        cityId: data.cityId ?? null,
        locality: data.locality ?? null,
        businessName: data.businessName,
        businessAddress: data.businessAddress,
        description: data.description ?? "",
        establishedYear: data.establishedYear ?? null,
        taxNumber: data.taxNumber ?? data.gstNo ?? null,
        gstNo: data.gstNo ?? data.taxNumber ?? null,
        ifsc: data.ifsc ?? null,
        mapUrl: data.mapUrl ?? null,
        lat: data.lat ?? null,
        lng: data.lng ?? null,
        hasWebsite: data.hasWebsite ?? null,
        websiteLink: data.websiteLink ?? null,
        videoLink: data.videoLink ?? null,
        socialLinks: data.socialLinks ?? null,
        contactPersonName: data.contactPersonName ?? null,
        email: data.email ?? null,
        countryCode: data.countryCode ?? "+91",
        mobileNumber: data.mobileNumber ?? null,
        altCountryCode: data.altCountryCode ?? null,
        alternateMobileNumber: data.alternateMobileNumber ?? null,
        photo: data.photo ?? null,
        path: data.path ?? null,
        logo: data.logo ?? data.photo ?? null,
        images: data.images || [],
        slug,
        facilities: data.facilities || [],
        services: data.services || [],
        courses: data.courses || [],
        paymentModes: data.paymentModes || [],
        workingHours: data.workingHours || null,
        additionalFields: data.additionalFields || [],
        rType: data.rType ?? null,
        hStar: data.hStar ?? null,
        floor: data.floor ?? null,
        area: data.area ?? null,
        furnished: data.furnished ?? null,
        bathroomCount: data.bathroomCount ?? null,
        roomSharing: data.roomSharing ?? null,
        religionView: data.religionView ?? null,
        onlyFor: data.onlyFor ?? null,
        rent: data.rent ?? null,
        minSeat: data.minSeat ?? null,
        maxSeat: data.maxSeat ?? null,
        priceVegp: data.priceVegp ?? null,
        priceNvegp: data.priceNvegp ?? null,
        priceRoom: data.priceRoom ?? null,
        businessRooms: data.businessRooms ?? null,
        package: data.package ?? null,
        paid: data.paid ?? false,
        isActive: data.isActive ?? true,
        postStatus: data.postStatus ?? "published",
        ip: data.ip ?? null,
        seo,
        createdById: data.createdById,
        stepCompleted: data.stepCompleted ?? 4,
      },
    });
  }

  async update(id: number, data: UpdateBusinessListingInput) {
    const cleanData: any = {};
    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined) {
        cleanData[key] = value;
      }
    }

    return prisma.businessListing.update({
      where: { id },
      data: cleanData,
    });
  }

  async updateStep(id: number, step: number, data: UpdateBusinessListingInput) {
    const existing = await prisma.businessListing.findUnique({
      where: { id },
      select: { stepCompleted: true },
    });

    const newStep = Math.max(existing?.stepCompleted || 1, step);
    const cleanData: any = {};
    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined) {
        cleanData[key] = value;
      }
    }

    return prisma.businessListing.update({
      where: { id },
      data: {
        ...cleanData,
        stepCompleted: newStep,
      },
    });
  }

  async updateAdditionalFields(id: number, additionalFields: any) {
    return prisma.businessListing.update({
      where: { id },
      data: { additionalFields },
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
    if (adminNote !== undefined) {
      data.adminNote = adminNote;
    }

    return prisma.businessListing.update({
      where: { id },
      data,
    });
  }

  async updateLeadStatus(id: number, leadStatus: "HOT" | "WARM" | "COLD" | "NEW") {
    return prisma.businessListing.update({
      where: { id },
      data: { leadStatus },
    });
  }

  async setPublished(id: number, isPublished: boolean) {
    return prisma.businessListing.update({
      where: { id },
      data: { isPublished },
    });
  }

  async incrementViews(id: number) {
    return prisma.businessListing.update({
      where: { id },
      data: { views: { increment: 1 } },
    });
  }

  async softDelete(id: number) {
    return prisma.businessListing.update({
      where: { id },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
        isPublished: false,
      },
    });
  }

  async getCategoryFeaturesAndFields(
    categoryId: number,
    subCategoryId?: number | null,
    isInsideForm?: boolean,
  ) {
    let categoryFeature = await prisma.categoryFeature.findFirst({
      where: {
        categoryId,
        subCategoryId: subCategoryId ?? null,
      },
    });
    if (!categoryFeature && subCategoryId) {
      categoryFeature = await prisma.categoryFeature.findFirst({
        where: {
          categoryId,
          subCategoryId: null,
        },
      });
    }

    const allFeatureIds = [
      ...(categoryFeature?.facilities || []),
      ...(categoryFeature?.services || []),
      ...(categoryFeature?.courses || []),
      ...(categoryFeature?.paymentModes || []),
    ];

    const [featureDocs, additionalFields] = await Promise.all([
      allFeatureIds.length > 0
        ? prisma.feature.findMany({
            where: { id: { in: allFeatureIds }, isDeleted: false, isActive: true },
            select: { id: true, name: true, slug: true, type: true, iconSvg: true },
          })
        : [],
      prisma.additionalField.findMany({
        where: {
          categoryId,
          isDeleted: false,
          isActive: true,
          fieldLabel: { notIn: ["Business Name", "Property Sub-Type"] },
          ...(subCategoryId !== undefined ? { subCategoryId } : {}),
          ...(isInsideForm !== undefined ? { isInsideForm } : {}),
        },
        orderBy: { displayOrder: "asc" },
      }),
    ]);

    const facilities = featureDocs.filter((f) => f.type === "FACILITY");
    const services = featureDocs.filter((f) => f.type === "SERVICE");
    const courses = featureDocs.filter((f) => f.type === "COURSE");
    const paymentModes = featureDocs.filter((f) => f.type === "PAYMENT_MODE");

    return {
      facilities,
      services,
      courses,
      paymentModes,
      additionalFields,
    };
  }
}

export const businessRepository = new BusinessRepository();
