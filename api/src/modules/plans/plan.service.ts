import { planRepository, PlanRepository } from "./plan.repository.js";
import { NotFoundError } from "../../common/errors/app-error.js";
import type { CreatePlanInput, UpdatePlanInput } from "./plan.types.js";

export class PlanService {
  constructor(private readonly repo: PlanRepository = planRepository) {}

  async listPlans(planType?: "BUSINESS" | "MARKETPLACE" | "PROPERTY" | "JOB") {
    return this.repo.findAll(planType);
  }

  async getPlan(idOrSlug: string | number) {
    const isNum = !Number.isNaN(Number(idOrSlug));
    const plan = isNum
      ? await this.repo.findById(Number(idOrSlug))
      : await this.repo.findBySlug(String(idOrSlug));

    if (!plan) {
      throw new NotFoundError(`Plan '${idOrSlug}' not found`);
    }

    return plan;
  }

  async createPlan(input: CreatePlanInput) {
    return this.repo.create(input);
  }

  async updatePlan(id: number, input: UpdatePlanInput) {
    await this.getPlan(id);
    return this.repo.update(id, input);
  }

  async deletePlan(id: number) {
    await this.getPlan(id);
    return this.repo.softDelete(id);
  }
}

export const planService = new PlanService();
