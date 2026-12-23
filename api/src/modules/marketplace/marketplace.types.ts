export interface CreateMarketplaceListingInput {
  categoryId: number;
  subCategoryId?: number | null;
  title: string;
  description: string;
  condition: string;
  priceAmount?: number | null;
  priceCurrency?: string;
  isNegotiable?: boolean;
  isFixed?: boolean;
  isFree?: boolean;
  priceType?: string;
  additionalFields?: any;
  slug?: string;
  createdById?: number | null;
  seo?: any;
  stepCompleted?: number;
}

export interface UpdateMarketplaceListingInput {
  categoryId?: number;
  subCategoryId?: number | null;
  title?: string;
  description?: string;
  condition?: string;
  priceAmount?: number | null;
  priceCurrency?: string;
  isNegotiable?: boolean;
  isFixed?: boolean;
  isFree?: boolean;
  priceType?: string;
  additionalFields?: any;
  images?: string[];
  contactPersonName?: string | null;
  email?: string | null;
  countryCode?: string | null;
  mobileNumber?: string | null;
  altCountryCode?: string | null;
  alternateMobileNumber?: string | null;
  locality?: string | null;
  address?: string | null;
  cityId?: number | null;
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
  adminNote?: string | null;
  rejectionReason?: string | null;
}

export interface MarketplaceListingFilterQuery {
  page?: number | undefined;
  limit?: number | undefined;
  categoryId?: number | undefined;
  subCategoryId?: number | undefined;
  cityId?: number | undefined;
  categorySlug?: string | undefined;
  citySlug?: string | undefined;
  condition?: string | undefined;
  priceMin?: number | undefined;
  priceMax?: number | undefined;
  isFree?: boolean | undefined;
  isSold?: boolean | undefined;
  isPublished?: boolean | undefined;
  isVerified?: boolean | undefined;
  status?: "PENDING" | "APPROVED" | "REJECTED" | string | undefined;
  search?: string | undefined;
  role?: number | undefined;
}
