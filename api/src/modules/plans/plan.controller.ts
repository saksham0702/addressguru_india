import type { Request, Response } from "express";
import { planService } from "./plan.service.js";
import { sendSuccess } from "../../common/utils/response.js";

export async function listPlans(req: Request, res: Response): Promise<void> {
  const planType = req.query["planType"] as any;
  const plans = await planService.listPlans(planType);
  sendSuccess(res, plans, "Plans retrieved successfully");
}

export async function getPlanByIdOrSlug(req: Request, res: Response): Promise<void> {
  const idOrSlug = req.params["idOrSlug"] as string;
  const plan = await planService.getPlan(idOrSlug);
  sendSuccess(res, plan, "Plan retrieved successfully");
}

export async function createPlan(req: Request, res: Response): Promise<void> {
  const plan = await planService.createPlan(req.body);
  sendSuccess(res, plan, "Plan created successfully", 201);
}

export async function updatePlan(req: Request, res: Response): Promise<void> {
  const id = Number(req.params["id"]);
  const plan = await planService.updatePlan(id, req.body);
  sendSuccess(res, plan, "Plan updated successfully");
}

export async function deletePlan(req: Request, res: Response): Promise<void> {
  const id = Number(req.params["id"]);
  await planService.deletePlan(id);
  sendSuccess(res, { deleted: true }, "Plan deleted successfully");
}
