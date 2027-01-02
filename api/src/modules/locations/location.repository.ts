import { prisma } from "../../lib/prisma.js";
import { getCached, setCached, invalidateCachePrefix } from "../../lib/memory-cache.js";
import type { CreateLocationInput, UpdateLocationInput } from "./location.types.js";

const LEAN_LOCATION_SELECT = {
  id: true,
  name: true,
  slug: true,
  type: true,
  parentId: true,
  stateName: true,
  isPopular: true,
  displayOrder: true,
  isDefault: true,
  status: true,
} as const;

export interface AdminLocationQuery {
  type: "STATE" | "CITY" | "LOCALITY";
  page: number;
  limit: number;
  search?: string | undefined;
  stateName?: string | undefined;
  stateId?: number | undefined;
  cityId?: number | undefined;
  filter?: "all" | "popular" | "active" | "inactive" | undefined;
  sortBy?: "default" | "name_asc" | "name_desc" | "popular" | "order" | undefined;
}

export class LocationRepository {
  async findAdminPaginated(query: AdminLocationQuery) {
    const {
      type,
      page,
      limit,
      search,
      stateName,
      stateId,
      cityId,
      filter = "all",
      sortBy = "default",
    } = query;
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(200, Math.max(1, limit));
    const skip = (safePage - 1) * safeLimit;
    const cleanSearch = search?.trim() || "";

    const where: any = { type, deletedAt: null };
    if (filter === "popular") where.isPopular = true;
    else if (filter === "active") where.status = true;
    else if (filter === "inactive") where.status = false;

    if (type === "CITY") {
      if (stateId) {
        where.parentId = stateId;
      } else if (stateName && stateName !== "all") {
        where.stateName = { equals: stateName, mode: "insensitive" };
      }
    } else if (type === "LOCALITY") {
      if (cityId) {
        where.parentId = cityId;
      } else if (stateId) {
        where.parent = { parentId: stateId, deletedAt: null };
      } else if (stateName && stateName !== "all") {
        where.OR = [
          { stateName: { equals: stateName, mode: "insensitive" } },
          { parent: { stateName: { equals: stateName, mode: "insensitive" }, deletedAt: null } },
        ];
      }
    }

    if (cleanSearch) {
      const searchClauses = [
        { name: { contains: cleanSearch, mode: "insensitive" } },
        { slug: { contains: cleanSearch, mode: "insensitive" } },
        { stateName: { contains: cleanSearch, mode: "insensitive" } },
      ];
      if (where.OR) {
        where.AND = [{ OR: where.OR }, { OR: searchClauses }];
        delete where.OR;
      } else {
        where.OR = searchClauses;
      }
    }

    let orderBy: any[];
    if (sortBy === "name_asc") orderBy = [{ name: "asc" }];
    else if (sortBy === "name_desc") orderBy = [{ name: "desc" }];
    else if (sortBy === "popular") orderBy = [{ isPopular: "desc" }, { displayOrder: "asc" }, { name: "asc" }];
    else if (sortBy === "order") orderBy = [{ displayOrder: "asc" }, { isPopular: "desc" }, { name: "asc" }];
    else orderBy = [{ isPopular: "desc" }, { displayOrder: "asc" }, { name: "asc" }];

    const [rows, total, statesCount, citiesCount, localitiesCount, popularCitiesCount, activeCount, inactiveCount] =
      await Promise.all([
        prisma.location.findMany({
          where,
          select: {
            ...LEAN_LOCATION_SELECT,
            pincodes: true,
            metaTitle: true,
            metaDescription: true,
            parent: {
              select: { id: true, name: true, slug: true, type: true, stateName: true, parentId: true },
            },
            _count: {
              select: {
                children: { where: { deletedAt: null } },
              },
            },
          },
          orderBy,
          skip,
          take: safeLimit,
        }),
        prisma.location.count({ where }),
        prisma.location.count({ where: { type: "STATE", deletedAt: null } }),
        prisma.location.count({ where: { type: "CITY", deletedAt: null } }),
        prisma.location.count({ where: { type: "LOCALITY", deletedAt: null } }),
        prisma.location.count({ where: { type: "CITY", isPopular: true, deletedAt: null } }),
        prisma.location.count({ where: { type, status: true, deletedAt: null } }),
        prisma.location.count({ where: { type, status: false, deletedAt: null } }),
      ]);

    // Lightweight listing counts for the current page only (<= 50 rows)
    const listingCountMap = new Map<number, number>();
    if (rows.length > 0 && type === "CITY") {
      const ids = rows.map((r) => r.id);
      const grouped = await prisma.businessListing.groupBy({
        by: ["cityId"],
        where: { cityId: { in: ids }, deletedAt: null },
        _count: { id: true },
      });
      for (const g of grouped) {
        if (g.cityId !== null) listingCountMap.set(g.cityId, g._count.id);
      }
    }

    const items = rows.map((r) => ({
      id: r.id,
      name: r.name,
      slug: r.slug,
      type: r.type,
      parentId: r.parentId,
      parentName: r.parent?.name || null,
      stateName: r.stateName || r.parent?.stateName || (r.parent?.type === "STATE" ? r.parent.name : null),
      isPopular: r.isPopular,
      displayOrder: r.displayOrder,
      isDefault: r.isDefault,
      status: r.status,
      pincodes: r.pincodes || [],
      metaTitle: r.metaTitle || "",
      metaDescription: r.metaDescription || "",
      childCount: r._count?.children ?? 0,
      listingCount: listingCountMap.get(r.id) ?? 0,
    }));

    return {
      items,
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
      counts: {
        states: statesCount,
        cities: citiesCount,
        localities: localitiesCount,
        popularCities: popularCitiesCount,
        active: activeCount,
        inactive: inactiveCount,
      },
    };
  }

  async getStatesSummary() {
    const cacheKey = "locations:states-summary";
    const cached = getCached<any[]>(cacheKey);
    if (cached) return cached;

    const [states, cityGroups, popularGroups, inactiveGroups, localityCountsByCity] = await Promise.all([
      prisma.location.findMany({
        where: { type: "STATE", deletedAt: null },
        select: {
          id: true,
          name: true,
          slug: true,
          status: true,
          displayOrder: true,
        },
        orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      }),
      prisma.location.groupBy({
        by: ["parentId", "stateName"],
        where: { type: "CITY", deletedAt: null },
        _count: { id: true },
      }),
      prisma.location.groupBy({
        by: ["parentId", "stateName"],
        where: { type: "CITY", isPopular: true, deletedAt: null },
        _count: { id: true },
      }),
      prisma.location.groupBy({
        by: ["parentId", "stateName"],
        where: { type: "CITY", status: false, deletedAt: null },
        _count: { id: true },
      }),
      prisma.location.findMany({
        where: { type: "LOCALITY", deletedAt: null },
        select: { stateName: true, parent: { select: { parentId: true, stateName: true } } },
      }),
    ]);

    const citiesByParent = new Map<number, number>();
    const citiesByName = new Map<string, number>();
    for (const g of cityGroups) {
      if (g.parentId !== null) {
        citiesByParent.set(g.parentId, (citiesByParent.get(g.parentId) || 0) + g._count.id);
      }
      if (g.stateName) {
        const key = g.stateName.toLowerCase().trim();
        citiesByName.set(key, (citiesByName.get(key) || 0) + g._count.id);
      }
    }

    const popByParent = new Map<number, number>();
    for (const g of popularGroups) {
      if (g.parentId !== null) {
        popByParent.set(g.parentId, (popByParent.get(g.parentId) || 0) + g._count.id);
      }
    }

    const inactiveByParent = new Map<number, number>();
    for (const g of inactiveGroups) {
      if (g.parentId !== null) {
        inactiveByParent.set(g.parentId, (inactiveByParent.get(g.parentId) || 0) + g._count.id);
      }
    }

    const locByParent = new Map<number, number>();
    const locByName = new Map<string, number>();
    for (const l of localityCountsByCity) {
      if (l.parent?.parentId) {
        locByParent.set(l.parent.parentId, (locByParent.get(l.parent.parentId) || 0) + 1);
      }
      const sn = (l.stateName || l.parent?.stateName || "").toLowerCase().trim();
      if (sn) locByName.set(sn, (locByName.get(sn) || 0) + 1);
    }

    const result = states.map((s) => {
      const nameKey = s.name.toLowerCase().trim();
      const citiesCount = citiesByParent.get(s.id) ?? citiesByName.get(nameKey) ?? 0;
      const popularCitiesCount = popByParent.get(s.id) ?? 0;
      const inactiveCitiesCount = inactiveByParent.get(s.id) ?? 0;
      const localitiesCount = locByParent.get(s.id) ?? locByName.get(nameKey) ?? 0;
      return {
        id: s.id,
        name: s.name,
        slug: s.slug,
        status: s.status,
        displayOrder: s.displayOrder,
        citiesCount,
        popularCitiesCount,
        activeCitiesCount: Math.max(0, citiesCount - inactiveCitiesCount),
        inactiveCitiesCount,
        localitiesCount,
      };
    });

    return setCached(cacheKey, result, 2 * 60 * 1000);
  }
  async findAll(
    type?: "STATE" | "CITY" | "LOCALITY",
    parentId?: number,
    search?: string,
    limit?: number
  ) {
    const cleanSearch = search?.trim() || "";
    const safeLimit = limit && Number.isFinite(limit) ? Math.min(200, Math.max(1, limit)) : undefined;

    if (!cleanSearch && !safeLimit) {
      const cacheKey = `locations:${type || "ALL"}:${parentId ?? "ALL"}`;
      const cached = getCached<any[]>(cacheKey);
      if (cached) return cached;

      const where: any = { status: true, deletedAt: null };
      if (type) where.type = type;
      if (parentId !== undefined) where.parentId = parentId;

      const rows = await prisma.location.findMany({
        where,
        select: LEAN_LOCATION_SELECT,
        orderBy: [{ isPopular: "desc" }, { displayOrder: "asc" }, { name: "asc" }],
      });
      return setCached(cacheKey, rows, 5 * 60 * 1000);
    }

    const where: any = { status: true, deletedAt: null };
    if (type) where.type = type;
    if (parentId !== undefined) where.parentId = parentId;
    if (cleanSearch) {
      where.OR = [
        { name: { contains: cleanSearch, mode: "insensitive" } },
        { stateName: { contains: cleanSearch, mode: "insensitive" } },
      ];
    }

    return prisma.location.findMany({
      where,
      select: LEAN_LOCATION_SELECT,
      orderBy: [{ isPopular: "desc" }, { displayOrder: "asc" }, { name: "asc" }],
      ...(safeLimit ? { take: safeLimit } : {}),
    });
  }

  async findPopular(type: "STATE" | "CITY" = "CITY") {
    const cacheKey = `locations:popular:${type}`;
    const cached = getCached<any[]>(cacheKey);
    if (cached) return cached;

    const rows = await prisma.location.findMany({
      where: { type, isPopular: true, status: true, deletedAt: null },
      select: LEAN_LOCATION_SELECT,
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      take: 100,
    });
    return setCached(cacheKey, rows, 5 * 60 * 1000);
  }

  async findDefault() {
    return prisma.location.findFirst({
      where: { isDefault: true, status: true, deletedAt: null },
    });
  }

  async findById(id: number) {
    return prisma.location.findFirst({
      where: { id, deletedAt: null },
      include: { children: true, parent: true },
    });
  }

  async findBySlug(slug: string, parentId?: number) {
    const where: any = { slug, deletedAt: null };
    if (parentId !== undefined) where.parentId = parentId;

    return prisma.location.findFirst({
      where,
      include: { children: true, parent: true },
    });
  }

  async create(data: CreateLocationInput) {
    const slug = data.slug || data.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    const payload: any = { ...data, slug };

    // Auto-resolve parentId <-> stateName linkage for clean hierarchy
    if (payload.type === "CITY") {
      if (payload.parentId && !payload.stateName) {
        const st = await prisma.location.findFirst({
          where: { id: Number(payload.parentId), type: "STATE", deletedAt: null },
          select: { name: true },
        });
        if (st) payload.stateName = st.name;
      } else if (!payload.parentId && payload.stateName) {
        const st = await prisma.location.findFirst({
          where: { name: { equals: String(payload.stateName).trim(), mode: "insensitive" }, type: "STATE", deletedAt: null },
          select: { id: true, name: true },
        });
        if (st) {
          payload.parentId = st.id;
          payload.stateName = st.name;
        }
      }
    } else if (payload.type === "LOCALITY" && payload.parentId && !payload.stateName) {
      const city = await prisma.location.findFirst({
        where: { id: Number(payload.parentId), type: "CITY", deletedAt: null },
        select: { stateName: true },
      });
      if (city?.stateName) payload.stateName = city.stateName;
    }

    const created = await prisma.location.create({ data: payload });
    invalidateCachePrefix("locations:");
    return created;
  }

  async update(id: number, data: UpdateLocationInput) {
    const payload: any = { ...data };
    if (payload.stateName && !payload.parentId && payload.type !== "LOCALITY" && payload.type !== "STATE") {
      const existing = await prisma.location.findFirst({ where: { id }, select: { type: true } });
      if (existing?.type === "CITY") {
        const st = await prisma.location.findFirst({
          where: { name: { equals: String(payload.stateName).trim(), mode: "insensitive" }, type: "STATE", deletedAt: null },
          select: { id: true, name: true },
        });
        if (st) {
          payload.parentId = st.id;
          payload.stateName = st.name;
        }
      }
    }
    const updated = await prisma.location.update({
      where: { id },
      data: payload,
    });
    invalidateCachePrefix("locations:");
    return updated;
  }

  async ensureLocality(
    cityId: number | null | undefined,
    localityName: string | null | undefined,
    pincode?: string | null | undefined
  ) {
    const cleanName = String(localityName || "").trim().replace(/\s+/g, " ");
    const numericCityId = Number(cityId);
    if (!Number.isInteger(numericCityId) || numericCityId <= 0 || cleanName.length < 2) {
      return null;
    }

    const safeName = cleanName.slice(0, 100);
    const cleanPin =
      typeof pincode === "string" && /^\d{6}$/.test(pincode.trim()) ? pincode.trim() : null;

    const city = await prisma.location.findFirst({
      where: { id: numericCityId, type: "CITY", deletedAt: null },
      select: { id: true, stateName: true },
    });
    if (!city) return null;

    const existing = await prisma.location.findFirst({
      where: {
        type: "LOCALITY",
        parentId: city.id,
        name: { equals: safeName, mode: "insensitive" },
        deletedAt: null,
      },
      select: { ...LEAN_LOCATION_SELECT, pincodes: true },
    });

    if (existing) {
      if (cleanPin && !(existing.pincodes || []).includes(cleanPin)) {
        const updated = await prisma.location.update({
          where: { id: existing.id },
          data: { pincodes: { push: cleanPin } },
          select: { ...LEAN_LOCATION_SELECT, pincodes: true },
        });
        invalidateCachePrefix("locations:");
        return updated;
      }
      if (!existing.status) {
        const restored = await prisma.location.update({
          where: { id: existing.id },
          data: { status: true },
          select: { ...LEAN_LOCATION_SELECT, pincodes: true },
        });
        invalidateCachePrefix("locations:");
        return restored;
      }
      return existing;
    }

    const baseSlug =
      safeName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "") || `locality-${Date.now()}`;

    const created = await prisma.location.create({
      data: {
        name: safeName,
        slug: baseSlug,
        type: "LOCALITY",
        parentId: city.id,
        stateName: city.stateName ?? null,
        pincodes: cleanPin ? [cleanPin] : [],
        status: true,
        isLegacy: false,
      },
      select: { ...LEAN_LOCATION_SELECT, pincodes: true },
    });
    invalidateCachePrefix("locations:");
    return created;
  }

  async softDelete(id: number) {
    await prisma.location.update({
      where: { id },
      data: { deletedAt: new Date(), status: false },
    });
    invalidateCachePrefix("locations:");
    return true;
  }
}

export const locationRepository = new LocationRepository();
