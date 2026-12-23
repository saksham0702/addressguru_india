import { z } from "zod";

export const getAdditionalFieldParamsSchema = z.object({
  id: z.string().min(1, "Field ID is required"),
});

export const listAdditionalFieldsQuerySchema = z.object({
  categoryId: z.coerce.number().int().positive().optional(),
  category_id: z.coerce.number().int().positive().optional(),
  subCategoryId: z.coerce.number().int().positive().optional(),
  subcategory_id: z.coerce.number().int().positive().optional(),
  isActive: z.string().optional(),
  is_active: z.string().optional(),
  isInsideForm: z.string().optional(),
  is_inside_form: z.string().optional(),
});

export const createAdditionalFieldSchema = z.object({
  categoryId: z.number().int().positive().optional(),
  category_id: z.number().int().positive().optional(),
  subCategoryId: z.number().int().positive().nullable().optional(),
  subcategory_id: z.number().int().positive().nullable().optional(),
  fieldLabel: z.string().min(1).max(100).optional(),
  field_label: z.string().min(1).max(100).optional(),
  fieldType: z.string().min(1).max(50).optional(),
  field_type: z.string().min(1).max(50).optional(),
  isLogo: z.boolean().optional(),
  is_logo: z.boolean().optional(),
  isQuickinfo: z.boolean().optional(),
  is_quickinfo: z.boolean().optional(),
  isDescription: z.boolean().optional(),
  is_description: z.boolean().optional(),
  isAdditional: z.boolean().optional(),
  is_additional: z.boolean().optional(),
  isInsideForm: z.boolean().optional(),
  is_inside_form: z.boolean().optional(),
  checkboxItems: z.array(z.string()).optional(),
  checkbox_items: z.array(z.string()).optional(),
  dropdownItems: z.array(z.string()).optional(),
  dropdown_items: z.array(z.string()).optional(),
  isFilterOut: z.boolean().optional(),
  is_filter_out: z.boolean().optional(),
  isRequired: z.boolean().optional(),
  is_required: z.boolean().optional(),
  placeholder: z.string().max(255).nullable().optional(),
  displayOrder: z.number().int().optional(),
  display_order: z.number().int().optional(),
  isActive: z.boolean().optional(),
  is_active: z.boolean().optional(),
});

export const updateAdditionalFieldSchema = createAdditionalFieldSchema;
