export type CategoryType = "BUSINESS" | "MARKETPLACE" | "JOB" | "PROPERTY";

export interface CreateCategoryInput {
  name: string;
  slug?: string;
  description?: string | null;
  type?: CategoryType;
  parentId?: number | null;
  legacyCatId?: number | null;
  image?: string | null;
  icon?: string | null;
  iconSvg?: string | null;
  iconPng?: string | null;
  color?: string | null;
  textColor?: string | null;
  sortOrder?: number;
  isPopular?: boolean;
  tags?: string[];
  imageLayout?: string;
  ctaButtonText?: string;
  enableBookingRooms?: boolean;
  seoTitle?: string | null;
  seoDescription?: string | null;
  seoOgImage?: string | null;
  isActive?: boolean;
}

export interface UpdateCategoryInput extends Partial<CreateCategoryInput> {
  isDeleted?: boolean;
  deletedAt?: Date | null;
}

export interface CategoryFilterQuery {
  type?: string | undefined;
  parentId?: number | null | "null" | undefined;
  onlyParents?: boolean | undefined;
  isPopular?: boolean | undefined;
  includeSubcategories?: boolean | undefined;
  includeSvg?: boolean | undefined;
  tree?: boolean | undefined;
  search?: string | undefined;
}

export interface LegacyCategoryRecord {
  id?: number | string;
  cat_id?: number | string | null;
  name?: string;
  image?: string | null;
  slug?: string;
  type?: string | null;
  des?: string | null;
  pop?: number | boolean | string | null;
  sort?: number | string | null;
  icon?: string | null;
  colors?: string | null;
  created_at?: Date | string | null;
  updated_at?: Date | string | null;
  deleted_at?: Date | string | null;
}
