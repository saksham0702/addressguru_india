import type { Request, Response } from "express";
import { marketplaceService } from "./marketplace.service.js";
import { sendSuccess } from "../../common/utils/response.js";
import { BadRequestError, ForbiddenError } from "../../common/errors/app-error.js";
import { assertPublicOrAuthorizedListing } from "../../common/utils/plan-access.js";
import {
  assertOwnerOrAdmin,
  getRequiredUserId,
  hasAdminRole,
  pickField,
  safePositiveInt,
  stripAdminOnlyListingFields,
} from "../../common/utils/listing-auth.js";
import type {
  CreateMarketplaceListingInput,
  UpdateMarketplaceListingInput,
  MarketplaceListingFilterQuery,
} from "./marketplace.types.js";

function parseOptionalInt(val: unknown): number | null {
  if (val === null || val === undefined || val === "" || val === "null") return null;
  const n = Number(val);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function parseOptionalNum(val: unknown): number | null {
  if (val === null || val === undefined || val === "" || val === "null") return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

function parseOptionalBool(val: unknown): boolean | null {
  if (val === true || val === "true" || val === 1 || val === "1") return true;
  if (val === false || val === "false" || val === 0 || val === "0") return false;
  return null;
}

function normalizeMarketplacePayload(body: Record<string, any>): Record<string, any> {
  const result: Record<string, any> = {};

  const categoryId = body["categoryId"] ?? body["category_id"];
  if (categoryId !== undefined) {
    const parsed = parseOptionalInt(categoryId);
    if (parsed !== null) result["categoryId"] = parsed;
  }

  const subCategoryId = pickField(body, "subCategoryId", "sub_category_id", "subcategory_id");
  if (subCategoryId !== undefined) {
    result["subCategoryId"] = parseOptionalInt(subCategoryId);
  }

  const title = body["title"];
  if (title !== undefined && title !== null) result["title"] = String(title).trim();

  const description = body["description"];
  if (description !== undefined && description !== null) result["description"] = String(description).trim();

  const condition = body["condition"];
  if (condition !== undefined && condition !== null) {
    const c = String(condition).toLowerCase().trim();
    result["condition"] =
      c === "brand new" || c === "new"
        ? "new"
        : c === "used" || c === "old" || c === "second hand" || c === "pre-owned" || c === "pre owned"
          ? "used"
          : c === "like new" || c === "like_new"
            ? "like_new"
            : c.includes("fair")
              ? "fair"
              : c.includes("used")
                ? "used"
                : "good";
  }

  const priceAmount = body["priceAmount"] ?? body["price_amount"] ?? body["price"];
  if (priceAmount !== undefined) result["priceAmount"] = parseOptionalNum(priceAmount);

  const priceCurrency = body["priceCurrency"] ?? body["price_currency"];
  if (priceCurrency !== undefined && priceCurrency !== null) result["priceCurrency"] = String(priceCurrency).trim();

  const isNegotiable = body["isNegotiable"] ?? body["price_negotiable"];
  if (isNegotiable !== undefined) {
    const b = parseOptionalBool(isNegotiable);
    if (b !== null) result["isNegotiable"] = b;
  }

  const isFixed = body["isFixed"] ?? body["price_fixed"];
  if (isFixed !== undefined) {
    const b = parseOptionalBool(isFixed);
    if (b !== null) result["isFixed"] = b;
  }

  const isFree = body["isFree"] ?? body["price_free"];
  if (isFree !== undefined) {
    const b = parseOptionalBool(isFree);
    if (b !== null) result["isFree"] = b;
  }

  const priceType = body["priceType"] ?? body["price_type"];
  if (priceType !== undefined && priceType !== null) result["priceType"] = String(priceType).trim();

  const additionalFields = body["additionalFields"] ?? body["additional_fields"];
  if (additionalFields !== undefined) {
    if (typeof additionalFields === "string") {
      try {
        result["additionalFields"] = JSON.parse(additionalFields);
      } catch {
        result["additionalFields"] = [];
      }
    } else {
      result["additionalFields"] = additionalFields;
    }
  }

  const contactPersonName = body["contactPersonName"] ?? body["contactName"] ?? body["name"];
  if (contactPersonName !== undefined) result["contactPersonName"] = contactPersonName;

  const email = body["email"];
  if (email !== undefined) result["email"] = email;

  const countryCode = body["countryCode"] ?? body["country_code"];
  if (countryCode !== undefined) result["countryCode"] = countryCode;

  const mobileNumber = body["mobileNumber"] ?? body["mobile_number"] ?? body["phone"];
  if (mobileNumber !== undefined) result["mobileNumber"] = mobileNumber;

  const altCountryCode = pickField(body, "altCountryCode", "alt_country_code");
  if (altCountryCode !== undefined) result["altCountryCode"] = altCountryCode;

  const alternateMobileNumber = pickField(body, "alternateMobileNumber", "second_mobile_number");
  if (alternateMobileNumber !== undefined) result["alternateMobileNumber"] = alternateMobileNumber;

  const locality = body["locality"];
  if (locality !== undefined) result["locality"] = locality;

  const address = body["address"];
  if (address !== undefined) result["address"] = address;

  const pincode = pickField(body, "pincode", "pinCode", "pin_code", "postalCode");
  if (pincode !== undefined) {
    result["pincode"] = pincode !== null && String(pincode).trim() ? String(pincode).trim() : null;
  }

  const cityId = pickField(body, "cityId", "city_id");
  if (cityId !== undefined) result["cityId"] = parseOptionalInt(cityId);

  const hasWebsite = body["hasWebsite"] ?? body["has_website"];
  if (hasWebsite !== undefined && hasWebsite !== null) {
    const b = parseOptionalBool(hasWebsite);
    if (b !== null) result["hasWebsite"] = b;
  }

  const websiteLink = pickField(body, "websiteLink", "website_link");
  if (result["hasWebsite"] === false) {
    result["websiteLink"] = null;
  } else if (websiteLink !== undefined) {
    result["websiteLink"] = websiteLink && String(websiteLink).trim() ? String(websiteLink).trim() : null;
  }

  const videoLink = pickField(body, "videoLink", "video_link");
  if (videoLink !== undefined) result["videoLink"] = videoLink && String(videoLink).trim() ? String(videoLink).trim() : null;

  const socialLinks = pickField(body, "socialLinks", "social_links");
  if (socialLinks !== undefined) result["socialLinks"] = socialLinks;

  const images = body["images"];
  if (images !== undefined) result["images"] = Array.isArray(images) ? images : [];

  const planId = pickField(body, "planId", "plan_id");
  if (planId !== undefined) result["planId"] = parseOptionalInt(planId);

  const seo = body["seo"];
  if (seo !== undefined) result["seo"] = seo;

  const stepCompleted = body["stepCompleted"] ?? body["step_completed"];
  if (stepCompleted !== undefined) {
    const sc = parseOptionalInt(stepCompleted);
    if (sc !== null) result["stepCompleted"] = sc;
  }

  if (body["isSold"] !== undefined) {
    const b = parseOptionalBool(body["isSold"]);
    if (b !== null) result["isSold"] = b;
  }
  if (body["isPublished"] !== undefined) {
    const b = parseOptionalBool(body["isPublished"]);
    if (b !== null) result["isPublished"] = b;
  }
  if (body["isVerified"] !== undefined) {
    const b = parseOptionalBool(body["isVerified"]);
    if (b !== null) result["isVerified"] = b;
  }

  return result;
}

export async function listMarketplace(req: Request, res: Response): Promise<void> {
  const isAdminOrMod = hasAdminRole(req);
  const rawStatus = req.query["status"] ? String(req.query["status"]).toUpperCase() : undefined;
  const requestedStatus = rawStatus && rawStatus !== "ALL" ? rawStatus : undefined;
  const rawMinPrice = req.query["min_price"] ?? req.query["price_min"];
  const rawMaxPrice = req.query["max_price"] ?? req.query["price_max"];
  const query: MarketplaceListingFilterQuery = {
    page: safePositiveInt(req.query["page"]) ?? 1,
    limit: safePositiveInt(req.query["limit"]) ?? 10,
    categoryId: safePositiveInt(req.query["category_id"] ?? req.query["categoryId"]),
    subCategoryId: safePositiveInt(req.query["sub_category_id"] ?? req.query["subCategoryId"]),
    cityId: safePositiveInt(req.query["city_id"] ?? req.query["cityId"]),
    categorySlug: (req.query["category"] ?? req.query["categorySlug"]) as string | undefined,
    citySlug: (req.query["city"] ?? req.query["citySlug"]) as string | undefined,
    condition: req.query["condition"] as string | undefined,
    priceMin: rawMinPrice !== undefined && rawMinPrice !== "" && Number.isFinite(Number(rawMinPrice)) ? Number(rawMinPrice) : undefined,
    priceMax: rawMaxPrice !== undefined && rawMaxPrice !== "" && Number.isFinite(Number(rawMaxPrice)) ? Number(rawMaxPrice) : undefined,
    isFree: req.query["is_free"] !== undefined ? req.query["is_free"] === "true" : undefined,
    isSold: req.query["is_sold"] !== undefined ? req.query["is_sold"] === "true" : undefined,
    isPublished: isAdminOrMod
      ? ((req.query["is_published"] ?? req.query["isPublished"]) !== undefined
          ? String(req.query["is_published"] ?? req.query["isPublished"]) === "true"
          : undefined)
      : true,
    isVerified: req.query["is_verified"] !== undefined ? req.query["is_verified"] === "true" : undefined,
    status: isAdminOrMod ? requestedStatus : "APPROVED",
    search: req.query["search"] as string | undefined,
    includeStatusCounts: isAdminOrMod && String(req.query["includeStatusCounts"] ?? "true") === "true",
    requireMedia: !isAdminOrMod,
    isAdminQuery: isAdminOrMod,
  } as any;

  const data = await marketplaceService.listMarketplace(query);
  sendSuccess(res, data, "Marketplace listings fetched successfully");
}

export async function listAdminMarketplace(req: Request, res: Response): Promise<void> {
  const rawStatus = req.query["status"] ? String(req.query["status"]).toUpperCase() : undefined;
  const requestedStatus = rawStatus && rawStatus !== "ALL" ? rawStatus : undefined;
  const rawViewType = String(req.query["viewType"] ?? "all").toLowerCase();
  const rawDate = String(req.query["dateFilter"] ?? req.query["date"] ?? "").toLowerCase();
  const query: MarketplaceListingFilterQuery = {
    page: req.query["page"] ? Number(req.query["page"]) : 1,
    limit: req.query["limit"] ? Number(req.query["limit"]) : 20,
    status: requestedStatus,
    search: req.query["search"] as string | undefined,
    condition: req.query["condition"] as string | undefined,
    viewType: ["all", "completed", "incomplete", "deleted"].includes(rawViewType) ? rawViewType : "all",
    dateFilter: rawDate === "today" ? "today" : undefined,
    includeStatusCounts: true,
    requireMedia: false,
    isAdminQuery: true,
  } as any;

  const data = await marketplaceService.listMarketplace(query);
  sendSuccess(res, data, "Admin marketplace listings fetched successfully");
}

export async function getApprovedMarketplace(req: Request, res: Response): Promise<void> {
  const page = req.query["page"] ? Number(req.query["page"]) : 1;
  const limit = req.query["limit"] ? Number(req.query["limit"]) : 10;
  const data = await marketplaceService.getApprovedMarketplace(page, limit);
  sendSuccess(res, data, "Approved marketplace listings fetched successfully");
}

export async function getMyMarketplace(req: Request, res: Response): Promise<void> {
  const userId = getRequiredUserId(req);
  const page = safePositiveInt(req.query["page"]) ?? 1;
  const limit = safePositiveInt(req.query["limit"]) ?? 20;

  const data = await marketplaceService.getUserMarketplace(userId, page, limit);
  sendSuccess(res, data, "User marketplace listings fetched successfully");
}

export async function getMarketplaceBySlug(req: Request, res: Response): Promise<void> {
  const slug = req.params["slug"] as string;
  const data = await marketplaceService.getMarketplaceItem(slug);
  assertPublicOrAuthorizedListing(data, req, `Marketplace listing '${slug}' not found`, {
    requireMedia: true,
  });
  sendSuccess(res, data, "Marketplace item fetched successfully");
}

export async function createMarketplaceListing(req: Request, res: Response): Promise<void> {
  const userId = getRequiredUserId(req);
  const payload = stripAdminOnlyListingFields(normalizeMarketplacePayload(req.body), req);

  if (!payload["categoryId"] || !payload["title"] || !payload["description"] || !payload["condition"]) {
    throw new BadRequestError("categoryId, title, description, and condition are required");
  }

  const listing = await marketplaceService.createMarketplace({
    ...payload,
    createdById: userId,
  } as CreateMarketplaceListingInput);

  sendSuccess(res, listing, "Marketplace listing created successfully", 201);
}

export async function updateMarketplaceListing(req: Request, res: Response): Promise<void> {
  const idOrSlug = req.params["slug"] as string;
  const existing = await marketplaceService.getMarketplaceItem(idOrSlug);
  assertOwnerOrAdmin(existing, req, "edit this marketplace listing");
  const payload = stripAdminOnlyListingFields(normalizeMarketplacePayload(req.body), req);

  const listing = await marketplaceService.updateMarketplace(existing.id, payload as UpdateMarketplaceListingInput);
  sendSuccess(res, listing, "Marketplace listing updated successfully");
}

export async function updateMarketplaceStep(req: Request, res: Response): Promise<void> {
  const slug = req.params["slug"] as string;
  const existing = await marketplaceService.getMarketplaceItem(slug);
  assertOwnerOrAdmin(existing, req, "edit this marketplace listing");
  const step = Number(req.params["step"]);
  const payload = stripAdminOnlyListingFields(normalizeMarketplacePayload(req.body), req);

  const listing = await marketplaceService.updateMarketplaceStep(existing.id, step, payload as UpdateMarketplaceListingInput);
  sendSuccess(res, listing, `Step ${step} saved successfully`);
}

export async function updateMarketplaceStatus(req: Request, res: Response): Promise<void> {
  const id = req.params["id"] as string;
  const adminId = req.user?.id;
  const rawStatus = String(req.body.status).toUpperCase();
  const status = (rawStatus === "UNAPPROVED" ? "PENDING" : rawStatus) as "APPROVED" | "REJECTED" | "PENDING";
  const { rejectionReason } = req.body;

  const listing = await marketplaceService.updateMarketplaceStatus(id, status, adminId, rejectionReason);
  sendSuccess(res, listing, `Marketplace listing status updated to ${status}`);
}

export async function markAsSold(req: Request, res: Response): Promise<void> {
  const slug = req.params["slug"] as string;
  const existing = await marketplaceService.getMarketplaceItem(slug);
  assertOwnerOrAdmin(existing, req, "update this marketplace listing");
  const listing = await marketplaceService.markAsSold(existing.id);
  sendSuccess(res, listing, "Marketplace listing marked as sold");
}

export async function publishMarketplace(req: Request, res: Response): Promise<void> {
  const slug = req.params["slug"] as string;
  const existing = await marketplaceService.getMarketplaceItem(slug);
  assertOwnerOrAdmin(existing, req, "publish this marketplace listing");
  if (!hasAdminRole(req) && existing.status !== "APPROVED") {
    throw new ForbiddenError("Only approved marketplace listings can be published.");
  }
  const listing = await marketplaceService.publishMarketplace(existing.id);
  sendSuccess(res, listing, "Marketplace listing published successfully");
}

export async function unpublishMarketplace(req: Request, res: Response): Promise<void> {
  const slug = req.params["slug"] as string;
  const existing = await marketplaceService.getMarketplaceItem(slug);
  assertOwnerOrAdmin(existing, req, "unpublish this marketplace listing");
  const listing = await marketplaceService.unpublishMarketplace(existing.id);
  sendSuccess(res, listing, "Marketplace listing unpublished successfully");
}

export async function deleteMarketplace(req: Request, res: Response): Promise<void> {
  const slug = req.params["slug"] as string;
  const existing = await marketplaceService.getMarketplaceItem(slug);
  assertOwnerOrAdmin(existing, req, "delete this marketplace listing");
  await marketplaceService.deleteMarketplace(existing.id);
  sendSuccess(res, { deleted: true }, "Marketplace listing deleted successfully");
}
