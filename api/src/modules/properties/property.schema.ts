import { z } from "zod";

export const createPropertyListingSchema = z.object({
  categoryId: z.number().or(z.string().transform(Number)),
  subCategoryId: z.number().or(z.string().transform(Number)).optional().nullable(),
  soldBy: z.string().optional(),
  caeNumber: z.string().optional().nullable(),
  title: z.string().min(2, "Title must be at least 2 characters"),
  description: z.string().min(5, "Description must be at least 5 characters"),
  purpose: z.string().optional(),
  priceAmount: z.number().or(z.string().transform(Number)).optional().nullable(),
  priceCurrency: z.string().optional(),
  priceNegotiable: z.boolean().optional(),
  pricePeriod: z.string().optional(),
  priceType: z.string().optional().nullable(),
  areaSize: z.number().or(z.string().transform(Number)).optional().nullable(),
  areaUnit: z.string().optional(),
  floorNumber: z.string().optional().nullable(),
  paymentModes: z.array(z.number()).optional(),
  additionalFields: z.any().optional(),
  images: z.array(z.string()).optional(),
  contactPersonName: z.string().optional().nullable(),
  email: z.string().optional().nullable(),
  cityId: z.number().or(z.string().transform(Number)).optional().nullable(),
  countryCode: z.string().optional().nullable(),
  mobileNumber: z.string().optional().nullable(),
  altCountryCode: z.string().optional().nullable(),
  alternateMobileNumber: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  locality: z.string().optional().nullable(),
  hasWebsite: z.boolean().optional().nullable(),
  websiteLink: z.string().optional().nullable(),
  videoLink: z.string().optional().nullable(),
  socialLinks: z.any().optional(),
  planId: z.number().or(z.string().transform(Number)).optional().nullable(),
  stepCompleted: z.number().optional(),
  slug: z.string().optional(),
  seo: z.any().optional(),
}).passthrough();

export const updatePropertyStepParamsSchema = z.object({
  slug: z.string().min(1, "Slug is required"),
  step: z.string().regex(/^[1-5]$/, "Step must be between 1 and 5"),
});

export const updatePropertyStatusSchema = z.object({
  status: z.enum(["approved", "rejected", "unapproved", "pending", "APPROVED", "REJECTED", "PENDING"]),
  rejectionReason: z.string().optional(),
  adminNote: z.string().optional(),
});

export const updatePropertyLeadStatusSchema = z.object({
  leadStatus: z.enum(["hot", "warm", "cold", "new", "HOT", "WARM", "COLD", "NEW"]),
});

export const propertySlugParamsSchema = z.object({
  slug: z.string().min(1, "Slug is required"),
});
