import { z } from "zod";

export const getLocationParamsSchema = z.object({
  idOrSlug: z.string().min(1, "Location ID or slug is required"),
});

export const createLocationSchema = z.object({
  name: z.string().min(2, "Location name must be at least 2 characters").max(100),
  slug: z.string().min(2).max(120).optional(),
  type: z.enum(["STATE", "CITY", "LOCALITY"]).default("CITY"),
  parentId: z.coerce.number().int().positive().nullable().optional(),
  stateName: z.string().max(100).nullable().optional(),
  state: z.string().max(100).nullable().optional(),
  legacyDistrictId: z.number().int().nullable().optional(),
  legacyStateId: z.number().int().nullable().optional(),
  status: z.boolean().default(true),
  isPopular: z.boolean().optional(),
  displayOrder: z.number().int().optional(),
  isDefault: z.boolean().optional(),
  iconSvg: z.string().optional().nullable(),
  image: z.string().optional().nullable(),
  pincodes: z.array(z.string()).optional(),
  lat: z.number().optional().nullable(),
  lng: z.number().optional().nullable(),
  metaTitle: z.string().optional().nullable(),
  metaDescription: z.string().optional().nullable(),
  addedById: z.number().int().optional().nullable(),
});

export const updateLocationSchema = createLocationSchema.partial();
