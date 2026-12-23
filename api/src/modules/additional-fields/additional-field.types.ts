export interface CreateAdditionalFieldInput {
  categoryId: number;
  subCategoryId?: number | null;
  fieldLabel: string;
  fieldType: string;
  isLogo?: boolean;
  isQuickinfo?: boolean;
  isDescription?: boolean;
  isAdditional?: boolean;
  isInsideForm?: boolean;
  checkboxItems?: string[];
  dropdownItems?: string[];
  isFilterOut?: boolean;
  isRequired?: boolean;
  placeholder?: string | null;
  displayOrder?: number;
  createdById?: number | null;
}

export interface UpdateAdditionalFieldInput {
  fieldLabel?: string;
  fieldType?: string;
  isLogo?: boolean;
  isQuickinfo?: boolean;
  isDescription?: boolean;
  isAdditional?: boolean;
  isInsideForm?: boolean;
  checkboxItems?: string[];
  dropdownItems?: string[];
  isFilterOut?: boolean;
  isRequired?: boolean;
  placeholder?: string | null;
  displayOrder?: number;
  isActive?: boolean;
}

export interface AdditionalFieldFilterQuery {
  categoryId: number;
  subCategoryId?: number | null | undefined;
  isActive?: boolean | undefined;
  isInsideForm?: boolean | undefined;
}
