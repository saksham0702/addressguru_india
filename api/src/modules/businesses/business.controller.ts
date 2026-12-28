import type { Request, Response } from "express";
import { businessService } from "./business.service.js";
import { sendSuccess } from "../../common/utils/response.js";
import { BadRequestError } from "../../common/errors/app-error.js";
import {
  applyBusinessPlanGating,
  assertPublicOrAuthorizedListing,
} from "../../common/utils/plan-access.js";
import type {
  CreateBusinessListingInput,
  UpdateBusinessListingInput,
  BusinessListingFilterQuery,
  AdminCompletedListingsQuery,
} from "./business.types.js";

function normalizeBusinessPayload(body: Record<string, any>): Record<string, any> {
  const result: Record<string, any> = {};

  const categoryId = body["categoryId"] ?? body["category_id"];
  if (categoryId !== undefined) result["categoryId"] = Number(categoryId);

  const subCategoryId = body["subCategoryId"] ?? body["sub_category_id"] ?? body["subcategory_id"];
  if (subCategoryId !== undefined) {
    result["subCategoryId"] =
      subCategoryId !== null && subCategoryId !== "null" && subCategoryId !== ""
        ? Number(subCategoryId)
        : null;
  }

  const businessName = body["businessName"] ?? body["business_name"];
  if (businessName !== undefined) result["businessName"] = String(businessName).trim();

  const businessAddress = body["businessAddress"] ?? body["business_address"];
  if (businessAddress !== undefined) result["businessAddress"] = String(businessAddress).trim();

  const description = body["description"] ?? body["ad_description"];
  if (description !== undefined) result["description"] = String(description).trim();

  const establishedYear = body["establishedYear"] ?? body["establishment_year"];
  if (establishedYear !== undefined) {
    result["establishedYear"] = establishedYear ? Number(establishedYear) : null;
  }

  const taxNumber =
    body["taxNumber"] ??
    body["gstNumber"] ??
    body["gstNo"] ??
    body["gst_no"] ??
    body["uen_number"];
  if (taxNumber !== undefined) result["taxNumber"] = taxNumber ? String(taxNumber).trim() : null;

  const slug = body["slug"];
  if (slug !== undefined) result["slug"] = String(slug).trim();

  const toPositiveIntArray = (arr: unknown): number[] =>
    Array.isArray(arr) ? arr.map(Number).filter((n) => Number.isInteger(n) && n > 0) : [];

  const facilities = body["facilities"];
  if (facilities !== undefined) result["facilities"] = toPositiveIntArray(facilities);

  const services = body["services"];
  if (services !== undefined) result["services"] = toPositiveIntArray(services);

  const courses = body["courses"];
  if (courses !== undefined) result["courses"] = toPositiveIntArray(courses);

  const paymentModes = body["paymentModes"] ?? body["payments"];
  if (paymentModes !== undefined) result["paymentModes"] = toPositiveIntArray(paymentModes);

  const workingHours = body["workingHours"] ?? body["hours"];
  if (workingHours !== undefined) result["workingHours"] = workingHours;

  const additionalFields = body["additionalFields"] ?? body["additional_fields"];
  if (additionalFields !== undefined) result["additionalFields"] = additionalFields;

  const hasWebsite = body["hasWebsite"] ?? body["has_website"];
  if (hasWebsite !== undefined) {
    result["hasWebsite"] = Boolean(hasWebsite);
    if (result["hasWebsite"] === false) {
      result["websiteLink"] = null;
    }
  }

  const websiteLink = body["websiteLink"] ?? body["website_link"];
  if (websiteLink !== undefined && result["hasWebsite"] !== false) {
    result["websiteLink"] = websiteLink;
  }

  const videoLink = body["videoLink"] ?? body["video_link"];
  if (videoLink !== undefined) result["videoLink"] = videoLink;

  const socialLinks = body["socialLinks"] ?? body["social_links"];
  if (socialLinks !== undefined) result["socialLinks"] = socialLinks;

  const contactPersonName = body["contactPersonName"] ?? body["contact_person_name"];
  if (contactPersonName !== undefined) result["contactPersonName"] = contactPersonName;

  const email = body["email"];
  if (email !== undefined) result["email"] = email;

  const cityId = body["cityId"] ?? body["city_id"];
  if (cityId !== undefined) {
    result["cityId"] = cityId ? Number(cityId) : null;
  }

  const countryCode = body["countryCode"] ?? body["country_code"];
  if (countryCode !== undefined) result["countryCode"] = countryCode;

  const mobileNumber = body["mobileNumber"] ?? body["mobile_number"];
  if (mobileNumber !== undefined) result["mobileNumber"] = mobileNumber;

  const altCountryCode = body["altCountryCode"] ?? body["alt_country_code"];
  if (altCountryCode !== undefined) result["altCountryCode"] = altCountryCode;

  const alternateMobileNumber = body["alternateMobileNumber"] ?? body["alternate_mobile_number"];
  if (alternateMobileNumber !== undefined) result["alternateMobileNumber"] = alternateMobileNumber;

  const locality = body["locality"];
  if (locality !== undefined) result["locality"] = locality;

  const seo = body["seo"];
  if (seo !== undefined) result["seo"] = seo;

  const logo = body["logo"];
  if (logo !== undefined) result["logo"] = logo;

  const images = body["images"];
  if (images !== undefined) result["images"] = Array.isArray(images) ? images : [];

  const planId = body["planId"] ?? body["plan_id"];
  if (planId !== undefined) result["planId"] = planId ? Number(planId) : null;

  const paymentStatus = body["paymentStatus"] ?? body["payment_status"];
  if (paymentStatus !== undefined) result["paymentStatus"] = paymentStatus;

  const stepCompleted = body["stepCompleted"] ?? body["step_completed"];
  if (stepCompleted !== undefined) result["stepCompleted"] = Number(stepCompleted);

  const isPublished = body["isPublished"] ?? body["is_published"];
  if (isPublished !== undefined) result["isPublished"] = Boolean(isPublished);

  const isVerified = body["isVerified"] ?? body["is_verified"];
  if (isVerified !== undefined) result["isVerified"] = Boolean(isVerified);

  const status = body["status"];
  if (status !== undefined) result["status"] = String(status).toUpperCase();

  const leadStatus = body["leadStatus"] ?? body["lead_status"];
  if (leadStatus !== undefined) result["leadStatus"] = String(leadStatus).toUpperCase();

  return result;
}

function parseArrayQueryParam(val: any): number[] | undefined {
  if (!val) return undefined;
  if (Array.isArray(val)) return val.map(Number);
  if (typeof val === "string") {
    return val.split(",").map((s) => Number(s.trim())).filter((n) => !Number.isNaN(n));
  }
  return undefined;
}

function canBypassPlanGate(listing: any, req: Request): boolean {
  const roles = req.user?.roles || [];
  const isAdminOrMod = roles.includes("ADMIN") || roles.includes("MODERATOR");
  if (isAdminOrMod) return true;
  const ownerId = listing?.createdById ?? listing?.createdBy?.id;
  return Boolean(
    req.user?.id && ownerId !== null && ownerId !== undefined && Number(ownerId) === Number(req.user.id)
  );
}

// ─── GET /api/v1/businesses ──────────────────────────────────────────────────
export async function listBusinesses(req: Request, res: Response): Promise<void> {
  const isAdminOrMod = (req.user?.roles || []).some((r) => r === "ADMIN" || r === "MODERATOR");
  const requestedStatus = req.query["status"]
    ? (String(req.query["status"]).toUpperCase() as any)
    : undefined;
  const query: BusinessListingFilterQuery = {
    page: Number.isFinite(Number(req.query["page"])) ? Math.max(1, Number(req.query["page"])) : 1,
    limit: Number.isFinite(Number(req.query["limit"])) ? Math.min(100, Math.max(1, Number(req.query["limit"]))) : 20,
    categoryId: req.query["categoryId"] ? Number(req.query["categoryId"]) : undefined,
    subCategoryId: req.query["subCategoryId"] ? Number(req.query["subCategoryId"]) : undefined,
    cityId: req.query["cityId"] ? Number(req.query["cityId"]) : undefined,
    categorySlug: (req.query["category"] ?? req.query["categorySlug"]) as string | undefined,
    citySlug: (req.query["city"] ?? req.query["citySlug"]) as string | undefined,
    status: requestedStatus || (isAdminOrMod ? undefined : ("APPROVED" as any)),
    isPublished:
      req.query["isPublished"] !== undefined
        ? req.query["isPublished"] === "true"
        : isAdminOrMod
          ? undefined
          : true,
    isVerified: req.query["isVerified"] !== undefined ? req.query["isVerified"] === "true" : undefined,
    search: req.query["search"] as string | undefined,
    sort: (req.query["sort"] ?? req.query["sort_by"]) as any,
    facilities: parseArrayQueryParam(req.query["facilities"] ?? req.query["facilities_id"]),
    services: parseArrayQueryParam(req.query["services"] ?? req.query["services_id"]),
    courses: parseArrayQueryParam(req.query["courses"] ?? req.query["courses_id"]),
    paymentModes: parseArrayQueryParam(req.query["paymentModes"] ?? req.query["payment_mode_id"]),
    leadStatus: req.query["leadStatus"] ? (String(req.query["leadStatus"]).toUpperCase() as any) : undefined,
    viewType: req.query["viewType"] as any,
    bankCategory: req.query["bankCategory"] as string | undefined,
    bankType: req.query["bankType"] as string | undefined,
    ifsc: req.query["ifsc"] as string | undefined,
    requireMedia: !isAdminOrMod,
  } as any;

  const data = await businessService.listListings(query);
  const gatedListings = (data.listings || []).map((l: any) =>
    applyBusinessPlanGating(l, { bypassPublicPlanGate: canBypassPlanGate(l, req) })
  );
  sendSuccess(res, { ...data, listings: gatedListings }, "Business listings retrieved successfully");
}

// ─── GET /api/v1/businesses/public/recent ────────────────────────────────────
export async function getRecentListings(req: Request, res: Response): Promise<void> {
  const limit = req.query["limit"] ? Number(req.query["limit"]) : 5;
  const listings = await businessService.getRecentListings(limit);
  const gated = (listings || []).map((l: any) =>
    applyBusinessPlanGating(l, { bypassPublicPlanGate: canBypassPlanGate(l, req) })
  );
  sendSuccess(res, gated, "Recent business listings retrieved successfully");
}

// ─── GET /api/v1/businesses/public/approved ──────────────────────────────────
export async function getApprovedListings(req: Request, res: Response): Promise<void> {
  const page = req.query["page"] ? Number(req.query["page"]) : 1;
  const limit = req.query["limit"] ? Number(req.query["limit"]) : 20;
  const data = await businessService.getApprovedListings(page, limit);
  const gatedListings = (data.listings || []).map((l: any) =>
    applyBusinessPlanGating(l, { bypassPublicPlanGate: canBypassPlanGate(l, req) })
  );
  sendSuccess(res, { ...data, listings: gatedListings }, "Approved business listings retrieved successfully");
}

// ─── GET /api/v1/businesses/admin/completed ──────────────────────────────────
export async function getAdminCompletedListings(req: Request, res: Response): Promise<void> {
  const rawStatus = req.query["status"] ? String(req.query["status"]).toUpperCase() : undefined;
  const query: AdminCompletedListingsQuery = {
    page: req.query["page"] ? Number(req.query["page"]) : 1,
    limit: req.query["limit"] ? Number(req.query["limit"]) : 10,
    search: req.query["search"] as string | undefined,
    status: rawStatus && rawStatus !== "ALL" ? (rawStatus as any) : undefined,
    provider: req.query["provider"] as string | undefined,
    cityId: req.query["cityId"] ?? req.query["city_id"] ? Number(req.query["cityId"] ?? req.query["city_id"]) : undefined,
    categoryId: req.query["categoryId"] ?? req.query["category_id"] ? Number(req.query["categoryId"] ?? req.query["category_id"]) : undefined,
    sortBy: req.query["sortBy"] as string | undefined,
    order: (req.query["order"] as any) || "desc",
    viewType: (req.query["viewType"] as any) || "completed",
    leadStatus: req.query["leadStatus"] ? (String(req.query["leadStatus"]).toUpperCase() as any) : undefined,
    role: req.query["role"] as string | undefined,
    planFilter: req.query["planFilter"] as any,
    includeAnalytics: req.query["includeAnalytics"] === "true",
  };

  const data = await businessService.getAdminCompletedListings(query);
  sendSuccess(res, data, "Admin completed listings retrieved successfully");
}

// ─── GET /api/v1/businesses/category/:categorySlug/city/:citySlug ────────────
export async function getListingsByCategoryAndCity(req: Request, res: Response): Promise<void> {
  const categorySlug = req.params["categorySlug"] as string;
  const citySlug = req.params["citySlug"] as string;

  const query = {
    page: req.query["page"] ? Number(req.query["page"]) : 1,
    limit: req.query["limit"] ? Number(req.query["limit"]) : 10,
    search: req.query["search"] as string | undefined,
    sort: req.query["sort_by"] ?? req.query["sort"],
    facilities: parseArrayQueryParam(req.query["facilities_id"] ?? req.query["facilities"]),
    services: parseArrayQueryParam(req.query["services_id"] ?? req.query["services"]),
    courses: parseArrayQueryParam(req.query["courses_id"] ?? req.query["courses"]),
    paymentModes: parseArrayQueryParam(req.query["payment_mode_id"] ?? req.query["paymentModes"]),
    isVerified: req.query["ag_verified"] !== undefined ? req.query["ag_verified"] === "true" : undefined,
  };

  const data = await businessService.getListingsByCategoryAndCity(categorySlug, citySlug, query);
  const gatedListings = (data.listings || []).map((l: any) =>
    applyBusinessPlanGating(l, { bypassPublicPlanGate: canBypassPlanGate(l, req) })
  );
  sendSuccess(res, { ...data, listings: gatedListings }, "Listings by category and city retrieved successfully");
}

// ─── GET /api/v1/businesses/category/:categoryId/fields-and-features ─────────
export async function getFeaturesAndAdditionalFieldsByCategory(req: Request, res: Response): Promise<void> {
  const categoryId = Number(req.params["categoryId"]);
  const subCategoryParam = req.query["subCategoryId"] ?? req.query["subcategory_id"];
  const subCategoryId = subCategoryParam ? Number(subCategoryParam) : null;
  const isInsideForm = req.query["isInsideForm"] ?? req.query["is_inside_form"];

  const data = await businessService.getFeaturesAndFieldsByCategory(
    categoryId,
    subCategoryId,
    isInsideForm !== undefined ? isInsideForm === "true" : undefined,
  );
  sendSuccess(res, data, "Category features and fields retrieved successfully");
}

// ─── GET /api/v1/businesses/category/slug/:categorySlug/fields-and-features ──
export async function getFeaturesAndAdditionalFieldsByCategorySlug(req: Request, res: Response): Promise<void> {
  const categorySlug = req.params["categorySlug"] as string;
  const subCategorySlug = (req.query["subCategorySlug"] ?? req.query["subcategory_slug"]) as string | undefined;
  const isInsideForm = req.query["isInsideForm"] ?? req.query["is_inside_form"];

  const data = await businessService.getFeaturesAndFieldsByCategorySlug(
    categorySlug,
    subCategorySlug,
    isInsideForm !== undefined ? isInsideForm === "true" : undefined,
  );
  sendSuccess(res, data, "Category features and fields retrieved successfully");
}

// ─── GET /api/v1/businesses/user/me ──────────────────────────────────────────
export async function getMyListings(req: Request, res: Response): Promise<void> {
  const userId = (req as any).user?.id || 1;
  const page = req.query["page"] ? Number(req.query["page"]) : 1;
  const limit = req.query["limit"] ? Number(req.query["limit"]) : 20;

  const data = await businessService.getListingsByUser(userId, page, limit);
  sendSuccess(res, data, "User business listings retrieved successfully");
}

// ─── GET /api/v1/businesses/:idOrSlug ────────────────────────────────────────
export async function getBusinessByIdOrSlug(req: Request, res: Response): Promise<void> {
  const idOrSlug = req.params["idOrSlug"] as string;
  const listing = await businessService.getListing(idOrSlug);
  const { isAdminOrMod, isOwner } = assertPublicOrAuthorizedListing(
    listing,
    req,
    `Listing '${idOrSlug}' not found`,
    { requireMedia: true }
  );
  const gatedListing = applyBusinessPlanGating(listing, {
    bypassPublicPlanGate: isAdminOrMod || isOwner,
  });
  sendSuccess(res, gatedListing, "Business listing retrieved successfully");
}

// ─── POST /api/v1/businesses ─────────────────────────────────────────────────
export async function createBusinessListing(req: Request, res: Response): Promise<void> {
  const userId = (req as any).user?.id || 1;
  const payload = normalizeBusinessPayload(req.body);

  if (!payload["categoryId"] || !payload["businessName"] || !payload["businessAddress"]) {
    throw new BadRequestError("categoryId, businessName, and businessAddress are required");
  }

  const listing = await businessService.createListing({
    ...payload,
    createdById: userId,
  } as CreateBusinessListingInput);

  sendSuccess(res, listing, "Business listing created successfully", 201);
}

// ─── PUT /api/v1/businesses/:identifier/steps/:step ─────────────────────────
export async function updateListingStep(req: Request, res: Response): Promise<void> {
  const identifier = req.params["identifier"] as string;
  const step = Number(req.params["step"]);
  const payload = normalizeBusinessPayload(req.body);

  const listing = await businessService.updateListingStep(identifier, step, payload as UpdateBusinessListingInput);
  sendSuccess(res, listing, `Step ${step} updated successfully`);
}

// ─── PUT /api/v1/businesses/:identifier/additional-fields ────────────────────
export async function upsertAdditionalFields(req: Request, res: Response): Promise<void> {
  const identifier = req.params["identifier"] as string;
  const additionalFields = req.body["additionalFields"] ?? req.body["additional_fields"] ?? [];

  const listing = await businessService.upsertAdditionalFields(identifier, additionalFields);
  sendSuccess(res, listing, "Additional fields updated successfully");
}

// ─── PUT /api/v1/businesses/:id ──────────────────────────────────────────────
export async function updateBusinessListing(req: Request, res: Response): Promise<void> {
  const rawId = req.params["id"] as string;
  const numId = Number(rawId);
  const identifier = !Number.isNaN(numId) && String(numId) === rawId.trim() ? numId : rawId;
  const resolved = await businessService.getListing(identifier);
  const payload = normalizeBusinessPayload(req.body);

  const listing = await businessService.updateListing(resolved.id, payload as UpdateBusinessListingInput);
  sendSuccess(res, listing, "Business listing updated successfully");
}

// ─── PATCH /api/v1/businesses/:id/status ─────────────────────────────────────
export async function updateBusinessStatus(req: Request, res: Response): Promise<void> {
  const id = Number(req.params["id"]);
  const adminId = (req as any).user?.id || 1;
  const status = String(req.body.status).toUpperCase() as "APPROVED" | "REJECTED" | "PENDING";
  const { rejectionReason, adminNote } = req.body;

  const listing = await businessService.updateListingStatus(id, status, adminId, rejectionReason, adminNote);
  sendSuccess(res, listing, `Business listing ${status.toLowerCase()} successfully`);
}

// ─── PATCH /api/v1/businesses/:id/lead-status ────────────────────────────────
export async function updateLeadStatus(req: Request, res: Response): Promise<void> {
  const id = Number(req.params["id"]);
  const leadStatus = String(req.body.leadStatus ?? req.body.lead_status).toUpperCase() as "HOT" | "WARM" | "COLD" | "NEW";

  const listing = await businessService.updateLeadStatus(id, leadStatus);
  sendSuccess(res, listing, `Lead status updated to ${leadStatus}`);
}

// ─── PATCH /api/v1/businesses/:id/publish ────────────────────────────────────
export async function publishListing(req: Request, res: Response): Promise<void> {
  const idOrSlug = req.params["id"] as string;
  const listing = await businessService.publishListing(idOrSlug);
  sendSuccess(res, listing, "Business listing published successfully");
}

// ─── PATCH /api/v1/businesses/:id/unpublish ──────────────────────────────────
export async function unpublishListing(req: Request, res: Response): Promise<void> {
  const idOrSlug = req.params["id"] as string;
  const listing = await businessService.unpublishListing(idOrSlug);
  sendSuccess(res, listing, "Business listing unpublished successfully");
}

// ─── DELETE /api/v1/businesses/:id ───────────────────────────────────────────
export async function deleteBusinessListing(req: Request, res: Response): Promise<void> {
  const id = Number(req.params["id"]);
  await businessService.deleteListing(id);
  sendSuccess(res, { deleted: true }, "Business listing deleted successfully");
}

// ─── POST /api/v1/businesses/digest-mail ─────────────────────────────────────
export async function sendBusinessDigestMail(req: Request, res: Response): Promise<void> {
  const { email, name } = req.body;
  const categorySlug = req.body.categorySlug ?? req.body.category_slug;

  if (!email || !name || !categorySlug) {
    throw new BadRequestError("email, name, and categorySlug are required");
  }

  const result = await businessService.sendBusinessDigestMail(email, name, categorySlug);
  sendSuccess(res, result, "Business digest mail sent successfully");
}
