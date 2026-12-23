import { Router } from "express";
import {
  listFields,
  getField,
  createField,
  updateField,
  deleteField,
} from "./additional-field.controller.js";
import { validateRequest } from "../../middleware/validate-request.js";
import {
  getAdditionalFieldParamsSchema,
  createAdditionalFieldSchema,
  updateAdditionalFieldSchema,
} from "./additional-field.schema.js";
import { asyncHandler } from "../../middleware/async-handler.js";

export const additionalFieldRouter = Router();

additionalFieldRouter.get("/", asyncHandler(listFields));
additionalFieldRouter.get("/:id", validateRequest({ params: getAdditionalFieldParamsSchema }), asyncHandler(getField));
additionalFieldRouter.post("/", validateRequest({ body: createAdditionalFieldSchema }), asyncHandler(createField));
additionalFieldRouter.put("/:id", validateRequest({ params: getAdditionalFieldParamsSchema, body: updateAdditionalFieldSchema }), asyncHandler(updateField));
additionalFieldRouter.patch("/:id", validateRequest({ params: getAdditionalFieldParamsSchema, body: updateAdditionalFieldSchema }), asyncHandler(updateField));
additionalFieldRouter.delete("/:id", validateRequest({ params: getAdditionalFieldParamsSchema }), asyncHandler(deleteField));
