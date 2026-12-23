export interface SendEnquiryInput {
  listingType: string; // business, job, property, marketplace
  listingSlug: string;
  fullName: string;
  email: string;
  countryCode?: string;
  mobileNumber: string;
  message?: string | null;
  skills?: string | null;
  exp?: string | null;
  userId?: number | null;
  postId?: number | null;
  productId?: number | null;
  jobId?: number | null;
  ipAddress?: string;
  userAgent?: string;
}

export interface MyLeadsQuery {
  page?: number | undefined;
  limit?: number | undefined;
  category?: string | undefined;
  listingId?: number | undefined;
}

export interface AdminEnquiryQuery {
  page?: number | undefined;
  limit?: number | undefined;
  status?: string | undefined;
  search?: string | undefined;
  type?: string | undefined;
  listingModel?: string | undefined;
}

export interface LegacyEnquiryRecord {
  id?: number | string;
  user_id?: number | string | null;
  post_id?: number | string | null;
  product_id?: number | string | null;
  job_id?: number | string | null;
  name?: string;
  email?: string;
  ph_number?: string | number | null;
  message?: string | null;
  skills?: string | null;
  exp?: string | number | null;
  created_at?: Date | string | null;
  updated_at?: Date | string | null;
  deleted_at?: Date | string | null;
}
