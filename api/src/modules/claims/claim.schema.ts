import { z } from "zod";

export const submitClaimSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(120),
  email: z.string().trim().email("Valid email is required").max(150),
  countryCode: z.string().trim().max(10).optional(),
  mobileNumber: z.string().trim().min(6, "Valid mobile number is required").max(20),
  idProofImage: z.string().trim().max(500).optional().nullable(),
  reasonForClaim: z.string().trim().max(1000).optional().nullable(),
  message: z.string().trim().max(1000).optional().nullable(),
});

export const claimParamsSchema = z.object({
  type: z.string().min(1, "Listing type is required"),
  slug: z.string().min(1, "Listing slug is required"),
});

export const reviewClaimSchema = z.object({
  status: z.enum(["approved", "rejected", "APPROVED", "REJECTED"]),
  adminNote: z.string().trim().max(1000).optional().nullable(),
  targetUserId: z.number().int().positive().optional(),
  sendEmail: z.boolean().optional(),
});

export const transferClaimSchema = z.object({
  adminNote: z.string().trim().max(1000).optional().nullable(),
  targetUserId: z.number().int().positive().optional(),
  sendEmail: z.boolean().optional(),
});

export const sendClaimMessageSchema = z.object({
  message: z.string().trim().min(1, "Message is required").max(2000),
  channel: z.enum(["email", "whatsapp", "note"]).optional(),
});
