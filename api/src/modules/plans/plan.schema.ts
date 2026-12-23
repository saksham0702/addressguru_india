import { z } from "zod";

export const getPlanParamsSchema = z.object({
  idOrSlug: z.string().min(1, "Plan ID or slug is required"),
});

export const createPlanSchema = z.object({
  name: z.string().min(2).max(100),
  planType: z.enum(["BUSINESS", "MARKETPLACE", "PROPERTY", "JOB"]).default("BUSINESS"),
  slug: z.string().min(2).max(120).optional(),
  tagline: z.string().max(255).optional().nullable(),
  displayOrder: z.number().int().default(0),
  durationInDays: z.number().int().default(365),
  planCode: z.string().min(2).max(50),
  currency: z.string().default("INR"),
  price: z.number().min(0).default(0),
  actualPrice: z.number().min(0).optional().nullable(),
  discountPercentage: z.number().min(0).max(100).default(0),
  billingCycle: z.enum(["YEAR", "MONTH", "ONE_TIME"]).default("YEAR"),
  tableFeatures: z.any().optional(),
  features: z.array(z.string()).default([]),
  theme: z.enum(["default", "blue", "green", "gold"]).default("default"),
  ctaLabel: z.string().default("Get Started"),
  isHighlighted: z.boolean().default(false),
});

export const updatePlanSchema = createPlanSchema.partial().extend({
  isActive: z.boolean().optional(),
});
