import { prisma } from "../../lib/prisma.js";
import {
  applyBusinessPlanGating,
  BUSINESS_HAS_MEDIA_WHERE,
  HAS_IMAGES_WHERE,
  JOB_HAS_MEDIA_WHERE,
} from "../../common/utils/plan-access.js";

export const searchService = {
  async unifiedSearch(queryText: string, citySlug?: string, limit = 10) {
    const q = queryText.trim();
    if (!q) {
      return { businesses: [], properties: [], marketplace: [], jobs: [], categories: [], locations: [] };
    }

    const cityFilter = citySlug
      ? { city: { slug: citySlug } }
      : {};

    const [businesses, properties, marketplace, jobs, categories, locations] = await Promise.all([
      prisma.businessListing.findMany({
        where: {
          status: "APPROVED",
          isDeleted: false,
          ...cityFilter,
          AND: [BUSINESS_HAS_MEDIA_WHERE],
          OR: [
            { businessName: { contains: q, mode: "insensitive" } },
            { description: { contains: q, mode: "insensitive" } },
            { locality: { contains: q, mode: "insensitive" } },
          ],
        },
        include: { category: { select: { id: true, name: true, slug: true } }, city: { select: { id: true, name: true, slug: true } }, plan: true },
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
      prisma.propertyListing.findMany({
        where: {
          status: "APPROVED",
          isDeleted: false,
          ...cityFilter,
          ...HAS_IMAGES_WHERE,
          OR: [
            { title: { contains: q, mode: "insensitive" } },
            { description: { contains: q, mode: "insensitive" } },
            { locality: { contains: q, mode: "insensitive" } },
          ],
        },
        include: { category: { select: { id: true, name: true, slug: true } }, city: { select: { id: true, name: true, slug: true } } },
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
      prisma.marketplaceListing.findMany({
        where: {
          status: "APPROVED",
          isDeleted: false,
          ...cityFilter,
          ...HAS_IMAGES_WHERE,
          OR: [
            { title: { contains: q, mode: "insensitive" } },
            { description: { contains: q, mode: "insensitive" } },
          ],
        },
        include: { category: { select: { id: true, name: true, slug: true } }, city: { select: { id: true, name: true, slug: true } } },
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
      prisma.jobListing.findMany({
        where: {
          status: "APPROVED",
          isPublished: true,
          isDeleted: false,
          ...cityFilter,
          AND: [JOB_HAS_MEDIA_WHERE],
          OR: [
            { title: { contains: q, mode: "insensitive" } },
            { description: { contains: q, mode: "insensitive" } },
            { sector: { contains: q, mode: "insensitive" } },
          ],
        },
        include: { category: { select: { id: true, name: true, slug: true } }, city: { select: { id: true, name: true, slug: true } } },
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
      prisma.category.findMany({
        where: {
          isDeleted: false,
          name: { contains: q, mode: "insensitive" },
        },
        select: { id: true, name: true, slug: true, type: true },
        take: 6,
      }),
      prisma.location.findMany({
        where: {
          deletedAt: null,
          name: { contains: q, mode: "insensitive" },
        },
        select: { id: true, name: true, slug: true, type: true },
        take: 6,
      }),
    ]);

    return {
      businesses: businesses.map((b) => applyBusinessPlanGating(b)),
      properties,
      marketplace,
      jobs,
      categories,
      locations,
    };
  },
};
