import { businessRepository, BusinessRepository } from "./business.repository.js";
import { prisma } from "../../lib/prisma.js";
import { BUSINESS_HAS_MEDIA_WHERE } from "../../common/utils/plan-access.js";
import { NotFoundError, BadRequestError } from "../../common/errors/app-error.js";
import { ensureSeoPageForListing } from "../surls/surl.service.js";
import { locationRepository } from "../locations/location.repository.js";
import type {
  CreateBusinessListingInput,
  UpdateBusinessListingInput,
  BusinessListingFilterQuery,
  AdminCompletedListingsQuery,
} from "./business.types.js";

export class BusinessService {
  constructor(private readonly repo: BusinessRepository = businessRepository) {}

  async listListings(query: BusinessListingFilterQuery) {
    return this.repo.findAll(query);
  }

  async getListing(idOrSlug: string | number, trackView = false) {
    const listing = await this.repo.findByIdOrSlug(idOrSlug);
    if (!listing) {
      throw new NotFoundError(`Listing '${idOrSlug}' not found`);
    }

    if (trackView) {
      this.repo.incrementViews(listing.id).catch(() => {});
    }

    return listing;
  }

  async getListingsByUser(userId: number, page?: number, limit?: number) {
    return this.repo.findByUser(userId, page, limit);
  }

  async getRecentListings(limit = 5) {
    return this.repo.findRecent(limit);
  }

  async getApprovedListings(page = 1, limit = 20) {
    return this.repo.findApproved(page, limit);
  }

  async getAdminCompletedListings(query: AdminCompletedListingsQuery) {
    return this.repo.findCompleted(query);
  }

  async getListingsByCategoryAndCity(categorySlug: string, citySlug: string, query: any = {}) {
    const cleanCatSlug = categorySlug.trim().toLowerCase();
    const cleanCitySlug = citySlug.trim().toLowerCase().replace(/\s+/g, "-");
    const [category, matchingCities] = await Promise.all([
      prisma.category.findFirst({
        where: { slug: { equals: cleanCatSlug, mode: "insensitive" }, isDeleted: false },
      }),
      prisma.location.findMany({
        where: { slug: { equals: cleanCitySlug, mode: "insensitive" }, deletedAt: null },
        include: { _count: { select: { businessListings: true } } },
        orderBy: { id: "asc" },
      }),
    ]);

    if (!category) {
      throw new NotFoundError(`Category with slug '${categorySlug}' not found`);
    }
    if (!matchingCities.length) {
      throw new NotFoundError(`City with slug '${citySlug}' not found`);
    }

    const primaryCity = [...matchingCities].sort(
      (a, b) => (b._count?.businessListings ?? 0) - (a._count?.businessListings ?? 0)
    )[0]!;

    const filterQuery: BusinessListingFilterQuery = {
      ...query,
      categoryId: category.id,
      citySlug: cleanCitySlug,
      status: "APPROVED",
      isPublished: true,
      requireMedia: true,
    } as any;

    const result = await this.repo.findAll(filterQuery);

    return {
      category: {
        id: category.id,
        name: category.name,
        slug: category.slug,
        imageLayout: category.imageLayout,
        ctaButtonText: category.ctaButtonText,
      },
      city: {
        id: primaryCity.id,
        name: primaryCity.name,
        slug: primaryCity.slug,
      },
      ...result,
    };
  }

  async getFeaturesAndFieldsByCategory(
    categoryId: number,
    subCategoryId?: number | null,
    isInsideForm?: boolean,
  ) {
    const category = await prisma.category.findFirst({ where: { id: categoryId, isDeleted: false } });
    if (!category) {
      throw new NotFoundError(`Category with ID '${categoryId}' not found`);
    }

    return this.repo.getCategoryFeaturesAndFields(categoryId, subCategoryId, isInsideForm);
  }

  async getFeaturesAndFieldsByCategorySlug(
    categorySlug: string,
    subCategorySlug?: string | null,
    isInsideForm?: boolean,
  ) {
    const category = await prisma.category.findFirst({
      where: { slug: { equals: categorySlug, mode: "insensitive" }, isDeleted: false },
    });
    if (!category) {
      throw new NotFoundError(`Category with slug '${categorySlug}' not found`);
    }

    let subCategoryId: number | null = null;
    if (subCategorySlug) {
      const subCategory = await prisma.category.findFirst({
        where: { slug: { equals: subCategorySlug, mode: "insensitive" }, isDeleted: false },
      });
      if (subCategory) subCategoryId = subCategory.id;
    }

    return this.repo.getCategoryFeaturesAndFields(category.id, subCategoryId, isInsideForm);
  }

  async createListing(input: CreateBusinessListingInput) {
    const category = await prisma.category.findUnique({ where: { id: input.categoryId } });
    if (!category) {
      throw new BadRequestError(`Category with ID '${input.categoryId}' does not exist`);
    }

    const created = await this.repo.create(input);
    if (created.cityId && input.locality) {
      locationRepository.ensureLocality(created.cityId, input.locality, input.pincode).catch(() => {});
    }
    if (created.status === "APPROVED" && created.isPublished) {
      ensureSeoPageForListing("business", created.categoryId, created.cityId).catch(() => {});
    }
    return created;
  }

  async updateListing(id: number, input: UpdateBusinessListingInput) {
    await this.getListing(id);
    const updated = await this.repo.update(id, input);
    if (updated.cityId && input.locality) {
      locationRepository.ensureLocality(updated.cityId, input.locality, input.pincode ?? updated.pincode).catch(() => {});
    }
    return updated;
  }

  async updateListingStep(identifier: string | number, step: number, input: UpdateBusinessListingInput) {
    const listing = await this.getListing(identifier);
    const updated = await this.repo.updateStep(listing.id, step, input);
    if (updated.cityId && input.locality) {
      locationRepository.ensureLocality(updated.cityId, input.locality, input.pincode ?? updated.pincode).catch(() => {});
    }
    return updated;
  }

  async upsertAdditionalFields(identifier: string | number, additionalFields: any) {
    const listing = await this.getListing(identifier);
    return this.repo.updateAdditionalFields(listing.id, additionalFields);
  }

  async updateListingStatus(
    id: number,
    status: "APPROVED" | "REJECTED" | "PENDING",
    adminId?: number,
    rejectionReason?: string,
    adminNote?: string,
  ) {
    await this.getListing(id);
    const updated = await this.repo.updateStatus(id, status, adminId, rejectionReason, adminNote);
    if (status === "APPROVED" && updated.categoryId && updated.cityId) {
      ensureSeoPageForListing("business", updated.categoryId, updated.cityId).catch(() => {});
    }
    return updated;
  }

  async updateLeadStatus(id: number, leadStatus: "HOT" | "WARM" | "COLD" | "NEW") {
    await this.getListing(id);
    return this.repo.updateLeadStatus(id, leadStatus);
  }

  async publishListing(identifier: string | number) {
    const listing = await this.getListing(identifier);
    return this.repo.setPublished(listing.id, true);
  }

  async unpublishListing(identifier: string | number) {
    const listing = await this.getListing(identifier);
    return this.repo.setPublished(listing.id, false);
  }

  async deleteListing(id: number) {
    await this.getListing(id);
    return this.repo.softDelete(id);
  }

  async sendBusinessDigestMail(email: string, name: string, categorySlug: string) {
    const category = await prisma.category.findUnique({ where: { slug: categorySlug } });
    if (!category) {
      throw new NotFoundError(`Category with slug '${categorySlug}' not found`);
    }

    const listings = await prisma.businessListing.findMany({
      where: {
        categoryId: category.id,
        status: "APPROVED",
        isPublished: true,
        isDeleted: false,
        ...BUSINESS_HAS_MEDIA_WHERE,
      },
      select: {
        id: true,
        businessName: true,
        businessAddress: true,
        slug: true,
        mobileNumber: true,
      },
      take: 5,
      orderBy: { views: "desc" },
    });

    return {
      recipient: { email, name },
      category: category.name,
      listingsCount: listings.length,
      listings,
      sent: true,
    };
  }
}

export const businessService = new BusinessService();
