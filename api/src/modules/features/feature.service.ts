import { featureRepository, FeatureRepository } from "./feature.repository.js";
import { NotFoundError } from "../../common/errors/app-error.js";
import type { CreateFeatureInput, UpdateFeatureInput, AssignCategoryFeaturesInput } from "./feature.types.js";

export class FeatureService {
  constructor(private readonly repo: FeatureRepository = featureRepository) {}

  async listFeatures(type?: "FACILITY" | "SERVICE" | "COURSE" | "PAYMENT_MODE", isActive?: boolean) {
    return this.repo.findAll(type, isActive);
  }

  async listFeaturesPaginated(params: {
    type?: "FACILITY" | "SERVICE" | "COURSE" | "PAYMENT_MODE" | undefined;
    isActive?: boolean | undefined;
    search?: string | undefined;
    page: number;
    limit: number;
  }) {
    return this.repo.findPaginated(params);
  }

  async getFeature(idOrSlug: string | number) {
    const isNum = !Number.isNaN(Number(idOrSlug));
    const feature = isNum
      ? await this.repo.findById(Number(idOrSlug))
      : await this.repo.findBySlug(String(idOrSlug));

    if (!feature) {
      throw new NotFoundError(`Feature '${idOrSlug}' not found`);
    }

    return feature;
  }

  async createFeature(input: CreateFeatureInput) {
    return this.repo.create(input);
  }

  async updateFeature(id: number, input: UpdateFeatureInput) {
    await this.getFeature(id);
    return this.repo.update(id, input);
  }

  async deleteFeature(id: number) {
    await this.getFeature(id);
    return this.repo.softDelete(id);
  }

  async getCategoryFeatures(categoryId: number, subCategoryId?: number | null) {
    return this.repo.getCategoryFeatures(categoryId, subCategoryId);
  }

  async assignCategoryFeatures(input: AssignCategoryFeaturesInput) {
    return this.repo.upsertCategoryFeatures(input);
  }
}

export const featureService = new FeatureService();
