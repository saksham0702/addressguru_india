import { prisma } from "../../lib/prisma.js";
import type { CreateFeatureInput, UpdateFeatureInput, AssignCategoryFeaturesInput } from "./feature.types.js";

export class FeatureRepository {
  async findAll(type?: "FACILITY" | "SERVICE" | "COURSE" | "PAYMENT_MODE", isActive?: boolean) {
    const where: any = { isDeleted: false };
    if (type) where.type = type;
    if (isActive !== undefined) where.isActive = isActive;

    return prisma.feature.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });
  }

  async findPaginated(params: {
    type?: "FACILITY" | "SERVICE" | "COURSE" | "PAYMENT_MODE" | undefined;
    isActive?: boolean | undefined;
    search?: string | undefined;
    page: number;
    limit: number;
  }) {
    const { type, isActive, search, page, limit } = params;
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(200, Math.max(1, limit));
    const skip = (safePage - 1) * safeLimit;
    const cleanSearch = search?.trim() || "";

    const where: any = { isDeleted: false };
    if (type) where.type = type;
    if (isActive !== undefined) where.isActive = isActive;
    if (cleanSearch) {
      where.OR = [
        { name: { contains: cleanSearch, mode: "insensitive" } },
        { slug: { contains: cleanSearch, mode: "insensitive" } },
      ];
    }

    const [items, total, grouped] = await Promise.all([
      prisma.feature.findMany({
        where,
        orderBy: { name: "asc" },
        skip,
        take: safeLimit,
      }),
      prisma.feature.count({ where }),
      prisma.feature.groupBy({
        by: ["type"],
        where: { isDeleted: false },
        _count: { id: true },
      }),
    ]);

    const countsByType: Record<string, number> = {
      FACILITY: 0,
      SERVICE: 0,
      COURSE: 0,
      PAYMENT_MODE: 0,
    };
    for (const g of grouped) {
      countsByType[g.type] = g._count.id;
    }

    return {
      items,
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
      countsByType,
    };
  }

  async findById(id: number) {
    return prisma.feature.findFirst({
      where: { id, isDeleted: false },
    });
  }

  async findBySlug(slug: string) {
    return prisma.feature.findFirst({
      where: { slug, isDeleted: false },
    });
  }

  async create(data: CreateFeatureInput) {
    const slug = data.slug || data.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    return prisma.feature.create({
      data: {
        ...data,
        slug,
      },
    });
  }

  async update(id: number, data: UpdateFeatureInput) {
    return prisma.feature.update({
      where: { id },
      data,
    });
  }

  async softDelete(id: number) {
    return prisma.feature.update({
      where: { id },
      data: { isDeleted: true, isActive: false },
    });
  }

  // CategoryFeatures management
  async getCategoryFeatures(categoryId: number, subCategoryId?: number | null) {
    return prisma.categoryFeature.findUnique({
      where: {
        categoryId_subCategoryId: {
          categoryId,
          subCategoryId: subCategoryId ?? null as any,
        },
      },
    });
  }

  async upsertCategoryFeatures(input: AssignCategoryFeaturesInput) {
    const { categoryId, subCategoryId = null, facilities = [], services = [], courses = [], paymentModes = [] } = input;

    return prisma.categoryFeature.upsert({
      where: {
        categoryId_subCategoryId: {
          categoryId,
          subCategoryId: subCategoryId ?? null as any,
        },
      },
      update: {
        facilities,
        services,
        courses,
        paymentModes,
      },
      create: {
        categoryId,
        subCategoryId: subCategoryId ?? null,
        facilities,
        services,
        courses,
        paymentModes,
      },
    });
  }
}

export const featureRepository = new FeatureRepository();
