import { claimRepository, ClaimRepository } from "./claim.repository.js";
import { NotFoundError, BadRequestError, UnauthorizedError } from "../../common/errors/app-error.js";
import { getListingPublicPath } from "../../common/utils/listing-resolver.js";
import { env } from "../../config/env.js";
import {
  sendClaimSubmittedMail,
  sendClaimApprovedMail,
  sendClaimRejectedMail,
} from "../../lib/mailer.js";
import type { SubmitClaimInput, AdminClaimsQuery } from "./claim.types.js";

export class ClaimService {
  constructor(private readonly repo: ClaimRepository = claimRepository) {}

  async submitClaim(type: string, slug: string, data: SubmitClaimInput) {
    const resolved = await this.repo.resolveListing(type, slug);
    if (!resolved) {
      throw new NotFoundError(`Listing '${slug}' of type '${type}' not found`);
    }

    const { listing, modelName, title, publicPath } = resolved;
    if (Boolean(listing.isClaimed)) {
      throw new BadRequestError("This listing has already been claimed and verified by an owner.");
    }

    const existingPending = await this.repo.findPendingClaim(listing.id, modelName);
    if (existingPending) {
      throw new BadRequestError(
        "A claim for this listing is already under review. No new claims are accepted at this time."
      );
    }

    // Match AddressGuru AE flow: claimant must be a registered/logged-in user so ownership can transfer safely
    let claimantUserId = data.claimedById ? Number(data.claimedById) : null;
    if (!claimantUserId) {
      const existingUser = await this.repo.findUserByEmail(data.email);
      if (!existingUser) {
        const err = new UnauthorizedError(
          "Please log in or register first to submit a claim."
        ) as any;
        err.code = "REGISTER_REQUIRED";
        throw err;
      }
      // Require authentication when claimant claims via an existing account
      throw new UnauthorizedError(
        "Please log in to your account to submit this claim."
      );
    }

    const claim = await this.repo.createClaim(
      listing.id,
      modelName,
      listing.slug,
      claimantUserId,
      data
    );

    const listingUrl = `${env.APP_BASE_URL.replace(/\/$/, "")}${publicPath}`;
    sendClaimSubmittedMail({
      claimantEmail: claim.email,
      claimantName: claim.fullName,
      listingTitle: title,
      listingUrl,
    }).catch(() => {});

    return claim;
  }

  async getClaimStatus(type: string, slug: string, isOwnerOrAdmin = false) {
    const resolved = await this.repo.resolveListing(type, slug);
    if (!resolved) {
      throw new NotFoundError(`Listing '${slug}' of type '${type}' not found`);
    }

    const pendingClaim = await this.repo.findPendingClaim(resolved.listing.id, resolved.modelName);

    return {
      isClaimed: Boolean(resolved.listing.isClaimed),
      hasPendingClaim: Boolean(pendingClaim),
      claimStatus: pendingClaim ? "pending" : null,
      ...(isOwnerOrAdmin && pendingClaim ? { claimId: pendingClaim.id } : {}),
    };
  }

  async getMyClaims(userId: number, page = 1, limit = 20, status?: string) {
    return this.repo.findByUser(userId, page, limit, status);
  }

  async adminListClaims(query: AdminClaimsQuery) {
    return this.repo.findAllAdmin(query);
  }

  async adminReviewClaim(
    claimId: number,
    status: "approved" | "rejected",
    adminId: number,
    adminNote?: string | null,
    options?: { targetUserId?: number | undefined; sendEmail?: boolean | undefined }
  ) {
    if (!Number.isInteger(claimId) || claimId <= 0) {
      throw new BadRequestError("Invalid claim ID");
    }

    const claim = await this.repo.findById(claimId);
    if (!claim) {
      throw new NotFoundError("Claim not found");
    }

    if (claim.status === status) {
      throw new BadRequestError(`Claim is already ${status}`);
    }

    let targetUserId: number | null = options?.targetUserId || claim.claimedById || null;
    if (status === "approved" && !targetUserId) {
      const matchedUser = await this.repo.findUserByEmail(claim.email);
      targetUserId = matchedUser?.id ?? null;
    }

    if (status === "approved" && !targetUserId) {
      throw new BadRequestError(
        `No active user account found for claimant email '${claim.email}'. Ask the claimant to register first or specify a target user.`
      );
    }

    const updated = await this.repo.reviewAndMaybeTransferTx({
      claimId,
      listingId: claim.listingId,
      listingModel: claim.listingModel,
      status,
      targetUserId,
      adminId,
      adminNote: adminNote ?? null,
    });

    if (options?.sendEmail !== false) {
      const info = await this.repo.getListingTitleAndUrl(claim.listingId, claim.listingModel);
      const listingUrl = `${env.APP_BASE_URL.replace(/\/$/, "")}${getListingPublicPath(info.model, info.slug)}`;
      if (status === "approved") {
        sendClaimApprovedMail({
          claimantEmail: claim.email,
          claimantName: claim.fullName,
          listingTitle: info.title,
          listingUrl,
        }).catch(() => {});
      } else {
        sendClaimRejectedMail({
          claimantEmail: claim.email,
          claimantName: claim.fullName,
          listingTitle: info.title,
          adminNote: adminNote ?? null,
        }).catch(() => {});
      }
    }

    return updated;
  }

  async transferOwnership(
    claimId: number,
    adminId: number,
    adminNote?: string | null,
    options?: { targetUserId?: number | undefined; sendEmail?: boolean | undefined }
  ) {
    return this.adminReviewClaim(
      claimId,
      "approved",
      adminId,
      adminNote || "Ownership verified and transferred by admin",
      options
    );
  }

  async sendVerificationMessage(
    claimId: number,
    adminId: number,
    message: string,
    channel: "email" | "whatsapp" | "note" = "note"
  ) {
    if (!Number.isInteger(claimId) || claimId <= 0) {
      throw new BadRequestError("Invalid claim ID");
    }
    const claim = await this.repo.findById(claimId);
    if (!claim) {
      throw new NotFoundError("Claim not found");
    }

    const stamp = new Date().toISOString().slice(0, 16).replace("T", " ");
    const entry = `[${stamp} ${channel.toUpperCase()}] ${message}`;
    const updated = await this.repo.appendAdminNote(claimId, adminId, entry);

    let delivered = false;
    if (channel === "email") {
      const info = await this.repo.getListingTitleAndUrl(claim.listingId, claim.listingModel);
      const listingUrl = `${env.APP_BASE_URL.replace(/\/$/, "")}${getListingPublicPath(info.model, info.slug)}`;
      delivered = await sendClaimSubmittedMail({
        claimantEmail: claim.email,
        claimantName: claim.fullName,
        listingTitle: info.title,
        listingUrl,
      });
    }

    return { claim: updated, channel, delivered };
  }
}

export const claimService = new ClaimService();
