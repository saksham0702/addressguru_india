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

export class LocationRepository {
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
    const created = await prisma.location.create({
      data: {
        ...data,
        slug,
      },
    });
    invalidateCachePrefix("locations:");
    return created;
  }

  async update(id: number, data: UpdateLocationInput) {
    const updated = await prisma.location.update({
      where: { id },
      data,
    });
    invalidateCachePrefix("locations:");
    return updated;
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
