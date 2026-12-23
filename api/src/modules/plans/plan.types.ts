export interface CreatePlanInput {
  name: string;
  planType?: "BUSINESS" | "MARKETPLACE" | "PROPERTY" | "JOB";
  slug?: string;
  tagline?: string | null;
  displayOrder?: number;
  durationInDays?: number;
  planCode: string;
  currency?: string;
  price: number;
  actualPrice?: number | null;
  discountPercentage?: number;
  billingCycle?: "YEAR" | "MONTH" | "ONE_TIME";
  tableFeatures?: any;
  features?: string[];
  theme?: string;
  ctaLabel?: string;
  isHighlighted?: boolean;
}

export interface UpdatePlanInput {
  name?: string;
  planType?: "BUSINESS" | "MARKETPLACE" | "PROPERTY" | "JOB";
  slug?: string;
  tagline?: string | null;
  displayOrder?: number;
  durationInDays?: number;
  planCode?: string;
  currency?: string;
  price?: number;
  actualPrice?: number | null;
  discountPercentage?: number;
  billingCycle?: "YEAR" | "MONTH" | "ONE_TIME";
  tableFeatures?: any;
  features?: string[];
  theme?: string;
  ctaLabel?: string;
  isHighlighted?: boolean;
  isActive?: boolean;
}
