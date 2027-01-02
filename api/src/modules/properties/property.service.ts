import { propertyRepository, PropertyRepository } from "./property.repository.js";
import { prisma } from "../../lib/prisma.js";
import { NotFoundError, BadRequestError } from "../../common/errors/app-error.js";
import { ensureSeoPageForListing } from "../surls/surl.service.js";
import { locationRepository } from "../locations/location.repository.js";
import type {
  CreatePropertyListingInput,
  UpdatePropertyListingInput,
  PropertyListingFilterQuery,
} from "./property.types.js";

export class PropertyService {
  constructor(private readonly repo: PropertyRepository = propertyRepository) {}

  async listProperties(query: PropertyListingFilterQuery) {
    return this.repo.findAll(query);
  }

  async getProperty(idOrSlug: string | number, trackView = false) {
    const listing = await this.repo.findBySlugOrId(idOrSlug);
    if (!listing) {
      throw new NotFoundError(`Property listing '${idOrSlug}' not found`);
    }

    if (trackView) this.repo.incrementViews(listing.id).catch(() => {});
    return listing;
  }

  async getApprovedProperties(page = 1, limit = 10) {
    return this.repo.findApproved(page, limit);
  }

  async getAdminCompletedProperties(page = 1, limit = 10, status?: string) {
    return this.repo.findCompleted(page, limit, status);
  }

  async getUserProperties(userId: number, page = 1, limit = 20) {
    return this.repo.findByUser(userId, page, limit);
  }

  async createProperty(input: CreatePropertyListingInput) {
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

  async updateProperty(identifier: string | number, input: UpdatePropertyListingInput) {
    const listing = await this.getProperty(identifier);
    const updated = await this.repo.update(listing.id, input);
    if (updated.cityId && input.locality) {
      locationRepository.ensureLocality(updated.cityId, input.locality, input.pincode ?? updated.pincode).catch(() => {});
    }
    return updated;
  }

  async updatePropertyStep(identifier: string | number, step: number, input: UpdatePropertyListingInput) {
    const listing = await this.getProperty(identifier);
    const updated = await this.repo.updateStep(listing.id, step, input);
    if (updated.cityId && input.locality) {
      locationRepository.ensureLocality(updated.cityId, input.locality, input.pincode ?? updated.pincode).catch(() => {});
    }
    return updated;
  }

  async upsertAdditionalFields(identifier: string | number, additionalFields: any) {
    const listing = await this.getProperty(identifier);
    return this.repo.update(listing.id, { additionalFields });
  }

  async updatePropertyStatus(
    idOrSlug: string | number,
    status: "APPROVED" | "REJECTED" | "PENDING",
    adminId?: number,
    rejectionReason?: string,
    adminNote?: string,
  ) {
    const listing = await this.getProperty(idOrSlug);
    const updated = await this.repo.updateStatus(listing.id, status, adminId, rejectionReason, adminNote);
    if (status === "APPROVED" && updated.categoryId && updated.cityId) {
      ensureSeoPageForListing("property", updated.categoryId, updated.cityId).catch(() => {});
    }
    return updated;
  }

  async updateLeadStatus(idOrSlug: string | number, leadStatus: "HOT" | "WARM" | "COLD" | "NEW") {
    const listing = await this.getProperty(idOrSlug);
    return this.repo.updateLeadStatus(listing.id, leadStatus);
  }

  async markAsSold(idOrSlug: string | number) {
    const listing = await this.getProperty(idOrSlug);
    return this.repo.markAsSold(listing.id);
  }

  async publishProperty(identifier: string | number) {
    const listing = await this.getProperty(identifier);
    return this.repo.setPublished(listing.id, true);
  }

  async unpublishProperty(identifier: string | number) {
    const listing = await this.getProperty(identifier);
    return this.repo.setPublished(listing.id, false);
  }

  async deleteProperty(idOrSlug: string | number) {
    const listing = await this.getProperty(idOrSlug);
    return this.repo.softDelete(listing.id);
  }
}

export const propertyService = new PropertyService();
