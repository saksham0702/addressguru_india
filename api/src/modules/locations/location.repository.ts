import { prisma } from "../../lib/prisma.js";
import type { CreateLocationInput, UpdateLocationInput } from "./location.types.js";

export class LocationRepository {
  async findAll(type?: "STATE" | "CITY" | "LOCALITY", parentId?: number) {
    const where: any = { status: true, deletedAt: null };
    if (type) where.type = type;
    if (parentId !== undefined) where.parentId = parentId;

    return prisma.location.findMany({
      where,
      include: { children: true },
      orderBy: [{ isPopular: "desc" }, { displayOrder: "asc" }, { name: "asc" }],
    });
  }

  async findPopular(type: "STATE" | "CITY" = "CITY") {
    return prisma.location.findMany({
      where: { type, isPopular: true, status: true, deletedAt: null },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    });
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
    return prisma.location.create({
      data: {
        ...data,
        slug,
      },
    });
  }

  async update(id: number, data: UpdateLocationInput) {
    return prisma.location.update({
      where: { id },
      data,
    });
  }

  async softDelete(id: number) {
    await prisma.location.update({
      where: { id },
      data: { deletedAt: new Date(), status: false },
    });
    return true;
  }
}

export const locationRepository = new LocationRepository();
