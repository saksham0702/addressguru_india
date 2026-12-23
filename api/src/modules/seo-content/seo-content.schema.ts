import { z } from "zod";

export const faqItemSchema = z.object({
  question: z.string().min(1),
  answer: z.string().min(1),
});

export const upsertSeoContentSchema = z.object({
  categoryId: z.coerce.number().int().positive(),
  cityId: z.coerce.number().int().positive(),
  heading: z.string().max(300).optional().default(""),
  contentHtml: z.string().optional().default(""),
  pricingContent: z.string().optional().default(""),
  faqs: z.array(faqItemSchema).optional().default([]),
});

export const updateSeoContentSchema = upsertSeoContentSchema.partial();

export const seoContentIdParamsSchema = z.object({
  id: z.string().regex(/^\d+$/, "SEO content ID must be an integer"),
});
