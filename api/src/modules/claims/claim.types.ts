export interface SubmitClaimInput {
  listingType: string;
  listingSlug: string;
  fullName: string;
  email: string;
  countryCode?: string;
  mobileNumber: string;
  idProofImage?: string | null;
  reasonForClaim?: string | null;
  message?: string | null;
  claimedById?: number | null;
  ipAddress?: string;
  userAgent?: string;
}

export interface AdminClaimsQuery {
  page?: number | undefined;
  limit?: number | undefined;
  status?: string | undefined;
  listingModel?: string | undefined;
  search?: string | undefined;
}

export interface LegacyClaimRecord {
  id?: number;
  post_id?: number | string;
  user_id?: number | string | null;
  name?: string;
  mobile_number?: string | number;
  email?: string;
  message?: string | null;
  created_at?: Date | string | null;
  updated_at?: Date | string | null;
  deleted_at?: Date | string | null;
}
