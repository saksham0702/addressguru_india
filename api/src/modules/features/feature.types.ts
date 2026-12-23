export interface CreateFeatureInput {
  name: string;
  slug?: string;
  type: "FACILITY" | "SERVICE" | "COURSE" | "PAYMENT_MODE";
  iconSvg?: string | null;
  isActive?: boolean;
}

export interface UpdateFeatureInput {
  name?: string;
  slug?: string;
  type?: "FACILITY" | "SERVICE" | "COURSE" | "PAYMENT_MODE";
  iconSvg?: string | null;
  isActive?: boolean;
}

export interface AssignCategoryFeaturesInput {
  categoryId: number;
  subCategoryId?: number | null;
  facilities?: number[];
  services?: number[];
  courses?: number[];
  paymentModes?: number[];
}
