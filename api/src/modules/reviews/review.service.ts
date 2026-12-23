import { reviewRepository, ReviewRepository } from "./review.repository.js";
import { NotFoundError, BadRequestError } from "../../common/errors/app-error.js";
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
    if (existing) {
      throw new BadRequestError("You have already submitted a review for this listing");
    }

    return this.repo.createReview(listing.id, modelName, listing.slug, data.reviewerId ?? null, data);
  }

  async getListingReviews(type: string, slug: string, page = 1, limit = 20) {
    const resolved = await this.repo.resolveListing(type, slug);
    if (!resolved) {
      throw new NotFoundError(`Listing '${slug}' of type '${type}' not found`);
    }

    return this.repo.findApprovedByListing(resolved.listing.id, resolved.modelName, page, limit);
  }

  async adminListReviews(query: ReviewFilterQuery) {
    return this.repo.findAllAdmin(query);
  }

  async updateReviewStatus(reviewId: number, status: string, adminId?: number) {
    return this.repo.updateStatus(reviewId, status, adminId);
  }
}

export const reviewService = new ReviewService();
