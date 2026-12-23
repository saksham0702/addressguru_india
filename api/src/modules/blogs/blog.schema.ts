import { z } from "zod";

export const faqItemSchema = z.object({
  question: z.string().trim().min(1),
  answer: z.string().trim().min(1),
});

export const createBlogCategorySchema = z.object({
  name: z.string().trim().min(2, "Category name is required"),
  slug: z.string().trim().optional(),
  description: z.string().trim().optional(),
});

export const createBlogSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters"),
  slug: z.string().trim().optional(),
  content: z.string().min(1, "Content is required"),
  excerpt: z.string().max(300).optional(),
  coverImage: z.string().optional().nullable(),
  categoryId: z.coerce.number().int().positive().optional().nullable(),
  category_id: z.coerce.number().int().positive().optional().nullable(),
  tags: z.union([z.array(z.string()), z.string()]).optional(),
  status: z.enum(["draft", "published", "rejected"]).optional(),
  featured: z.union([z.boolean(), z.string()]).optional(),
  seo: z.any().optional(),
  seoTitle: z.string().optional(),
  seoDescription: z.string().optional(),
  seoKeywords: z.union([z.array(z.string()), z.string()]).optional(),
  faqs: z.union([z.array(z.any()), z.string()]).optional(),
});

export const updateBlogSchema = createBlogSchema.partial();

export const updateBlogStatusSchema = z.object({
  status: z.enum(["draft", "published", "rejected"]),
  rejectionReason: z.string().optional().nullable(),
});
