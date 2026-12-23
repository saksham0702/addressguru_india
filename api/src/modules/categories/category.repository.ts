import { prisma } from "../../lib/prisma.js";
import type {
  CategoryType,
  CreateCategoryInput,
  UpdateCategoryInput,
  CategoryFilterQuery,
} from "./category.types.js";

export class CategoryRepository {
  /**
   * Normalizes category type strings from queries/legacy sources into CategoryType enum.
   */
  normalizeType(type?: string): CategoryType | undefined {
    if (!type) return undefined;
    const norm = type.toUpperCase().trim();
    if (norm === "JOB" || norm === "JOBS") return "JOB";
    if (norm === "PROPERTY" || norm === "PROPERTIES") return "PROPERTY";
    if (norm === "MARKETPLACE" || norm === "MARKET") return "MARKETPLACE";
    if (norm === "BUSINESS") return "BUSINESS";
    return undefined;
  }

  async findAll(options?: CategoryFilterQuery) {
    const where: any = { isActive: true, deletedAt: null };

    const typeEnum = this.normalizeType(options?.type);
    if (typeEnum) {
      where.type = typeEnum;
    }

    if (options?.onlyParents || options?.parentId === "null" || options?.parentId === null) {
      where.parentId = null;
    } else if (options?.parentId !== undefined) {
      where.parentId = Number(options.parentId);
    }

    if (options?.isPopular !== undefined) {
      where.isPopular = options.isPopular;
    }

    if (options?.search) {
      where.OR = [
        { name: { contains: options.search, mode: "insensitive" } },
        { slug: { contains: options.search, mode: "insensitive" } },
        { description: { contains: options.search, mode: "insensitive" } },
      ];
    }

    const includeSubs = options?.includeSubcategories ?? true;

    return prisma.category.findMany({
      where,
      ...(includeSubs
        ? {
            include: {
              subCategories: {
                where: { isActive: true, deletedAt: null },
                orderBy: { sortOrder: "asc" },
              },
              parent: {
                select: { id: true, name: true, slug: true },
              },
            },
          }
        : {}),
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    });
  }

  async findTree(type?: string) {
    const where: any = {
      parentId: null,
      isActive: true,
      deletedAt: null,
    };

    const typeEnum = this.normalizeType(type);
    if (typeEnum) {
      where.type = typeEnum;
    }

    return prisma.category.findMany({
      where,
      include: {
        subCategories: {
          where: { isActive: true, deletedAt: null },
          include: {
            subCategories: {
              where: { isActive: true, deletedAt: null },
              orderBy: { sortOrder: "asc" },
            },
          },
          orderBy: { sortOrder: "asc" },
        },
      },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    });
  }

  async findSubCategories(parentId: number) {
    return prisma.category.findMany({
      where: {
        parentId,
        isActive: true,
        deletedAt: null,
      },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    });
  }

  async findById(id: number) {
    return prisma.category.findFirst({
      where: { id, deletedAt: null },
      include: {
        subCategories: {
          where: { isActive: true, deletedAt: null },
          orderBy: { sortOrder: "asc" },
        },
        parent: true,
      },
    });
  }

  async findBySlug(slug: string) {
    return prisma.category.findFirst({
      where: { slug, deletedAt: null },
      include: {
        subCategories: {
          where: { isActive: true, deletedAt: null },
          orderBy: { sortOrder: "asc" },
        },
        parent: true,
      },
    });
  }

  async create(data: CreateCategoryInput) {
    const slug =
      data.slug ||
      data.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

    const typeEnum = this.normalizeType(data.type as string) || "BUSINESS";

    const created = await prisma.category.create({
      data: {
        ...data,
        type: typeEnum,
        slug,
      },
    });

    // If a subcategory was created, ensure the parent has hasSubCategories = true
    if (created.parentId) {
      await prisma.category.update({
        where: { id: created.parentId },
        data: { hasSubCategories: true },
      });
    }

    return created;
  }

  async update(id: number, data: UpdateCategoryInput) {
    const updatePayload: any = { ...data };
    if (data.type) {
      updatePayload.type = this.normalizeType(data.type as string) || data.type;
    }

    const updated = await prisma.category.update({
      where: { id },
      data: updatePayload,
    });

    if (updated.parentId) {
      await prisma.category.update({
        where: { id: updated.parentId },
        data: { hasSubCategories: true },
      });
    }

    return updated;
  }

  async softDelete(id: number) {
    await prisma.category.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
    });

    // Also soft delete child subcategories
    await prisma.category.updateMany({
      where: { parentId: id },
      data: { deletedAt: new Date(), isActive: false },
    });

    return true;
  }
}

export const categoryRepository = new CategoryRepository();
