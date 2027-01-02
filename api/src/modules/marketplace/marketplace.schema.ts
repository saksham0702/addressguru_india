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

export const createMarketplaceListingSchema = z.object({
  categoryId: z.preprocess(emptyToNull, z.coerce.number().int().positive()),
  subCategoryId: safeNullableInt,
  title: z.string().min(2, "Title must be at least 2 characters"),
  description: z.string().min(5, "Description must be at least 5 characters"),
  condition: z.string().min(1, "Condition is required"),
  priceAmount: safeNullableNum,
  priceCurrency: z.string().optional().nullable(),
  isNegotiable: safeOptionalBool,
  isFixed: safeOptionalBool,
  isFree: safeOptionalBool,
  priceType: z.string().optional().nullable(),
  additionalFields: z.any().optional(),
  images: z.array(z.string()).optional(),
  contactPersonName: z.string().optional().nullable(),
  email: z.string().optional().nullable(),
  countryCode: z.string().optional().nullable(),
  mobileNumber: z.string().optional().nullable(),
  altCountryCode: z.string().optional().nullable(),
  alternateMobileNumber: z.string().optional().nullable(),
  locality: z.string().max(100).optional().nullable(),
  address: z.string().max(80, "Address cannot exceed 80 characters").optional().nullable(),
  pincode: z
    .preprocess(
      (v) => (v === null || v === undefined ? v : String(v).trim()),
      z.union([z.literal(""), z.string().regex(/^\d{6}$/, "PIN code must be a valid 6-digit number")])
    )
    .nullable()
    .optional(),
  cityId: safeNullableInt,
  hasWebsite: safeOptionalBool,
  websiteLink: z.string().optional().nullable(),
  videoLink: z.string().optional().nullable(),
  socialLinks: z.any().optional(),
  planId: safeNullableInt,
  stepCompleted: z.preprocess(emptyToNull, z.coerce.number().int().min(1).max(6).optional()),
  slug: z.string().optional(),
  seo: z.any().optional(),
}).passthrough();

export const updateMarketplaceListingSchema = createMarketplaceListingSchema.partial().extend({
  isPublished: safeOptionalBool,
  isVerified: safeOptionalBool,
  isSold: safeOptionalBool,
});

export const updateMarketplaceStepParamsSchema = z.object({
  slug: z.string().min(1, "Slug is required"),
  step: z.string().regex(/^[1-5]$/, "Step must be between 1 and 5"),
});

export const updateMarketplaceStatusSchema = z.object({
  status: z.enum(["approved", "rejected", "unapproved", "pending", "APPROVED", "REJECTED", "PENDING", "UNAPPROVED"]),
  rejectionReason: z.string().optional(),
  adminNote: z.string().optional(),
});

export const marketplaceSlugParamsSchema = z.object({
  slug: z.string().min(1, "Slug is required"),
});
