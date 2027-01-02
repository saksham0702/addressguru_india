import { z } from "zod";

const emptyToNull = (v: unknown) =>
  v === "" || v === "null" || v === "undefined" ? null : v;

const safeNullableInt = z.preprocess(
  emptyToNull,
  z.coerce.number().int().positive().nullable().optional()
);

const safeNullableNum = z.preprocess(
  emptyToNull,
  z.coerce.number().finite().nullable().optional()
);

const safeOptionalBool = z.preprocess(
  (v) => (v === "true" ? true : v === "false" ? false : v === "" || v === "null" ? undefined : v),
  z.boolean().optional().nullable()
);

export const createPropertyListingSchema = z.object({
  categoryId: z.preprocess(emptyToNull, z.coerce.number().int().positive()),
  subCategoryId: safeNullableInt,
  soldBy: z.string().optional().nullable(),
  caeNumber: z.string().optional().nullable(),
  title: z.string().min(2, "Title must be at least 2 characters"),
  description: z.string().min(5, "Description must be at least 5 characters"),
  purpose: z.string().optional().nullable(),
  priceAmount: safeNullableNum,
  priceCurrency: z.string().optional().nullable(),
  priceNegotiable: safeOptionalBool,
  pricePeriod: z.string().optional().nullable(),
  priceType: z.string().optional().nullable(),
  areaSize: safeNullableNum,
  areaUnit: z.string().optional().nullable(),
  floorNumber: z.string().optional().nullable(),
  paymentModes: z.array(z.coerce.number().int()).optional(),
  additionalFields: z.any().optional(),
  images: z.array(z.string()).optional(),
  contactPersonName: z.string().optional().nullable(),
  email: z.string().optional().nullable(),
  cityId: safeNullableInt,
  countryCode: z.string().optional().nullable(),
  mobileNumber: z.string().optional().nullable(),
  altCountryCode: z.string().optional().nullable(),
  alternateMobileNumber: z.string().optional().nullable(),
  address: z.string().max(80, "Address cannot exceed 80 characters").optional().nullable(),
  locality: z.string().max(100).optional().nullable(),
  pincode: z
    .preprocess(
      (v) => (v === null || v === undefined ? v : String(v).trim()),
      z.union([z.literal(""), z.string().regex(/^\d{6}$/, "PIN code must be a valid 6-digit number")])
    )
    .nullable()
    .optional(),
  hasWebsite: safeOptionalBool,
  websiteLink: z.string().optional().nullable(),
  videoLink: z.string().optional().nullable(),
  socialLinks: z.any().optional(),
  planId: safeNullableInt,
  stepCompleted: z.preprocess(emptyToNull, z.coerce.number().int().min(1).max(6).optional()),
  slug: z.string().optional(),
  seo: z.any().optional(),
}).passthrough();

export const updatePropertyListingSchema = createPropertyListingSchema.partial().extend({
  isPublished: safeOptionalBool,
  isVerified: safeOptionalBool,
  isSold: safeOptionalBool,
});

export const updatePropertyStepParamsSchema = z.object({
  slug: z.string().min(1, "Slug is required"),
  step: z.string().regex(/^[1-5]$/, "Step must be between 1 and 5"),
});

export const updatePropertyStatusSchema = z.object({
  status: z.enum(["approved", "rejected", "unapproved", "pending", "APPROVED", "REJECTED", "PENDING", "UNAPPROVED"]),
  rejectionReason: z.string().optional(),
  adminNote: z.string().optional(),
});

export const updatePropertyLeadStatusSchema = z.object({
  leadStatus: z.enum(["hot", "warm", "cold", "new", "HOT", "WARM", "COLD", "NEW"]),
});

export const propertySlugParamsSchema = z.object({
  slug: z.string().min(1, "Slug is required"),
});
