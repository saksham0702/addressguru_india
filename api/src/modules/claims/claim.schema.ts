import { z } from "zod";

export const submitClaimSchema = z.object({
  fullName: z.string().min(2, "Full name is required"),
  email: z.string().email("Valid email is required"),
  countryCode: z.string().optional(),
  mobileNumber: z.string().min(6, "Valid mobile number is required"),
  idProofImage: z.string().optional().nullable(),
  reasonForClaim: z.string().optional().nullable(),
  message: z.string().optional().nullable(),
});

export const claimParamsSchema = z.object({
  type: z.string().min(1, "Listing type is required"),
  slug: z.string().min(1, "Listing slug is required"),
});

export const reviewClaimSchema = z.object({
  status: z.enum(["approved", "rejected", "APPROVED", "REJECTED"]),
  adminNote: z.string().optional(),
});
