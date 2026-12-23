import { z } from "zod";

export const sendEnquirySchema = z.object({
  fullName: z.string().min(2, "Full name is required"),
  email: z.string().email("Valid email is required"),
  countryCode: z.string().optional(),
  mobileNumber: z.string().min(6, "Valid mobile number is required"),
  message: z.string().max(2000).optional().nullable(),
  skills: z.string().max(500).optional().nullable(),
  exp: z.string().max(100).optional().nullable(),
});

export const enquiryParamsSchema = z.object({
  type: z.string().min(1, "Listing type is required"),
  slug: z.string().min(1, "Listing slug is required"),
});

export const updateEnquiryStatusSchema = z.object({
  status: z.string().min(1, "Status is required"),
});
