import { z } from "zod";

export const getCategoryParamsSchema = z.object({
  idOrSlug: z.string().min(1, "Category ID or slug is required"),
});

export const categoryIdParamSchema = z.object({
  id: z.string().regex(/^\d+$/, "Category ID must be an integer"),
});

export const createCategorySchema = z.object({
  name: z.string().min(2, "Category name must be at least 2 characters").max(100),
  slug: z.string().min(2).max(120).optional(),
  description: z.string().max(1000).optional().nullable(),
  type: z.enum(["BUSINESS", "MARKETPLACE", "JOB", "PROPERTY"]).default("BUSINESS"),
  parentId: z.coerce.number().int().positive().nullable().optional(),
  legacyCatId: z.number().int().nullable().optional(),
  image: z.string().optional().nullable(),
  icon: z.string().optional().nullable(),
  iconSvg: z.string().optional().nullable(),
  iconPng: z.string().optional().nullable(),
  color: z.string().max(30).optional().nullable(),
  textColor: z.string().max(30).optional().nullable(),
  sortOrder: z.number().int().default(0),
  isPopular: z.boolean().default(false),
  tags: z.array(z.string()).default([]),
  imageLayout: z.enum(["slider", "grid"]).default("slider"),
  ctaButtonText: z.string().default("Enquire Now"),
  enableBookingRooms: z.boolean().default(false),
  seoTitle: z.string().max(200).optional().nullable(),
  seoDescription: z.string().max(500).optional().nullable(),
  seoOgImage: z.string().optional().nullable(),
  isActive: z.boolean().default(true),
});

export const updateCategorySchema = createCategorySchema.partial();

export const listCategoriesQuerySchema = z.object({
  type: z.string().optional(),
  parentId: z.string().optional(),
  onlyParents: z.enum(["true", "false", "1", "0"]).optional(),
  popular: z.enum(["true", "false", "1", "0"]).optional(),
  tree: z.enum(["true", "false", "1", "0"]).optional(),
  includeSubcategories: z.enum(["true", "false", "1", "0"]).optional(),
  includeSvg: z.enum(["true", "false", "1", "0"]).optional(),
  search: z.string().optional(),
});
