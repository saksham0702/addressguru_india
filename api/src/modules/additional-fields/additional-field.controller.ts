import type { Request, Response } from "express";
import { additionalFieldService } from "./additional-field.service.js";
import { sendSuccess } from "../../common/utils/response.js";
import { BadRequestError } from "../../common/errors/app-error.js";
import type { CreateAdditionalFieldInput, UpdateAdditionalFieldInput } from "./additional-field.types.js";

function normalizeFieldPayload(body: Record<string, any>): Record<string, any> {
  const result: Record<string, any> = {};

  const categoryId = body["categoryId"] ?? body["category_id"];
  if (categoryId !== undefined) result["categoryId"] = Number(categoryId);

  const subCategoryId = body["subCategoryId"] ?? body["subcategory_id"];
  if (subCategoryId !== undefined) {
    result["subCategoryId"] =
      subCategoryId !== null && subCategoryId !== "null" && subCategoryId !== ""
        ? Number(subCategoryId)
        : null;
  }

  const fieldLabel = body["fieldLabel"] ?? body["field_label"];
  if (fieldLabel !== undefined) result["fieldLabel"] = String(fieldLabel).trim();

  const fieldType = body["fieldType"] ?? body["field_type"];
  if (fieldType !== undefined) result["fieldType"] = String(fieldType).trim();

  const isLogo = body["isLogo"] ?? body["is_logo"];
  if (isLogo !== undefined) result["isLogo"] = Boolean(isLogo);

  const isQuickinfo = body["isQuickinfo"] ?? body["is_quickinfo"];
  if (isQuickinfo !== undefined) result["isQuickinfo"] = Boolean(isQuickinfo);

  const isDescription = body["isDescription"] ?? body["is_description"];
  if (isDescription !== undefined) result["isDescription"] = Boolean(isDescription);

  const isAdditional = body["isAdditional"] ?? body["is_additional"];
  if (isAdditional !== undefined) result["isAdditional"] = Boolean(isAdditional);

  const isInsideForm = body["isInsideForm"] ?? body["is_inside_form"];
  if (isInsideForm !== undefined) result["isInsideForm"] = Boolean(isInsideForm);

  const checkboxItems = body["checkboxItems"] ?? body["checkbox_items"];
  if (checkboxItems !== undefined) result["checkboxItems"] = Array.isArray(checkboxItems) ? checkboxItems : [];

  const dropdownItems = body["dropdownItems"] ?? body["dropdown_items"];
  if (dropdownItems !== undefined) result["dropdownItems"] = Array.isArray(dropdownItems) ? dropdownItems : [];

  const isFilterOut = body["isFilterOut"] ?? body["is_filter_out"];
  if (isFilterOut !== undefined) result["isFilterOut"] = Boolean(isFilterOut);

  const isRequired = body["isRequired"] ?? body["is_required"];
  if (isRequired !== undefined) result["isRequired"] = Boolean(isRequired);

  const placeholder = body["placeholder"];
  if (placeholder !== undefined) result["placeholder"] = placeholder;

  const displayOrder = body["displayOrder"] ?? body["display_order"];
  if (displayOrder !== undefined) result["displayOrder"] = Number(displayOrder);

  const isActive = body["isActive"] ?? body["is_active"];
  if (isActive !== undefined) result["isActive"] = Boolean(isActive);

  return result;
}

export async function listFields(req: Request, res: Response): Promise<void> {
  const categoryIdParam = req.query["categoryId"] ?? req.query["category_id"];
  if (!categoryIdParam) {
    throw new BadRequestError("categoryId or category_id is required");
  }

  const categoryId = Number(categoryIdParam);
  const subCategoryParam = req.query["subCategoryId"] ?? req.query["subcategory_id"];
  const subCategoryId =
    subCategoryParam !== undefined && subCategoryParam !== "null" && subCategoryParam !== "undefined"
      ? Number(subCategoryParam)
      : undefined;

  const isActiveParam = req.query["isActive"] ?? req.query["is_active"];
  const isActive = isActiveParam !== undefined ? isActiveParam === "true" : undefined;

  const isInsideFormParam = req.query["isInsideForm"] ?? req.query["is_inside_form"];
  const isInsideForm = isInsideFormParam !== undefined ? isInsideFormParam === "true" : undefined;

  const fields = await additionalFieldService.listFields({
    categoryId,
    subCategoryId,
    isActive,
    isInsideForm,
  });

  sendSuccess(res, fields, "Additional fields retrieved successfully");
}

export async function getField(req: Request, res: Response): Promise<void> {
  const id = Number(req.params["id"]);
  const field = await additionalFieldService.getField(id);
  sendSuccess(res, field, "Additional field retrieved successfully");
}

export async function createField(req: Request, res: Response): Promise<void> {
  const payload = normalizeFieldPayload(req.body);
  if (!payload["categoryId"] || !payload["fieldLabel"] || !payload["fieldType"]) {
    throw new BadRequestError("categoryId, fieldLabel and fieldType are required");
  }

  const field = await additionalFieldService.createField(payload as unknown as CreateAdditionalFieldInput);
  sendSuccess(res, field, "Field created successfully", 201);
}

export async function updateField(req: Request, res: Response): Promise<void> {
  const id = Number(req.params["id"]);
  const payload = normalizeFieldPayload(req.body);
  const field = await additionalFieldService.updateField(id, payload as unknown as UpdateAdditionalFieldInput);
  sendSuccess(res, field, "Field updated successfully");
}

export async function deleteField(req: Request, res: Response): Promise<void> {
  const id = Number(req.params["id"]);
  await additionalFieldService.deleteField(id);
  sendSuccess(res, { deleted: true }, "Field deleted successfully");
}
