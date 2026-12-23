import { prisma } from "../../lib/prisma.js";
import { NotFoundError } from "../../common/errors/app-error.js";

export interface UpsertSeoContentInput {
  categoryId: number;
  cityId: number;
  heading?: string;
  contentHtml?: string;
  pricingContent?: string;
  faqs?: Array<{ question: string; answer: string }>;
}

export class SeoContentService {
  async listAll() {
    return prisma.categorySeoContent.findMany({
      where: { isDeleted: false },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        city: { select: { id: true, name: true, slug: true } },
      },
      orderBy: { updatedAt: "desc" },
    });
  }

  async lookup(params: {
    categoryId?: number | undefined;
    cityId?: number | undefined;
    categorySlug?: string | undefined;
    citySlug?: string | undefined;
  }) {
    let categoryId = params.categoryId;
    let cityId = params.cityId;

    if (!categoryId && params.categorySlug) {
      const cat = await prisma.category.findFirst({
        where: { slug: params.categorySlug, isDeleted: false },
        select: { id: true },
      });
      categoryId = cat?.id;
    }

    if (!cityId && params.citySlug) {
      const city = await prisma.location.findFirst({
        where: { slug: params.citySlug, deletedAt: null },
        select: { id: true },
      });
      cityId = city?.id;
    }

    if (!categoryId || !cityId) return null;

    return prisma.categorySeoContent.findFirst({
      where: { categoryId, cityId, isDeleted: false },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        city: { select: { id: true, name: true, slug: true } },
      },
    });
  }

  async upsert(input: UpsertSeoContentInput) {
    const [category, city] = await Promise.all([
      prisma.category.findFirst({ where: { id: input.categoryId, isDeleted: false } }),
      prisma.location.findFirst({ where: { id: input.cityId, deletedAt: null } }),
    ]);

    if (!category) throw new NotFoundError(`Category ${input.categoryId} not found`);
    if (!city) throw new NotFoundError(`City ${input.cityId} not found`);

    const heading = (input.heading || "").trim() || `${category.name} in ${city.name}`;
    const faqs = Array.isArray(input.faqs) ? input.faqs : [];

    return prisma.categorySeoContent.upsert({
      where: {
        categoryId_cityId: {
          categoryId: input.categoryId,
          cityId: input.cityId,
        },
      },
      create: {
        categoryId: input.categoryId,
        cityId: input.cityId,
        heading,
        contentHtml: input.contentHtml || "",
        pricingContent: input.pricingContent || "",
        faqs,
        isDeleted: false,
      },
      update: {
        heading,
        contentHtml: input.contentHtml || "",
        pricingContent: input.pricingContent || "",
        faqs,
        isDeleted: false,
      },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        city: { select: { id: true, name: true, slug: true } },
      },
    });
  }

  async updateById(id: number, input: Partial<UpsertSeoContentInput>) {
    const existing = await prisma.categorySeoContent.findFirst({
      where: { id, isDeleted: false },
    });
    if (!existing) throw new NotFoundError(`SEO content ${id} not found`);

    return prisma.categorySeoContent.update({
      where: { id },
      data: {
        ...(input.categoryId !== undefined ? { categoryId: input.categoryId } : {}),
        ...(input.cityId !== undefined ? { cityId: input.cityId } : {}),
        ...(input.heading !== undefined ? { heading: input.heading } : {}),
        ...(input.contentHtml !== undefined ? { contentHtml: input.contentHtml } : {}),
        ...(input.pricingContent !== undefined ? { pricingContent: input.pricingContent } : {}),
        ...(input.faqs !== undefined ? { faqs: input.faqs } : {}),
      },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        city: { select: { id: true, name: true, slug: true } },
      },
    });
  }

  async deleteById(id: number) {
    const existing = await prisma.categorySeoContent.findFirst({
      where: { id, isDeleted: false },
    });
    if (!existing) throw new NotFoundError(`SEO content ${id} not found`);

    await prisma.categorySeoContent.update({
      where: { id },
      data: { isDeleted: true },
    });
    return true;
  }
}

export const seoContentService = new SeoContentService();
