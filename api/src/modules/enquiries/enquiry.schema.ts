import { z } from "zod";

export const ALLOWED_ENQUIRY_STATUSES = [
  "new",
  "interested",
  "by_mistake",
  "not_interested",
  "converted",
  "fake",
  "wrong_information",
  "pending",
  "reviewing",
  "shortlisted",
  "interview",
  "offered",
  "hired",
  "accepted",
  "rejected",
  "withdrawn",
] as const;

export const sendEnquirySchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(120),
  email: z.string().trim().email("Valid email is required").max(150),
  countryCode: z.string().trim().max(10).optional(),
  mobileNumber: z.string().trim().min(6, "Valid mobile number is required").max(20),
  message: z.string().trim().max(2000).optional().nullable(),
  skills: z.string().trim().max(500).optional().nullable(),
  exp: z.string().trim().max(100).optional().nullable(),
});

export const enquiryParamsSchema = z.object({
  type: z.string().min(1, "Listing type is required"),
  slug: z.string().min(1, "Listing slug is required"),
});

export const updateEnquiryStatusSchema = z.object({
  status: z.enum(ALLOWED_ENQUIRY_STATUSES),
});
