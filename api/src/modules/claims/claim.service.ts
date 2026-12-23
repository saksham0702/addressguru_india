import { claimRepository, ClaimRepository } from "./claim.repository.js";
import { NotFoundError, BadRequestError } from "../../common/errors/app-error.js";
import type { SubmitClaimInput, AdminClaimsQuery } from "./claim.types.js";

export class ClaimService {
  constructor(private readonly repo: ClaimRepository = claimRepository) {}

  async submitClaim(type: string, slug: string, data: SubmitClaimInput) {
    const resolved = await this.repo.resolveListing(type, slug);
    if (!resolved) {
      throw new NotFoundError(`Listing '${slug}' of type '${type}' not found`);
    }

    const { listing, modelName } = resolved;
    if ((listing as any).isClaimed) {
      throw new BadRequestError("This listing has already been claimed and verified by an owner.");
    }

    const existingPending = await this.repo.findPendingClaim(listing.id, modelName);
    if (existingPending) {
      throw new BadRequestError("A claim for this listing is already under review. No new claims are accepted at this time.");
    }

    return this.repo.createClaim(listing.id, modelName, listing.slug, data.claimedById ?? null, data);
  }

  async getClaimStatus(type: string, slug: string) {
    const resolved = await this.repo.resolveListing(type, slug);
    if (!resolved) {
      throw new NotFoundError(`Listing '${slug}' of type '${type}' not found`);
    }

    const claim = await this.repo.getLatestClaim(resolved.listing.id, resolved.modelName);

    return {
      isClaimed: Boolean((resolved.listing as any).isClaimed),
      claimStatus: claim?.status || null,
      claimId: claim?.id || null,
    };
  }

  async getMyClaims(userId: number, page = 1, limit = 20) {
    return this.repo.findByUser(userId, page, limit);
  }

  async adminListClaims(query: AdminClaimsQuery) {
    return this.repo.findAllAdmin(query);
  }

  async adminReviewClaim(claimId: number, status: "approved" | "rejected", adminId?: number, adminNote?: string) {
    const claim = await this.repo.findById(claimId);
    if (!claim) {
      throw new NotFoundError("Claim not found");
    }

    const updatedClaim = await this.repo.reviewClaim(claimId, status, adminId, adminNote);

    // If approved, transfer listing ownership to claimant
    if (status === "approved" && claim.claimedById) {
      await this.repo.transferListingOwnership(claim.listingId, claim.listingModel, claim.claimedById);
    }

    return updatedClaim;
  }

  async transferOwnership(claimId: number, adminId?: number, adminNote?: string) {
    return this.adminReviewClaim(claimId, "approved", adminId, adminNote || "Ownership transferred by admin");
  }
}

export const claimService = new ClaimService();
