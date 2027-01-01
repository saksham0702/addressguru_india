import type { Request, Response } from "express";
import { claimService } from "./claim.service.js";
import { sendSuccess } from "../../common/utils/response.js";
import { BadRequestError } from "../../common/errors/app-error.js";
import { getRequiredUserId, hasAdminRole } from "../../common/utils/listing-auth.js";
import type { SubmitClaimInput, AdminClaimsQuery } from "./claim.types.js";

export async function submitClaim(req: Request, res: Response): Promise<void> {
  const type = req.params["type"] as string;
  const slug = req.params["slug"] as string;
  const { fullName, email, countryCode, mobileNumber, idProofImage, reasonForClaim, message } = req.body;
  const claimedById = req.user?.id ? Number(req.user.id) : null;

  if (!fullName || !email || !mobileNumber) {
    throw new BadRequestError("Full name, email, and mobile number are required");
  }

  const claim = await claimService.submitClaim(type, slug, {
    listingType: type,
    listingSlug: slug,
    fullName,
    email,
    countryCode,
    mobileNumber: String(mobileNumber),
    idProofImage: idProofImage ?? null,
    reasonForClaim: reasonForClaim ?? message ?? null,
    message: message ?? reasonForClaim ?? null,
    claimedById,
    ipAddress: req.ip,
    userAgent: req.headers["user-agent"],
  } as SubmitClaimInput);

  sendSuccess(
    res,
    { id: claim.id, status: claim.status },
    "Claim submitted and pending review. Check your email for 2-step verification instructions.",
    201
  );
}

export async function getClaimStatus(req: Request, res: Response): Promise<void> {
  const type = req.params["type"] as string;
  const slug = req.params["slug"] as string;

  const data = await claimService.getClaimStatus(type, slug, hasAdminRole(req));
  sendSuccess(res, data, "Claim status retrieved successfully");
}

export async function getMyClaims(req: Request, res: Response): Promise<void> {
  const userId = getRequiredUserId(req);
  const page = req.query["page"] ? Number(req.query["page"]) : 1;
  const limit = req.query["limit"] ? Number(req.query["limit"]) : 20;
  const status = req.query["status"] as string | undefined;

  const data = await claimService.getMyClaims(userId, page, limit, status);
  sendSuccess(res, data, "My claims retrieved successfully");
}

export async function adminListClaims(req: Request, res: Response): Promise<void> {
  const query: AdminClaimsQuery = {
    page: req.query["page"] ? Number(req.query["page"]) : 1,
    limit: req.query["limit"] ? Number(req.query["limit"]) : 20,
    status: req.query["status"] as string | undefined,
    listingModel: req.query["listingModel"] as string | undefined,
    search: req.query["search"] as string | undefined,
  };

  const data = await claimService.adminListClaims(query);
  sendSuccess(res, data, "Admin claims retrieved successfully");
}

export async function adminReviewClaim(req: Request, res: Response): Promise<void> {
  const claimId = Number(req.params["claimId"]);
  const adminId = getRequiredUserId(req);
  const status = String(req.body.status).toLowerCase() as "approved" | "rejected";
  const { adminNote, targetUserId, sendEmail } = req.body;

  const data = await claimService.adminReviewClaim(claimId, status, adminId, adminNote, {
    targetUserId: targetUserId ? Number(targetUserId) : undefined,
    sendEmail,
  });
  sendSuccess(
    res,
    data,
    status === "approved"
      ? "Claim approved and ownership transferred successfully"
      : "Claim rejected successfully"
  );
}

export async function transferOwnership(req: Request, res: Response): Promise<void> {
  const claimId = Number(req.params["claimId"]);
  const adminId = getRequiredUserId(req);
  const { adminNote, targetUserId, sendEmail } = req.body || {};

  const data = await claimService.transferOwnership(claimId, adminId, adminNote, {
    targetUserId: targetUserId ? Number(targetUserId) : undefined,
    sendEmail,
  });
  sendSuccess(res, data, "Ownership transferred successfully");
}

export async function sendClaimVerificationMessage(req: Request, res: Response): Promise<void> {
  const claimId = Number(req.params["claimId"]);
  const adminId = getRequiredUserId(req);
  const { message, channel = "note" } = req.body;

  const data = await claimService.sendVerificationMessage(claimId, adminId, message, channel);
  sendSuccess(res, data, "Verification note recorded successfully");
}
