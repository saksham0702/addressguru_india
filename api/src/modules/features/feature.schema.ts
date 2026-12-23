import { z } from "zod";

export const getFeatureParamsSchema = z.object({
  idOrSlug: z.string().min(1, "Feature ID or slug is required"),
});

export const createFeatureSchema = z.object({
  name: z.string().min(2).max(100),
  slug: z.string().min(2).max(120).optional(),
  type: z.enum(["FACILITY", "SERVICE", "COURSE", "PAYMENT_MODE"]),
  iconSvg: z.string().optional().nullable(),
  isActive: z.boolean().default(true),
});

export const updateFeatureSchema = createFeatureSchema.partial();

export const assignCategoryFeaturesSchema = z.object({
  categoryId: z.number().int().positive(),
  subCategoryId: z.number().int().positive().nullable().optional(),
  facilities: z.array(z.number().int().positive()).optional(),
  services: z.array(z.number().int().positive()).optional(),
  courses: z.array(z.number().int().positive()).optional(),
  paymentModes: z.array(z.number().int().positive()).optional(),
});
