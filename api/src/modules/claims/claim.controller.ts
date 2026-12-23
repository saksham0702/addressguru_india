import type { Request, Response } from "express";
import { claimService } from "./claim.service.js";
import { sendSuccess } from "../../common/utils/response.js";
import { BadRequestError } from "../../common/errors/app-error.js";
import type { SubmitClaimInput, AdminClaimsQuery } from "./claim.types.js";

export async function submitClaim(req: Request, res: Response): Promise<void> {
  const type = req.params["type"] as string;
  const slug = req.params["slug"] as string;
  const { fullName, email, countryCode, mobileNumber, idProofImage, reasonForClaim, message } = req.body;
  const claimedById = (req as any).user?.id || null;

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

  sendSuccess(res, { id: claim.id }, "Your claim has been submitted and is under review", 201);
}

export async function getClaimStatus(req: Request, res: Response): Promise<void> {
  const type = req.params["type"] as string;
  const slug = req.params["slug"] as string;

  const data = await claimService.getClaimStatus(type, slug);
  sendSuccess(res, data, "Claim status retrieved successfully");
}

export async function getMyClaims(req: Request, res: Response): Promise<void> {
  const userId = (req as any).user?.id || 1;
  const page = req.query["page"] ? Number(req.query["page"]) : 1;
  const limit = req.query["limit"] ? Number(req.query["limit"]) : 20;

  const data = await claimService.getMyClaims(userId, page, limit);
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
  const adminId = (req as any).user?.id || 1;
  const status = String(req.body.status).toLowerCase() as "approved" | "rejected";
  const { adminNote } = req.body;

  const data = await claimService.adminReviewClaim(claimId, status, adminId, adminNote);
  sendSuccess(res, data, `Claim ${status} successfully`);
}

export async function transferOwnership(req: Request, res: Response): Promise<void> {
  const claimId = Number(req.params["claimId"]);
  const adminId = (req as any).user?.id || 1;
  const { adminNote } = req.body;

  const data = await claimService.transferOwnership(claimId, adminId, adminNote);
  sendSuccess(res, data, "Ownership transferred successfully");
}
