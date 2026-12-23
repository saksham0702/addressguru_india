import { statRepository, StatRepository } from "./stat.repository.js";
import { NotFoundError } from "../../common/errors/app-error.js";
import type { RecordStatInput } from "./stat.types.js";

export class StatService {
  constructor(private readonly repo: StatRepository = statRepository) {}

  async recordEvent(type: string, slug: string, data: RecordStatInput) {
    const resolved = await this.repo.resolveListing(type, slug);
    if (!resolved) {
      throw new NotFoundError(`Listing '${slug}' of type '${type}' not found`);
    }

    return this.repo.recordEvent(resolved.listing.id, resolved.modelName, data);
  }

  async getListingStats(type: string, slug: string) {
    const resolved = await this.repo.resolveListing(type, slug);
    if (!resolved) {
      throw new NotFoundError(`Listing '${slug}' of type '${type}' not found`);
    }

    return this.repo.getListingStats(resolved.listing.id, resolved.modelName);
  }

  async getCategoryListingCounts(type: string) {
    return this.repo.getCategoryListingCounts(type);
  }

  async getAdminModuleTracking(params: {
    module: string;
    categoryId?: number | undefined;
    cityId?: number | undefined;
    search?: string | undefined;
    sortBy?: string | undefined;
    activity?: string | undefined;
    minViews?: number | undefined;
    dateFrom?: string | undefined;
    dateTo?: string | undefined;
    page: number;
    limit: number;
  }) {
    return this.repo.getAdminModuleTracking(params);
  }
}

export const statService = new StatService();
