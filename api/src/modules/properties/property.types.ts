export interface CreatePropertyListingInput {
  categoryId: number;
  subCategoryId?: number | null;
  soldBy?: string;
  caeNumber?: string | null;
  title: string;
  description: string;
  purpose: string; // sale, rent, lease
  priceAmount?: number | null;
  priceCurrency?: string;
  priceNegotiable?: boolean;
  pricePeriod?: string;
  areaSize?: number | null;
  areaUnit?: string;
  paymentModes?: number[];
  additionalFields?: any;
  slug?: string;
  createdById?: number | null;
  seo?: any;
  stepCompleted?: number;
}

export interface UpdatePropertyListingInput {
  categoryId?: number;
  subCategoryId?: number | null;
  soldBy?: string;
  caeNumber?: string | null;
  title?: string;
  description?: string;
  purpose?: string;
  priceAmount?: number | null;
  priceCurrency?: string;
  priceNegotiable?: boolean;
  pricePeriod?: string;
  areaSize?: number | null;
  areaUnit?: string;
  paymentModes?: number[];
  additionalFields?: any;
  images?: string[];
  contactPersonName?: string | null;
  email?: string | null;
  cityId?: number | null;
  countryCode?: string | null;
  mobileNumber?: string | null;
  altCountryCode?: string | null;
  alternateMobileNumber?: string | null;
  address?: string | null;
  locality?: string | null;
  mapLat?: number | null;
  mapLng?: number | null;
  hasWebsite?: boolean | null;
  websiteLink?: string | null;
  videoLink?: string | null;
  socialLinks?: any;
  seo?: any;
  planId?: number | null;
  stepCompleted?: number;
  isVerified?: boolean;
  isPublished?: boolean;
  isSold?: boolean;
  status?: "PENDING" | "APPROVED" | "REJECTED";
  leadStatus?: "HOT" | "WARM" | "COLD" | "NEW";
  paymentStatus?: "PENDING" | "PAID" | "FAILED";
  adminNote?: string | null;
  rejectionReason?: string | null;
}

export interface PropertyListingFilterQuery {
  page?: number | undefined;
  limit?: number | undefined;
  categoryId?: number | undefined;
  subCategoryId?: number | undefined;
  cityId?: number | undefined;
  categorySlug?: string | undefined;
  citySlug?: string | undefined;
  status?: "PENDING" | "APPROVED" | "REJECTED" | string | undefined;
  purpose?: string | undefined;
  priceMin?: number | undefined;
  priceMax?: number | undefined;
  isPublished?: boolean | undefined;
  isVerified?: boolean | undefined;
  isSold?: boolean | undefined;
  provider?: string | undefined;
  paymentModes?: number[] | undefined;
  search?: string | undefined;
  role?: number | undefined;
}
