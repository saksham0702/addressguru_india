import { Router } from "express";
import {
  listPlans,
  getPlanByIdOrSlug,
  createPlan,
  updatePlan,
  deletePlan,
} from "./plan.controller.js";
import { validateRequest } from "../../middleware/validate-request.js";
import {
  getPlanParamsSchema,
  createPlanSchema,
  updatePlanSchema,
} from "./plan.schema.js";
import { asyncHandler } from "../../middleware/async-handler.js";

export const planRouter = Router();

planRouter.get("/", asyncHandler(listPlans));
planRouter.get("/:idOrSlug", validateRequest({ params: getPlanParamsSchema }), asyncHandler(getPlanByIdOrSlug));
planRouter.post("/", validateRequest({ body: createPlanSchema }), asyncHandler(createPlan));
planRouter.put("/:id", validateRequest({ body: updatePlanSchema }), asyncHandler(updatePlan));
planRouter.patch("/:id", validateRequest({ body: updatePlanSchema }), asyncHandler(updatePlan));
planRouter.delete("/:id", asyncHandler(deletePlan));
