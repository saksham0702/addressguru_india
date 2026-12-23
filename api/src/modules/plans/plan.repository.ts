import { prisma } from "../../lib/prisma.js";
import type { CreatePlanInput, UpdatePlanInput } from "./plan.types.js";

export class PlanRepository {
  async findAll(planType?: "BUSINESS" | "MARKETPLACE" | "PROPERTY" | "JOB") {
    const where: any = { isActive: true, isDeleted: false };
    if (planType) where.planType = planType;

    return prisma.plan.findMany({
      where,
      orderBy: { displayOrder: "asc" },
    });
  }

  async findById(id: number) {
    return prisma.plan.findFirst({
      where: { id, isDeleted: false },
    });
  }

  async findBySlug(slug: string) {
    return prisma.plan.findFirst({
      where: { slug, isDeleted: false },
    });
  }

  async create(data: CreatePlanInput) {
    const slug = data.slug || data.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

    let discountPercentage = data.discountPercentage || 0;
    if (data.actualPrice && data.actualPrice > data.price) {
      discountPercentage = Math.round(((data.actualPrice - data.price) / data.actualPrice) * 100);
    }

    return prisma.plan.create({
      data: {
        ...data,
        slug,
        discountPercentage,
      },
    });
  }

  async update(id: number, data: UpdatePlanInput) {
    return prisma.plan.update({
      where: { id },
      data,
    });
  }

  async softDelete(id: number) {
    return prisma.plan.update({
      where: { id },
      data: { isDeleted: true, isActive: false },
    });
  }
}

export const planRepository = new PlanRepository();
