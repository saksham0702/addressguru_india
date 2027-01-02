import { z } from "zod";

export const getBusinessParamsSchema = z.object({
  idOrSlug: z.string().min(1, "Business ID or slug is required"),
});

export const updateListingStepParamsSchema = z.object({
  identifier: z.string().min(1, "Listing ID or slug is required"),
  step: z.coerce.number().int().min(1).max(6),
});

export const categoryCityParamsSchema = z.object({
  categorySlug: z.string().min(1, "Category slug is required"),
  citySlug: z.string().min(1, "City slug is required"),
});

export const categorySlugParamsSchema = z.object({
  categorySlug: z.string().min(1, "Category slug is required"),
});

export const categoryIdParamsSchema = z.object({
  categoryId: z.coerce.number().int().positive("Category ID must be positive"),
});

const emptyToNull = (v: unknown) =>
  v === "" || v === "null" || v === "undefined" ? null : v;

const safeNullableInt = z.preprocess(
  emptyToNull,
  z.coerce.number().int().positive().nullable().optional()
);

const safeOptionalYear = z.preprocess(
  emptyToNull,
  z.coerce.number().int().min(1800).max(2100).nullable().optional()
);

const safeNullableUrl = z.preprocess(
  (v) => {
    if (v === "" || v === "null" || v === "undefined" || v === null || v === undefined) return null;
    const s = String(v).trim();
    if (!s) return null;
    if (/^www\./i.test(s)) return `https://${s}`;
    return s;
  },
  z.string().max(500).nullable().optional()
);

const safeFeatureIdArray = z
  .array(
    z.preprocess((v) => {
      if (v && typeof v === "object" && "id" in v) return (v as any).id;
      return v;
    }, z.coerce.number().int())
  )
  .optional();

export const createBusinessListingSchema = z.object({
  // Identity & Taxonomy
  categoryId: safeNullableInt.refine((v) => v === undefined || v === null || v > 0, "Category ID must be positive"),
  category_id: safeNullableInt,
  subCategoryId: safeNullableInt,
  sub_category_id: safeNullableInt,
  stateId: safeNullableInt,
  state_id: safeNullableInt,
  cityId: safeNullableInt,
  city_id: safeNullableInt,
  locality: z.string().max(150).nullable().optional(),
  pincode: z
    .preprocess(
      (v) => (v === null || v === undefined ? v : String(v).trim()),
      z.union([z.literal(""), z.string().regex(/^\d{6}$/, "PIN code must be a valid 6-digit number")])
    )
    .nullable()
    .optional(),

  // Core details
  businessName: z.string().min(2).max(150).optional(),
  business_name: z.string().min(2).max(150).optional(),
  slug: z.string().min(2).max(180).optional(),
  businessAddress: z.string().max(80, "Address cannot exceed 80 characters").nullable().optional(),
  business_address: z.string().max(80, "Address cannot exceed 80 characters").nullable().optional(),
  description: z.string().min(500).optional(),
  ad_description: z.string().min(500).optional(),

  // Financial & Tax Details
  establishedYear: safeOptionalYear,
  establishment_year: safeOptionalYear,
  est_year: safeOptionalYear,
  taxNumber: z.string().max(50).nullable().optional(),
  gstNumber: z.string().max(50).nullable().optional(),
  gstNo: z.string().max(50).nullable().optional(),
  gst_no: z.string().max(50).nullable().optional(),
  ifsc: z.string().max(30).nullable().optional(),

  // Geospatial & Coordinates
  mapUrl: z.string().nullable().optional(),
  map: z.string().nullable().optional(),
  lat: z.preprocess(emptyToNull, z.coerce.number().finite().nullable().optional()),
  lng: z.preprocess(emptyToNull, z.coerce.number().finite().nullable().optional()),

  // Web & Media
  hasWebsite: z.preprocess((v) => (v === "true" ? true : v === "false" ? false : v), z.boolean().nullable().optional()),
  has_website: z.preprocess((v) => (v === "true" ? true : v === "false" ? false : v), z.boolean().nullable().optional()),
  websiteLink: safeNullableUrl,
  web_link: safeNullableUrl,
  website_link: safeNullableUrl,
  videoLink: z.string().nullable().optional(),
  video: z.string().nullable().optional(),
  video_link: z.string().nullable().optional(),
  socialLinks: z.any().optional(),
  photo: z.string().nullable().optional(),
  path: z.string().nullable().optional(),
  logo: z.string().nullable().optional(),
  images: z.array(z.string()).optional(),

  // Contact
  contactPersonName: z.string().max(100).nullable().optional(),
  email: z.string().nullable().optional(),
  countryCode: z.string().max(10).optional(),
  mobileNumber: z.string().max(25).nullable().optional(),
  altCountryCode: z.string().max(10).nullable().optional(),
  alternateMobileNumber: z.string().max(25).nullable().optional(),

  // Features (Facility, Service, Course, Payment)
  facilities: safeFeatureIdArray,
  facility: safeFeatureIdArray,
  services: safeFeatureIdArray,
  service: safeFeatureIdArray,
  courses: safeFeatureIdArray,
  course: safeFeatureIdArray,
  paymentModes: safeFeatureIdArray,
  payments: safeFeatureIdArray,
  payment: safeFeatureIdArray,
  workingHours: z.any().optional(),
  additionalFields: z.any().optional(),

  // Hospitality, PG / Hostels, Real Estate & Banquets
  rType: z.string().nullable().optional(),
  r_type: z.string().nullable().optional(),
  hStar: z.coerce.number().int().min(1).max(7).nullable().optional(),
  h_star: z.coerce.number().int().min(1).max(7).nullable().optional(),
  floor: z.string().nullable().optional(),
  area: z.coerce.number().nullable().optional(),
  furnished: z.string().nullable().optional(),
  bathroomCount: z.coerce.number().int().nullable().optional(),
  bathroom: z.coerce.number().int().nullable().optional(),
  roomSharing: z.string().nullable().optional(),
  room_sharing: z.string().nullable().optional(),
  religionView: z.string().nullable().optional(),
  religion_view: z.string().nullable().optional(),
  onlyFor: z.string().nullable().optional(),
  only_for: z.string().nullable().optional(),
  rent: z.coerce.number().nullable().optional(),
  minSeat: z.coerce.number().int().nullable().optional(),
  min_seat: z.coerce.number().int().nullable().optional(),
  maxSeat: z.coerce.number().int().nullable().optional(),
  max_seat: z.coerce.number().int().nullable().optional(),
  priceVegp: z.coerce.number().nullable().optional(),
  price_vegp: z.coerce.number().nullable().optional(),
  priceNvegp: z.coerce.number().nullable().optional(),
  price_nvegp: z.coerce.number().nullable().optional(),
  priceRoom: z.coerce.number().nullable().optional(),
  price_room: z.coerce.number().nullable().optional(),
  businessRooms: z.any().optional(),
  business_rooms: z.any().optional(),

  // Subscription, Paid & Plan
  planId: safeNullableInt,
  package: z.string().nullable().optional(),
  paid: z.boolean().optional(),

  // Lifecycle, Status & Workflow
  stepCompleted: z.preprocess(emptyToNull, z.coerce.number().int().min(1).max(6).optional()),
  isActive: z.boolean().optional(),
  is_active: z.boolean().optional(),
  postStatus: z.string().optional(),
  post_status: z.string().optional(),
  status: z.enum(["PENDING", "APPROVED", "REJECTED", "pending", "approved", "rejected"]).optional(),
  leadStatus: z.enum(["HOT", "WARM", "COLD", "NEW", "hot", "warm", "cold", "new"]).optional(),
  seo: z
    .object({
      title: z.string().nullable().optional(),
      description: z.string().nullable().optional(),
      keywords: z.any().optional(),
    })
    .passthrough()
    .nullable()
    .optional(),
  seoTitle: z.string().optional().nullable(),
  seoDescription: z.string().optional().nullable(),
});

export const updateBusinessListingSchema = createBusinessListingSchema.partial().extend({
  description: z.string().optional().nullable(),
  ad_description: z.string().optional().nullable(),
  businessAddress: z.string().max(80, "Address cannot exceed 80 characters").optional().nullable(),
  business_address: z.string().max(80, "Address cannot exceed 80 characters").optional().nullable(),
  isPublished: z.boolean().optional(),
  isVerified: z.boolean().optional(),
  adminNote: z.string().max(500).optional(),
  rejectionReason: z.string().max(500).optional(),
  paymentStatus: z.enum(["PENDING", "PAID", "FAILED"]).optional(),
});

export const updateBusinessStatusSchema = z.object({
  status: z.enum(["APPROVED", "REJECTED", "PENDING", "approved", "rejected", "pending"]),
  rejectionReason: z.string().max(500).optional(),
  adminNote: z.string().max(500).optional(),
});

export const updateLeadStatusSchema = z.object({
  leadStatus: z.enum(["HOT", "WARM", "COLD", "NEW", "hot", "warm", "cold", "new"]),
});

export const sendBusinessDigestMailSchema = z.object({
  email: z.string().email("Valid email is required"),
  name: z.string().min(1, "Name is required"),
  categorySlug: z.string().optional(),
  category_slug: z.string().optional(),
});
