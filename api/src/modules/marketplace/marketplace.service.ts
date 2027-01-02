import { marketplaceRepository, MarketplaceRepository } from "./marketplace.repository.js";
import { prisma } from "../../lib/prisma.js";
import { NotFoundError, BadRequestError } from "../../common/errors/app-error.js";
import { ensureSeoPageForListing } from "../surls/surl.service.js";
import { locationRepository } from "../locations/location.repository.js";
import type {
  CreateMarketplaceListingInput,
  UpdateMarketplaceListingInput,
  MarketplaceListingFilterQuery,
} from "./marketplace.types.js";

export class MarketplaceService {
  constructor(private readonly repo: MarketplaceRepository = marketplaceRepository) {}

  async listMarketplace(query: MarketplaceListingFilterQuery) {
    return this.repo.findAll(query);
  }

  async getMarketplaceItem(idOrSlug: string | number, trackView = false) {
    const listing = await this.repo.findBySlugOrId(idOrSlug);
    if (!listing) {
      throw new NotFoundError(`Marketplace listing '${idOrSlug}' not found`);
    }

    if (trackView) this.repo.incrementViews(listing.id).catch(() => {});
    return listing;
  }

  async getApprovedMarketplace(page = 1, limit = 10) {
    return this.repo.findApproved(page, limit);
  }

  async getUserMarketplace(userId: number, page = 1, limit = 20) {
    return this.repo.findByUser(userId, page, limit);
  }

  async createMarketplace(input: CreateMarketplaceListingInput) {
    const category = await prisma.category.findUnique({ where: { id: input.categoryId } });
    if (!category) {
      throw new BadRequestError(`Category with ID '${input.categoryId}' does not exist`);
    }

    const created = await this.repo.create(input);
    if (created.cityId && input.locality) {
      locationRepository.ensureLocality(created.cityId, input.locality, input.pincode).catch(() => {});
    }
    return created;
  }

  async updateMarketplace(identifier: string | number, input: UpdateMarketplaceListingInput) {
    const listing = await this.getMarketplaceItem(identifier);
    const updated = await this.repo.update(listing.id, input);
    if (updated.cityId && input.locality) {
      locationRepository.ensureLocality(updated.cityId, input.locality, input.pincode ?? updated.pincode).catch(() => {});
    }
    return updated;
  }

  async updateMarketplaceStep(identifier: string | number, step: number, input: UpdateMarketplaceListingInput) {
    const listing = await this.getMarketplaceItem(identifier);
    const updated = await this.repo.updateStep(listing.id, step, input);
    if (updated.cityId && input.locality) {
      locationRepository.ensureLocality(updated.cityId, input.locality, input.pincode ?? updated.pincode).catch(() => {});
    }
    return updated;
  }

  async updateMarketplaceStatus(
    idOrSlug: string | number,
    status: "APPROVED" | "REJECTED" | "PENDING",
    adminId?: number,
    rejectionReason?: string,
  ) {
    const listing = await this.getMarketplaceItem(idOrSlug);
    const updated = await this.repo.updateStatus(listing.id, status, adminId, rejectionReason);
    if (status === "APPROVED" && updated.categoryId && updated.cityId) {
      ensureSeoPageForListing("marketplace", updated.categoryId, updated.cityId).catch(() => {});
    }
    return updated;
  }

  async markAsSold(idOrSlug: string | number) {
    const listing = await this.getMarketplaceItem(idOrSlug);
    return this.repo.markAsSold(listing.id);
  }

  async publishMarketplace(identifier: string | number) {
    const listing = await this.getMarketplaceItem(identifier);
    return this.repo.setPublished(listing.id, true);
  }

  async unpublishMarketplace(identifier: string | number) {
    const listing = await this.getMarketplaceItem(identifier);
    return this.repo.setPublished(listing.id, false);
  }

  async deleteMarketplace(idOrSlug: string | number) {
    const listing = await this.getMarketplaceItem(idOrSlug);
    return this.repo.softDelete(listing.id);
  }
}

export const marketplaceService = new MarketplaceService();
