import { prisma, pgPool } from "../../lib/prisma.js";
import { getStartOfTodayIst } from "../../common/utils/date.js";
import {
  BUSINESS_HAS_MEDIA_WHERE,
  BUSINESS_INCOMPLETE_WHERE,
  BUSINESS_COMPLETED_WHERE,
} from "../../common/utils/plan-access.js";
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
    if (query.subCategorySlug && !query.subCategoryId) {
      const subCat = await prisma.category.findFirst({
        where: {
          slug: { equals: query.subCategorySlug.trim().toLowerCase(), mode: "insensitive" },
          isDeleted: false,
        },
        select: { id: true },
      });
      if (subCat) where.subCategoryId = subCat.id;
      else where.subCategoryId = -1;
    }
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

    const resolveFeatureIds = async (
      tokens: Array<number | string> | undefined,
      featureType: "FACILITY" | "SERVICE" | "COURSE" | "PAYMENT_MODE"
    ): Promise<number[] | undefined> => {
      if (!tokens || tokens.length === 0) return undefined;
      const numericIds: number[] = [];
      const slugCandidates: string[] = [];
      const suffix = featureType.toLowerCase();
      for (const t of tokens) {
        if (typeof t === "number" && Number.isInteger(t) && t > 0) {
          numericIds.push(t);
        } else if (typeof t === "string") {
          const clean = t.trim().toLowerCase();
          if (!clean) continue;
          if (/^\d+$/.test(clean)) {
            numericIds.push(Number(clean));
          } else {
            slugCandidates.push(clean);
            if (!clean.endsWith(`-${suffix}`)) {
              slugCandidates.push(`${clean}-${suffix}`);
            }
          }
        }
      }
      if (slugCandidates.length > 0) {
        const matched = await prisma.feature.findMany({
          where: {
            isDeleted: false,
            type: featureType,
            slug: { in: Array.from(new Set(slugCandidates)) },
          },
          select: { id: true },
        });
        for (const m of matched) numericIds.push(m.id);
      }
      const unique = Array.from(new Set(numericIds));
      return unique.length > 0 ? unique : [-1];
    };

    const [facIds, svcIds, crsIds, payIds] = await Promise.all([
      resolveFeatureIds(query.facilities, "FACILITY"),
      resolveFeatureIds(query.services, "SERVICE"),
      resolveFeatureIds(query.courses, "COURSE"),
      resolveFeatureIds(query.paymentModes, "PAYMENT_MODE"),
    ]);

    if (facIds) {
      where.facilities = { hasSome: facIds };
    }
    if (svcIds) {
      where.services = { hasSome: svcIds };
    }
    if (crsIds) {
      where.courses = { hasSome: crsIds };
    }
    if (payIds) {
      where.paymentModes = { hasSome: payIds };
    }
    if (query.onlyFor && query.onlyFor.length > 0) {
      const onlyForOr: any[] = [];
      for (const rawTok of query.onlyFor) {
        const tok = String(rawTok || "").trim();
        if (!tok) continue;
        const lower = tok.toLowerCase();
        if (lower === "pg" || lower === "paying guest" || lower === "paying-guest") {
          onlyForOr.push(
            { onlyFor: { contains: "Working", mode: "insensitive" } },
            { businessName: { contains: "PG", mode: "insensitive" } },
            { businessName: { contains: "Paying Guest", mode: "insensitive" } }
          );
        } else {
          const cleanTok = tok.replace(/\s+hostel$/i, "").trim() || tok;
          onlyForOr.push({ onlyFor: { contains: cleanTok, mode: "insensitive" } });
        }
      }
      if (onlyForOr.length > 0) {
        where.AND = [...(Array.isArray(where.AND) ? where.AND : []), { OR: onlyForOr }];
      }
    }
    if (query.roomSharing && query.roomSharing.trim()) {
      where.roomSharing = { contains: query.roomSharing.trim(), mode: "insensitive" };
    }
    if (query.minSeats !== undefined && Number.isFinite(query.minSeats) && query.minSeats > 0) {
      where.AND = [
        ...(Array.isArray(where.AND) ? where.AND : []),
        {
          OR: [
            { maxSeat: { gte: query.minSeats } },
            { minSeat: { gte: query.minSeats } },
          ],
        },
      ];
    }
    if (query.foodType === "veg") {
      where.priceVegp = { gt: 0 };
    } else if (query.foodType === "non-veg") {
      where.priceNvegp = { gt: 0 };
    } else if (query.foodType === "both") {
      where.AND = [
        ...(Array.isArray(where.AND) ? where.AND : []),
        { priceVegp: { gt: 0 } },
        { priceNvegp: { gt: 0 } },
      ];
    }
    if (query.maxRoomPrice !== undefined && Number.isFinite(query.maxRoomPrice) && query.maxRoomPrice > 0) {
      where.priceRoom = { gt: 0, lte: query.maxRoomPrice };
    }
    if ((query as any).ifsc) {
      where.ifsc = { equals: String((query as any).ifsc).trim(), mode: "insensitive" };
    }
    if ((query as any).bankCategory || (query as any).bankType) {
      where.bankDetail = {
        is: {
          ...((query as any).bankCategory
            ? { bankCategory: { is: { slug: String((query as any).bankCategory).toLowerCase() } } }
            : {}),
          ...((query as any).bankType
            ? { bankType: { is: { slug: String((query as any).bankType).toLowerCase() } } }
            : {}),
        },
      };
    }

    const andConditions: any[] = Array.isArray(where.AND) ? [...where.AND] : [];

    if (query.viewType === "completed") {
      andConditions.push(BUSINESS_COMPLETED_WHERE);
    } else if (query.viewType === "incomplete") {
      andConditions.push(BUSINESS_INCOMPLETE_WHERE);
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

    if ((query as any).requireMedia) {
      andConditions.push(BUSINESS_HAS_MEDIA_WHERE);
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
    const selectConfig = {
      id: true,
      categoryId: true,
      subCategoryId: true,
      stateId: true,
      cityId: true,
      locality: true,
      businessName: true,
      slug: true,
      businessAddress: true,
      pincode: true,
      description: true,
      establishedYear: true,
      ifsc: true,
      websiteLink: true,
      email: true,
      countryCode: true,
      mobileNumber: true,
      alternateMobileNumber: true,
      photo: true,
      logo: true,
      images: true,
      facilities: true,
      services: true,
      courses: true,
      paymentModes: true,
      workingHours: true,
      paid: true,
      paymentStatus: true,
      planStatus: true,
      planExpiryDate: true,
      isVerified: true,
      isPublished: true,
      isActive: true,
      isClaimed: true,
      status: true,
      leadStatus: true,
      views: true,
      source: true,
      provider: true,
      createdById: true,
      createdAt: true,
      updatedAt: true,
      category: { select: { id: true, name: true, slug: true } },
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
      bankDetail: {
        select: {
          id: true,
          bankName: true,
          branchName: true,
          branchCode: true,
          ifsc: true,
          micr: true,
          pincode: true,
          bankCategory: { select: { id: true, name: true, slug: true } },
          bankType: { select: { id: true, name: true, slug: true } },
        },
      },
    } as const;

    const [listings, total, pinnedRow] = await Promise.all([
      prisma.businessListing.findMany({
        where,
        select: selectConfig,
        orderBy,
        skip,
        take: limit,
      }),
      prisma.businessListing.count({ where }),
      page === 1
        ? prisma.businessListing.findFirst({
            where: { AND: [where, { slug: PINNED_TOP_SLUG }] },
            select: selectConfig,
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
        bankDetail: { include: { bankCategory: true, bankType: true } },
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
        bankDetail: { include: { bankCategory: true, bankType: true } },
        createdBy: { select: { id: true, name: true, email: true, phone: true, avatar: true } },
      },
    });
    if (!row) return null;
    const [hydrated] = await this.hydrateFeatures([row]);
    return this.attachApprovedReviews(hydrated ?? row);
  }

  async findByIdOrSlug(identifier: string | number) {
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

    const [listings, total] = await Promise.all([
      prisma.businessListing.findMany({
        where,
        include: {
          category: { select: { id: true, name: true } },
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
        ...BUSINESS_HAS_MEDIA_WHERE,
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
          select: { id: true, name: true, slug: true },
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
      ...BUSINESS_HAS_MEDIA_WHERE,
    };

    const [listings, total] = await Promise.all([
      prisma.businessListing.findMany({
        where,
        include: {
          category: { select: { id: true, name: true, slug: true } },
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
    const andConditions: any[] = Array.isArray(where.AND) ? [...where.AND] : [];

    if (query.viewType === "deleted") {
      where.isDeleted = true;
    } else if (query.viewType === "incomplete") {
      where.isDeleted = false;
      andConditions.push(BUSINESS_INCOMPLETE_WHERE);
    } else if (query.viewType === "completed" || !query.viewType) {
      where.isDeleted = false;
      andConditions.push(BUSINESS_COMPLETED_WHERE);
    } else {
      where.isDeleted = false;
    }

    if (query.dateFilter === "today") {
      where.createdAt = { gte: getStartOfTodayIst() };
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

    const ALLOWED_SORTS = new Set(["createdAt", "updatedAt", "views", "businessName", "status", "leadStatus", "paid"]);
    const sortField = ALLOWED_SORTS.has(String(query.sortBy || "")) ? String(query.sortBy) : "createdAt";
    const sortOrder = query.order === "asc" ? "asc" : "desc";
    const orderBy: any = [{ [sortField]: sortOrder }, { id: "desc" }];
    const todayStart = getStartOfTodayIst();

    // Fast SQL-side analytics aggregation (avoids loading 39k+ rows into Node RAM!)
    const analyticsPromise = query.includeAnalytics
      ? Promise.all([
          pgPool.query(`
            SELECT
              COUNT(*)::int AS total,
              COUNT(*) FILTER (WHERE "planStatus" = 'ACTIVE' OR "paymentStatus" = 'PAID' OR (paid = true AND "planStatus" NOT IN ('ADMIN_ASSIGNED','EXPIRED','FREE','ROLE_FREE')))::int AS paid,
              COUNT(*) FILTER (WHERE "planStatus" = 'ADMIN_ASSIGNED')::int AS admin_assigned,
              COUNT(*) FILTER (WHERE "planStatus" = 'EXPIRED')::int AS expired,
              COUNT(*) FILTER (WHERE "leadStatus" = 'HOT')::int AS lead_hot,
              COUNT(*) FILTER (WHERE "leadStatus" = 'WARM')::int AS lead_warm,
              COUNT(*) FILTER (WHERE "leadStatus" = 'COLD')::int AS lead_cold,
              COUNT(*) FILTER (WHERE "leadStatus" = 'NEW')::int AS lead_new
            FROM business_listings
            WHERE "isDeleted" = false AND ("isPublished" = true OR "stepCompleted" >= 4)
          `),
          pgPool.query(`
            SELECT
              CASE
                WHEN 'ADMIN' = ANY(u.roles) THEN 'Admin'
                WHEN 'MODERATOR' = ANY(u.roles) THEN 'Editor'
                WHEN 'BUSINESS_OWNER' = ANY(u.roles) THEN 'Agent'
                ELSE 'User'
              END AS role_bucket,
              COUNT(*)::int AS cnt
            FROM business_listings b
            LEFT JOIN users u ON u.id = b."createdById"
            WHERE b."isDeleted" = false AND (b."isPublished" = true OR b."stepCompleted" >= 4)
            GROUP BY 1
          `),
          pgPool.query(`
            SELECT
              COALESCE(p.name, 'Paid Plan') AS plan_name,
              COALESCE(p.price, 0)::float AS price,
              COUNT(*)::int AS total
            FROM business_listings b
            LEFT JOIN plans p ON p.id = b."planId"
            WHERE b."isDeleted" = false
              AND (b."isPublished" = true OR b."stepCompleted" >= 4)
              AND (b."planStatus" IN ('ACTIVE','ADMIN_ASSIGNED') OR b."paymentStatus" = 'PAID' OR b.paid = true OR COALESCE(p.price, 0) > 0)
            GROUP BY 1, 2
            ORDER BY total DESC
            LIMIT 20
          `),
          pgPool.query(`
            SELECT
              TO_CHAR(b."createdAt"::date, 'YYYY-MM-DD') AS day,
              COUNT(*)::int AS total,
              COUNT(*) FILTER (WHERE b."planStatus" = 'ACTIVE' OR b."paymentStatus" = 'PAID' OR b.paid = true)::int AS paid
            FROM business_listings b
            WHERE b."isDeleted" = false
              AND (b."isPublished" = true OR b."stepCompleted" >= 4)
              AND b."createdAt" >= NOW() - INTERVAL '14 days'
            GROUP BY 1
            ORDER BY 1
          `),
        ])
      : Promise.resolve(null);

    const [
      listings,
      total,
      pendingCount,
      approvedCount,
      rejectedCount,
      totalAll,
      completedCount,
      incompleteCount,
      deletedCount,
      todayCount,
      analyticsResult,
    ] = await Promise.all([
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
      prisma.businessListing.count({
        where: { isDeleted: false, ...BUSINESS_COMPLETED_WHERE },
      }),
      prisma.businessListing.count({
        where: { isDeleted: false, ...BUSINESS_INCOMPLETE_WHERE },
      }),
      prisma.businessListing.count({ where: { isDeleted: true } }),
      prisma.businessListing.count({
        where: { isDeleted: false, createdAt: { gte: todayStart } },
      }),
      analyticsPromise,
    ]);

    let analytics: any = undefined;
    if (analyticsResult) {
      const [aggRes, roleRes, planRes, trendRes] = analyticsResult;
      const a = aggRes.rows[0] || {};
      const totalAnalyzed = Number(a.total || 0);
      const paidCnt = Number(a.paid || 0);
      const adminAssignedCnt = Number(a.admin_assigned || 0);
      const expiredCnt = Number(a.expired || 0);
      const planBreakdown = {
        paid: paidCnt,
        adminAssigned: adminAssignedCnt,
        expired: expiredCnt,
        free: Math.max(0, totalAnalyzed - paidCnt - adminAssignedCnt - expiredCnt),
      };
      const roleBreakdown = { User: 0, Agent: 0, Editor: 0, Admin: 0 };
      for (const rr of roleRes.rows) {
        const key = String(rr.role_bucket) as keyof typeof roleBreakdown;
        if (roleBreakdown[key] !== undefined) roleBreakdown[key] = Number(rr.cnt || 0);
      }
      const leadBreakdown = {
        hot: Number(a.lead_hot || 0),
        warm: Number(a.lead_warm || 0),
        cold: Number(a.lead_cold || 0),
        new: Number(a.lead_new || 0),
      };
      const trendLookup = new Map<string, { total: number; paid: number }>();
      for (const tr of trendRes.rows) {
        trendLookup.set(String(tr.day), { total: Number(tr.total || 0), paid: Number(tr.paid || 0) });
      }
      const trend14Days = [];
      for (let i = 13; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const key = d.toISOString().slice(0, 10);
        const hit = trendLookup.get(key) || { total: 0, paid: 0 };
        trend14Days.push({
          date: d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" }),
          total: hit.total,
          paid: hit.paid,
        });
      }
      analytics = {
        totalAnalyzed,
        planBreakdown,
        roleBreakdown,
        leadBreakdown,
        trend14Days,
        paidPlanBreakdown: planRes.rows.map((p: any) => ({
          _id: String(p.plan_name),
          price: Number(p.price || 0),
          total: Number(p.total || 0),
        })),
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
      completedCount,
      incompleteCount,
      deletedCount,
      todayCount,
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

    const inputSeo = data.seo && typeof data.seo === "object" ? data.seo : {};
    const seo = {
      ...inputSeo,
      title: inputSeo.title || data.seoTitle || data.businessName,
      description: inputSeo.description || data.seoDescription || (data.description || "").slice(0, 160),
    };

    const created = await prisma.businessListing.create({
      data: {
        categoryId: data.categoryId,
        subCategoryId: data.subCategoryId ?? null,
        stateId: data.stateId ?? null,
        cityId: data.cityId ?? null,
        locality: data.locality ?? null,
        businessName: data.businessName,
        businessAddress: data.businessAddress,
        pincode: data.pincode ?? null,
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
        additionalFields: data.additionalFields || {},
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
        planId: data.planId ?? null,
        paid: data.paid ?? false,
        isActive: data.isActive ?? true,
        postStatus: data.postStatus ?? "published",
        ip: data.ip ?? null,
        seo,
        createdById: data.createdById,
        stepCompleted: data.stepCompleted ?? 1,
      },
      include: {
        category: true,
        city: true,
        plan: true,
        bankDetail: { include: { bankCategory: true, bankType: true } },
        createdBy: { select: { id: true, name: true, email: true, phone: true, avatar: true } },
      },
    });
    const [hydrated] = await this.hydrateFeatures([created]);
    return hydrated ?? created;
  }

  async update(id: number, data: UpdateBusinessListingInput) {
    const cleanData: any = {};
    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined) {
        cleanData[key] = value;
      }
    }
    if ("taxNumber" in cleanData && !("gstNo" in cleanData)) {
      cleanData.gstNo = cleanData.taxNumber;
    }

    const updated = await prisma.businessListing.update({
      where: { id },
      data: cleanData,
      include: {
        category: true,
        city: true,
        plan: true,
        bankDetail: { include: { bankCategory: true, bankType: true } },
        createdBy: { select: { id: true, name: true, email: true, phone: true, avatar: true } },
      },
    });
    const [hydrated] = await this.hydrateFeatures([updated]);
    return hydrated ?? updated;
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
    if ("taxNumber" in cleanData && !("gstNo" in cleanData)) {
      cleanData.gstNo = cleanData.taxNumber;
    }

    const updated = await prisma.businessListing.update({
      where: { id },
      data: {
        ...cleanData,
        stepCompleted: newStep,
      },
      include: {
        category: true,
        city: true,
        plan: true,
        bankDetail: { include: { bankCategory: true, bankType: true } },
        createdBy: { select: { id: true, name: true, email: true, phone: true, avatar: true } },
      },
    });
    const [hydrated] = await this.hydrateFeatures([updated]);
    return hydrated ?? updated;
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
      data.isPublished = false;
    } else {
      data.approvedById = null;
      data.rejectedById = null;
      data.rejectionReason = null;
      data.isPublished = false;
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
    let categoryFeaturesList: any[] = [];
    if (subCategoryId) {
      let exact = await prisma.categoryFeature.findFirst({
        where: { categoryId, subCategoryId },
      });
      if (!exact) {
        exact = await prisma.categoryFeature.findFirst({
          where: { categoryId, subCategoryId: null },
        });
      }
      if (exact) categoryFeaturesList = [exact];
    } else {
      // Aggregate across root + subcategory feature rows so directory filter bars expose all real courses/services/facilities
      categoryFeaturesList = await prisma.categoryFeature.findMany({
        where: { categoryId },
      });
    }

    const mergeIds = (field: "facilities" | "services" | "courses" | "paymentModes") => {
      const out: number[] = [];
      const seen = new Set<number>();
      for (const cf of categoryFeaturesList) {
        for (const id of cf?.[field] || []) {
          const n = Number(id);
          if (n > 0 && !seen.has(n)) {
            seen.add(n);
            out.push(n);
          }
        }
      }
      return out;
    };

    const mergedFacilities = mergeIds("facilities");
    const mergedServices = mergeIds("services");
    const mergedCourses = mergeIds("courses");
    const mergedPayments = mergeIds("paymentModes");

    const allFeatureIds = Array.from(
      new Set([...mergedFacilities, ...mergedServices, ...mergedCourses, ...mergedPayments])
    );

    const [featureDocs, additionalFields, subCatsRaw, onlyForRaw, facetRaw] = await Promise.all([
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
          ...(subCategoryId
            ? { OR: [{ subCategoryId }, { subCategoryId: null }] }
            : {}),
          ...(isInsideForm !== undefined ? { isInsideForm } : {}),
        },
        orderBy: { displayOrder: "asc" },
      }),
      pgPool.query(
        `SELECT sc.id, sc.name, sc.slug,
                COUNT(b.id) FILTER (WHERE b."isDeleted" = false AND b.status = 'APPROVED' AND b."isPublished" = true)::int AS count
         FROM categories sc
         LEFT JOIN business_listings b ON b."subCategoryId" = sc.id AND b."categoryId" = $1
         WHERE sc."parentId" = $1 AND sc."isDeleted" = false AND sc."isActive" = true
         GROUP BY sc.id, sc.name, sc.slug
         ORDER BY count DESC, sc.name ASC`,
        [categoryId]
      ),
      pgPool.query(
        `SELECT trim(val) AS label, COUNT(DISTINCT b.id)::int AS count
         FROM business_listings b
         CROSS JOIN unnest(string_to_array(b."onlyFor", ',')) AS val
         WHERE b."categoryId" = $1 AND b."isDeleted" = false AND b.status = 'APPROVED' AND b."isPublished" = true
           AND b."onlyFor" IS NOT NULL AND TRIM(b."onlyFor") <> '' AND TRIM(val) <> ''
         GROUP BY 1
         ORDER BY count DESC, label ASC
         LIMIT 26`,
        [categoryId]
      ),
      pgPool.query(
        `SELECT
           (COUNT(*) FILTER (WHERE "minSeat" > 0 OR "maxSeat" > 0) > 0) AS has_seats,
           (COUNT(*) FILTER (WHERE "priceVegp" > 0 OR "priceNvegp" > 0) > 0) AS has_food_price,
           (COUNT(*) FILTER (WHERE "priceRoom" > 0) > 0) AS has_room_price,
           (COUNT(*) FILTER (WHERE "businessRooms" IS NOT NULL) > 0) AS has_rooms_json,
           COALESCE(array_agg(DISTINCT trim("roomSharing")) FILTER (WHERE "roomSharing" IS NOT NULL AND TRIM("roomSharing") <> ''), ARRAY[]::text[]) AS room_sharing_options
         FROM business_listings
         WHERE "categoryId" = $1 AND "isDeleted" = false AND status = 'APPROVED' AND "isPublished" = true`,
        [categoryId]
      ),
    ]);

    const featureMap = new Map(featureDocs.map((f) => [f.id, f]));
    const pickBucket = (ids: number[], fallbackType: string) => {
      if (categoryFeaturesList.length > 0) {
        return ids
          .map((id) => featureMap.get(id))
          .filter((f): f is NonNullable<typeof f> => Boolean(f));
      }
      return featureDocs.filter((f) => f.type === fallbackType);
    };

    const facilities = pickBucket(mergedFacilities, "FACILITY");
    const services = pickBucket(mergedServices, "SERVICE");
    const courses = pickBucket(mergedCourses, "COURSE");
    let paymentModes = pickBucket(mergedPayments, "PAYMENT_MODE");

    if (paymentModes.length === 0) {
      paymentModes = await prisma.feature.findMany({
        where: {
          type: "PAYMENT_MODE",
          isDeleted: false,
          isActive: true,
        },
        select: { id: true, name: true, slug: true, type: true, iconSvg: true },
        orderBy: { name: "asc" },
      });
    }

    // Exclude noisy categories (e.g. Portfolio where onlyFor holds 180+ company names)
    const onlyForOptions =
      onlyForRaw.rows.length > 0 && onlyForRaw.rows.length <= 25
        ? onlyForRaw.rows.map((r: any) => ({
            value: String(r.label),
            label: String(r.label),
            count: Number(r.count) || 0,
          }))
        : [];

    const fRow = facetRaw.rows[0] || {};
    const roomSharingOptions: string[] = Array.isArray(fRow.room_sharing_options)
      ? fRow.room_sharing_options.filter(Boolean).sort()
      : [];

    return {
      facilities,
      services,
      courses,
      paymentModes,
      additionalFields,
      subCategories: subCatsRaw.rows.map((r: any) => ({
        id: Number(r.id),
        name: String(r.name),
        slug: String(r.slug),
        count: Number(r.count) || 0,
      })),
      onlyForOptions,
      facets: {
        hasSeats: Boolean(fRow.has_seats),
        hasFoodPrice: Boolean(fRow.has_food_price),
        hasRoomPrice: Boolean(fRow.has_room_price),
        hasRoomsJson: Boolean(fRow.has_rooms_json),
        hasRoomSharing: roomSharingOptions.length > 0,
        roomSharingOptions,
      },
    };
  }
}

export const businessRepository = new BusinessRepository();
