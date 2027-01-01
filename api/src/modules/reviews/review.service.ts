import { reviewRepository, ReviewRepository } from "./review.repository.js";
import { NotFoundError, ConflictError, BadRequestError } from "../../common/errors/app-error.js";
import type { SubmitReviewInput, ReviewFilterQuery } from "./review.types.js";

export class ReviewService {
  constructor(private readonly repo: ReviewRepository = reviewRepository) {}

  async submitReview(type: string, slug: string, data: SubmitReviewInput) {
    const resolved = await this.repo.resolveListing(type, slug);
    if (!resolved) {
      throw new NotFoundError(`Listing '${slug}' of type '${type}' not found`);
    }

    const { listing, modelName } = resolved;
    const existing = await this.repo.findExistingReview(listing.id, modelName, data.email);
    if (existing && !existing.isDeleted) {
      throw new ConflictError(
        "You have already submitted a review for this listing using this email address. Only one review is allowed per email."
      );
    }

    return this.repo.createOrRestoreReview(
      listing.id,
      modelName,
      listing.slug,
      data.reviewerId ?? null,
      data,
      existing?.isDeleted ? existing.id : undefined
    );
  }

  async getListingReviews(type: string, slug: string, page = 1, limit = 20, sort = "newest") {
    const resolved = await this.repo.resolveListing(type, slug);
    if (!resolved) {
      throw new NotFoundError(`Listing '${slug}' of type '${type}' not found`);
    }

    return this.repo.findApprovedByListing(resolved.listing.id, resolved.modelName, page, limit, sort);
  }

  async getMyReviews(userId: number, query: { page?: number | undefined; limit?: number | undefined; status?: string | undefined; listingModel?: string | undefined }) {
    return this.repo.findByOwner(userId, query);
  }

  async adminListReviews(query: ReviewFilterQuery & { search?: string | undefined }) {
    return this.repo.findAllAdmin(query);
  }

  async updateReviewStatus(reviewId: number, status: string, adminId?: number) {
    if (!Number.isInteger(reviewId) || reviewId <= 0) {
      throw new BadRequestError("Invalid review ID");
    }
    const existing = await this.repo.findById(reviewId);
    if (!existing) {
      throw new NotFoundError("Review not found");
    }
    return this.repo.updateStatus(reviewId, status, adminId);
  }

  async deleteReview(reviewId: number) {
    if (!Number.isInteger(reviewId) || reviewId <= 0) {
      throw new BadRequestError("Invalid review ID");
    }
    const existing = await this.repo.findById(reviewId);
    if (!existing) {
      throw new NotFoundError("Review not found");
    }
    return this.repo.softDelete(reviewId);
  }
}

export const reviewService = new ReviewService();
