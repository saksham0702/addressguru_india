export interface CreateLocationInput {
  name: string;
  slug?: string;
  type: "STATE" | "CITY" | "LOCALITY";
  parentId?: number | null;
  stateName?: string | null;
  legacyDistrictId?: number | null;
  legacyStateId?: number | null;
  status?: boolean;
  isPopular?: boolean;
  displayOrder?: number;
  isDefault?: boolean;
  iconSvg?: string | null;
  image?: string | null;
  pincodes?: string[];
  lat?: number | null;
  lng?: number | null;
  metaTitle?: string | null;
  metaDescription?: string | null;
  addedById?: number | null;
}

export interface UpdateLocationInput extends Partial<CreateLocationInput> {}

export interface LegacyStateRecord {
  id: number | string;
  name: string;
  slug?: string | null;
  status?: boolean | number | string | null;
  deleted_at?: Date | string | null;
  created_at?: Date | string | null;
  updated_at?: Date | string | null;
  added_by?: number | string | null;
}
