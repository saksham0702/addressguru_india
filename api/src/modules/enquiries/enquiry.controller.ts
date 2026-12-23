import type { Request, Response } from "express";
import { enquiryService } from "./enquiry.service.js";
import { sendSuccess } from "../../common/utils/response.js";
import { BadRequestError } from "../../common/errors/app-error.js";
import type { SendEnquiryInput } from "./enquiry.types.js";

export async function sendEnquiry(req: Request, res: Response): Promise<void> {
  const type = req.params["type"] as string;
  const slug = req.params["slug"] as string;
  const { fullName, email, countryCode, mobileNumber, message, skills, exp } = req.body;
  const userId = (req as any).user?.id || null;

  if (!fullName || !email || !mobileNumber) {
    throw new BadRequestError("fullName, email, and mobileNumber are required");
  }

  const result = await enquiryService.sendEnquiry(type, slug, {
    listingType: type,
    listingSlug: slug,
    fullName,
    email,
    countryCode,
    mobileNumber: String(mobileNumber),
    message: message ?? null,
    skills: skills ?? null,
    exp: exp ?? null,
    userId,
    ipAddress: req.ip,
    userAgent: req.headers["user-agent"],
  } as SendEnquiryInput);

  sendSuccess(res, { id: result.id }, "Your enquiry has been sent successfully", 201);
}

export async function getMyLeads(req: Request, res: Response): Promise<void> {
  const userId = (req as any).user?.id || 1;
  const roles = (req as any).user?.roles || [];
  const query = {
    page: req.query["page"] ? Number(req.query["page"]) : 1,
    limit: req.query["limit"] ? Number(req.query["limit"]) : 50,
    category: req.query["category"] as string | undefined,
    listingId: req.query["listingId"] ? Number(req.query["listingId"]) : undefined,
  };

  const data = await enquiryService.getMyLeads(userId, roles, query);
  sendSuccess(res, data, "My leads retrieved successfully");
}

export async function getListingEnquiries(req: Request, res: Response): Promise<void> {
  const type = req.params["type"] as string;
  const slug = req.params["slug"] as string;
  const page = req.query["page"] ? Number(req.query["page"]) : 1;
  const limit = req.query["limit"] ? Number(req.query["limit"]) : 20;
  const status = req.query["status"] as string | undefined;

  const data = await enquiryService.getListingEnquiries(type, slug, page, limit, status);
  sendSuccess(res, data, "Enquiries retrieved successfully");
}

export async function getAdminEnquiries(req: Request, res: Response): Promise<void> {
  const query = {
    page: req.query["page"] ? Number(req.query["page"]) : 1,
    limit: req.query["limit"] ? Number(req.query["limit"]) : 20,
    status: req.query["status"] as string | undefined,
    search: req.query["search"] as string | undefined,
    type: req.query["type"] as string | undefined,
    listingModel: req.query["listingModel"] as string | undefined,
  };

  const data = await enquiryService.getAdminEnquiries(query);
  sendSuccess(res, data, "Admin enquiries retrieved successfully");
}

export const adminListEnquiries = getAdminEnquiries;

export async function updateEnquiryStatus(req: Request, res: Response): Promise<void> {
  const enquiryId = Number(req.params["enquiryId"]);
  const { status } = req.body;

  const data = await enquiryService.updateEnquiryStatus(enquiryId, status);
  sendSuccess(res, data, "Enquiry status updated successfully");
}
