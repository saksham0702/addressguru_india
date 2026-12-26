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

export const createBusinessListingSchema = z.object({
  // Identity & Taxonomy
  categoryId: z.coerce.number().int().positive().optional(),
  category_id: z.coerce.number().int().positive().optional(),
  subCategoryId: z.coerce.number().int().positive().nullable().optional(),
  sub_category_id: z.coerce.number().int().positive().nullable().optional(),
  stateId: z.coerce.number().int().positive().nullable().optional(),
  state_id: z.coerce.number().int().positive().nullable().optional(),
  cityId: z.coerce.number().int().positive().nullable().optional(),
  city_id: z.coerce.number().int().positive().nullable().optional(),
  locality: z.string().max(150).nullable().optional(),

  // Core details
  businessName: z.string().min(2).max(150).optional(),
  business_name: z.string().min(2).max(150).optional(),
  slug: z.string().min(2).max(180).optional(),
  businessAddress: z.string().min(3).optional(),
  business_address: z.string().min(3).optional(),
  description: z.string().min(500).optional(),
  ad_description: z.string().min(500).optional(),

  // Financial & Tax Details
  establishedYear: z.coerce.number().int().min(1800).max(2100).nullable().optional(),
  est_year: z.coerce.number().int().min(1800).max(2100).nullable().optional(),
  taxNumber: z.string().max(50).nullable().optional(),
  gstNumber: z.string().max(50).nullable().optional(),
  gstNo: z.string().max(50).nullable().optional(),
  gst_no: z.string().max(50).nullable().optional(),
  ifsc: z.string().max(30).nullable().optional(),

  // Geospatial & Coordinates
  mapUrl: z.string().nullable().optional(),
  map: z.string().nullable().optional(),
  lat: z.coerce.number().nullable().optional(),
  lng: z.coerce.number().nullable().optional(),

  // Web & Media
  hasWebsite: z.boolean().nullable().optional(),
  has_website: z.boolean().nullable().optional(),
  websiteLink: z.string().url("Enter a valid website URL (e.g. https://example.com)").nullable().optional().or(z.literal("")),
  web_link: z.string().url("Enter a valid website URL (e.g. https://example.com)").nullable().optional().or(z.literal("")),
  website_link: z.string().url("Enter a valid website URL (e.g. https://example.com)").nullable().optional().or(z.literal("")),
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
  mobileNumber: z.string().max(20).nullable().optional(),
  altCountryCode: z.string().max(10).nullable().optional(),
  alternateMobileNumber: z.string().max(20).nullable().optional(),

  // Features (Facility, Service, Course, Payment)
  facilities: z.array(z.coerce.number().int()).optional(),
  facility: z.array(z.coerce.number().int()).optional(),
  services: z.array(z.coerce.number().int()).optional(),
  service: z.array(z.coerce.number().int()).optional(),
  courses: z.array(z.coerce.number().int()).optional(),
  course: z.array(z.coerce.number().int()).optional(),
  paymentModes: z.array(z.coerce.number().int()).optional(),
  payment: z.array(z.coerce.number().int()).optional(),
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
  planId: z.coerce.number().int().positive().nullable().optional(),
  package: z.string().nullable().optional(),
  paid: z.boolean().optional(),

  // Lifecycle, Status & Workflow
  stepCompleted: z.coerce.number().int().min(1).max(6).optional(),
  isActive: z.boolean().optional(),
  is_active: z.boolean().optional(),
  postStatus: z.string().optional(),
  post_status: z.string().optional(),
  status: z.enum(["PENDING", "APPROVED", "REJECTED", "pending", "approved", "rejected"]).optional(),
  leadStatus: z.enum(["HOT", "WARM", "COLD", "NEW", "hot", "warm", "cold", "new"]).optional(),
  seoTitle: z.string().optional().nullable(),
  seoDescription: z.string().optional().nullable(),
});

export const updateBusinessListingSchema = createBusinessListingSchema.partial().extend({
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
