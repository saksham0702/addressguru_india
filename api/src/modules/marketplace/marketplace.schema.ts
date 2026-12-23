import { z } from "zod";

export const createMarketplaceListingSchema = z.object({
  categoryId: z.number().or(z.string().transform(Number)),
  subCategoryId: z.number().or(z.string().transform(Number)).optional().nullable(),
  title: z.string().min(2, "Title must be at least 2 characters"),
  description: z.string().min(5, "Description must be at least 5 characters"),
  condition: z.string().min(1, "Condition is required"),
  priceAmount: z.number().or(z.string().transform(Number)).optional().nullable(),
  priceCurrency: z.string().optional(),
  isNegotiable: z.boolean().optional(),
  isFixed: z.boolean().optional(),
  isFree: z.boolean().optional(),
  priceType: z.string().optional(),
  additionalFields: z.any().optional(),
  slug: z.string().optional(),
  seo: z.any().optional(),
});

export const updateMarketplaceStepParamsSchema = z.object({
  slug: z.string().min(1, "Slug is required"),
  step: z.string().regex(/^[1-5]$/, "Step must be between 1 and 5"),
});

export const updateMarketplaceStatusSchema = z.object({
  status: z.enum(["approved", "rejected", "unapproved", "pending", "APPROVED", "REJECTED", "PENDING"]),
  rejectionReason: z.string().optional(),
  adminNote: z.string().optional(),
});

export const marketplaceSlugParamsSchema = z.object({
  slug: z.string().min(1, "Slug is required"),
});
