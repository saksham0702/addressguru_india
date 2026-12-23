export interface SubmitReviewInput {
  listingType: string;
  listingSlug: string;
  fullName: string;
  email: string;
  rating: number; // 1 to 5
  reviewText?: string | null;
  reviewerId?: number | null;
  ipAddress?: string;
  userAgent?: string;
}

export interface ReviewFilterQuery {
  page?: number | undefined;
  limit?: number | undefined;
  status?: string | undefined;
  listingModel?: string | undefined;
}
