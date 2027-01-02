/**
 * Types and DTOs for Business Directory Listings
 * Fully supports all 51 modern & legacy fields.
 */

export interface CreateBusinessListingInput {
  // Legacy: category_id & subcategory_id
  categoryId: number;
  subCategoryId?: number | null;

  // Legacy: state_id & city_id
  stateId?: number | null;
  cityId?: number | null;
  locality?: string | null;
  pincode?: string | null;

  // Legacy: business_name & slug
  businessName: string;
  slug?: string;

  // Legacy: business_address & ad_description
  businessAddress: string;
  description: string;

  // Legacy: est_year & gst_no / taxNumber & ifsc
  establishedYear?: number | null;
  taxNumber?: string | null;
  gstNo?: string | null;
  ifsc?: string | null;

  // Legacy: map, lat, lng
  mapUrl?: string | null;
  lat?: number | null;
  lng?: number | null;

  // Legacy: web_link, video
  hasWebsite?: boolean | null;
  websiteLink?: string | null;
  videoLink?: string | null;
  socialLinks?: any;

  // Contact details
  contactPersonName?: string | null;
  email?: string | null;
  countryCode?: string | null;
  mobileNumber?: string | null;
  altCountryCode?: string | null;
  alternateMobileNumber?: string | null;

  // Legacy: photo, path, logo, images
  photo?: string | null;
  path?: string | null;
  logo?: string | null;
  images?: string[];

  // Legacy: facility, service, course, payment (Feature IDs)
  facilities?: number[];
  services?: number[];
  courses?: number[];
  paymentModes?: number[];
  workingHours?: any;
  additionalFields?: any;

  // Legacy: Hospitality, PG, Real Estate & Banquet attributes
  rType?: string | null;           // Legacy: r_type
  hStar?: number | null;           // Legacy: h_star
  floor?: string | null;           // Legacy: floor
  area?: number | null;            // Legacy: area
  furnished?: string | null;       // Legacy: furnished
  bathroomCount?: number | null;   // Legacy: bathroom
  roomSharing?: string | null;     // Legacy: room_sharing
  religionView?: string | null;    // Legacy: religion_view
  onlyFor?: string | null;         // Legacy: only_for
  rent?: number | null;            // Legacy: rent
  minSeat?: number | null;         // Legacy: min_seat
  maxSeat?: number | null;         // Legacy: max_seat
  priceVegp?: number | null;       // Legacy: price_vegp
  priceNvegp?: number | null;      // Legacy: price_nvegp
  priceRoom?: number | null;       // Legacy: price_room
  businessRooms?: any;             // Legacy: business_rooms

  // Legacy: paid, package, plans
  planId?: number | null;
  package?: string | null;
  paid?: boolean;

  // Legacy: is_active, post_status, status, user_id, ip
  createdById: number;             // Legacy: user_id
  ip?: string | null;              // Legacy: ip
  isActive?: boolean;              // Legacy: is_active
  postStatus?: string | null;      // Legacy: post_status
  stepCompleted?: number;
  seo?: any;
  seoTitle?: string | null;
  seoDescription?: string | null;
}

export interface UpdateBusinessListingInput extends Partial<CreateBusinessListingInput> {
  paymentStatus?: "PENDING" | "PAID" | "FAILED";
  isPublished?: boolean;
  isVerified?: boolean;
  status?: "PENDING" | "APPROVED" | "REJECTED"; // Legacy: status
  leadStatus?: "HOT" | "WARM" | "COLD" | "NEW";
  adminNote?: string | null;
  rejectionReason?: string | null;
  approvedById?: number | null;                 // Legacy: approvedBy
  rejectedById?: number | null;                 // Legacy: rejectedBy
}

export interface BusinessListingFilterQuery {
  page?: number | undefined;
  limit?: number | undefined;
  categoryId?: number | undefined;
  subCategoryId?: number | undefined;
  subCategorySlug?: string | undefined;
  stateId?: number | undefined;
  cityId?: number | undefined;
  categorySlug?: string | undefined;
  citySlug?: string | undefined;
  status?: "PENDING" | "APPROVED" | "REJECTED" | undefined;
  isPublished?: boolean | undefined;
  isActive?: boolean | undefined;
  onlyFor?: string[] | undefined;
  minSeats?: number | undefined;
  foodType?: "veg" | "non-veg" | "both" | undefined;
  maxRoomPrice?: number | undefined;
  minRooms?: number | undefined;
  roomSharing?: string | undefined;
  isVerified?: boolean | undefined;
  paid?: boolean | undefined;
  search?: string | undefined;
  sort?: "newest" | "oldest" | "popular" | "rating" | "rent_asc" | "rent_desc" | string | undefined;
  facilities?: Array<number | string> | undefined;
  services?: Array<number | string> | undefined;
  courses?: Array<number | string> | undefined;
  paymentModes?: Array<number | string> | undefined;
  rType?: string | undefined;
  hStar?: number | undefined;
  rentMin?: number | undefined;
  rentMax?: number | undefined;
  leadStatus?: "HOT" | "WARM" | "COLD" | "NEW" | undefined;
  viewType?: "completed" | "incomplete" | "all" | undefined;
  provider?: string | undefined;
  role?: number | undefined;
}

export interface AdminCompletedListingsQuery {
  page?: number | undefined;
  limit?: number | undefined;
  search?: string | undefined;
  status?: "PENDING" | "APPROVED" | "REJECTED" | undefined;
  provider?: string | undefined;
  cityId?: number | undefined;
  stateId?: number | undefined;
  categoryId?: number | undefined;
  sortBy?: string | undefined;
  order?: "asc" | "desc" | undefined;
  viewType?: "completed" | "incomplete" | "deleted" | "all" | undefined;
  dateFilter?: "all" | "today" | undefined;
  leadStatus?: "HOT" | "WARM" | "COLD" | "NEW" | undefined;
  role?: number | string | undefined;
  planFilter?: "all" | "paid" | "admin_assigned" | "expired" | "free" | undefined;
  includeAnalytics?: boolean | undefined;
}
