import { z } from "zod";

export const submitReviewSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(120),
  email: z.string().trim().email("Valid email is required").max(150),
  rating: z.coerce.number().int().min(1, "Minimum rating is 1").max(5, "Maximum rating is 5"),
  reviewText: z.string().trim().max(2000).optional().nullable(),
});

export const reviewParamsSchema = z.object({
  type: z.string().min(1, "Listing type is required"),
  slug: z.string().min(1, "Listing slug is required"),
});

export const updateReviewStatusSchema = z.object({
  status: z.enum(["approved", "rejected", "pending", "APPROVED", "REJECTED", "PENDING"]),
});
