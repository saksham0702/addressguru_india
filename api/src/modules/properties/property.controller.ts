import type { Request, Response } from "express";
import { propertyService } from "./property.service.js";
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
  CreatePropertyListingInput,
  UpdatePropertyListingInput,
  PropertyListingFilterQuery,
} from "./property.types.js";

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

function normalizePropertyPayload(body: Record<string, any>): Record<string, any> {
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

  const soldBy = body["soldBy"] ?? body["sold_by"];
  if (soldBy !== undefined && soldBy !== null) {
    const s = String(soldBy).toLowerCase().trim();
    result["soldBy"] = s.includes("broker") || s.includes("agent")
      ? "broker"
      : s.includes("builder") || s.includes("agency")
        ? "builder"
        : "owner";
  }

  const caeNumber = pickField(body, "caeNumber", "cae_number", "reraId");
  if (caeNumber !== undefined) result["caeNumber"] = caeNumber && String(caeNumber).trim() ? String(caeNumber).trim() : null;

  const purpose = body["purpose"] ?? body["listingType"];
  if (purpose !== undefined && purpose !== null) {
    result["purpose"] = String(purpose).toLowerCase().trim().replace(/^for\s+/, "");
  }

  const priceAmount = body["priceAmount"] ?? body["price_amount"] ?? body["price"];
  if (priceAmount !== undefined) result["priceAmount"] = parseOptionalNum(priceAmount);

  const priceCurrency = body["priceCurrency"] ?? body["price_currency"];
  if (priceCurrency !== undefined && priceCurrency !== null) result["priceCurrency"] = String(priceCurrency).trim();

  const priceNegotiable = body["priceNegotiable"] ?? body["price_negotiable"];
  if (priceNegotiable !== undefined) {
    const b = parseOptionalBool(priceNegotiable);
    if (b !== null) result["priceNegotiable"] = b;
  }

  const pricePeriod = body["pricePeriod"] ?? body["price_period"] ?? body["period"];
  if (pricePeriod !== undefined && pricePeriod !== null) result["pricePeriod"] = String(pricePeriod).trim();

  const priceType = body["priceType"] ?? body["price_type"];
  if (priceType !== undefined) result["priceType"] = priceType && String(priceType).trim() ? String(priceType).trim() : null;

  const areaSize = body["areaSize"] ?? body["area_size"] ?? body["areaSqFt"];
  if (areaSize !== undefined) result["areaSize"] = parseOptionalNum(areaSize);

  const areaUnit = body["areaUnit"] ?? body["area_unit"];
  if (areaUnit !== undefined && areaUnit !== null) result["areaUnit"] = String(areaUnit).trim();

  const floorNumber = body["floorNumber"] ?? body["floor_number"];
  if (floorNumber !== undefined) result["floorNumber"] = floorNumber && String(floorNumber).trim() ? String(floorNumber).trim() : null;

  const payments = body["payments"] ?? body["paymentModes"];
  if (payments !== undefined) {
    result["paymentModes"] = Array.isArray(payments)
      ? payments.map(Number).filter((n) => Number.isInteger(n) && n > 0)
      : [];
  }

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

  const cityId = pickField(body, "cityId", "city_id");
  if (cityId !== undefined) result["cityId"] = parseOptionalInt(cityId);

  const countryCode = pickField(body, "countryCode", "country_code");
  if (countryCode !== undefined) result["countryCode"] = countryCode;

  const mobileNumber = pickField(body, "mobileNumber", "mobile_number", "phone");
  if (mobileNumber !== undefined) result["mobileNumber"] = mobileNumber;

  const altCountryCode = pickField(body, "altCountryCode", "alt_country_code");
  if (altCountryCode !== undefined) result["altCountryCode"] = altCountryCode;

  const alternateMobileNumber = pickField(body, "alternateMobileNumber", "second_mobile_number");
  if (alternateMobileNumber !== undefined) result["alternateMobileNumber"] = alternateMobileNumber;

  const address = body["address"];
  if (address !== undefined) result["address"] = address;

  const locality = body["locality"];
  if (locality !== undefined) result["locality"] = locality;

  const pincode = pickField(body, "pincode", "pinCode", "pin_code", "postalCode");
  if (pincode !== undefined) {
    result["pincode"] = pincode !== null && String(pincode).trim() ? String(pincode).trim() : null;
  }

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

export async function listProperties(req: Request, res: Response): Promise<void> {
  const isAdminOrMod = hasAdminRole(req);
  const rawStatus = req.query["status"] ? String(req.query["status"]).toUpperCase() : undefined;
  const requestedStatus = rawStatus && rawStatus !== "ALL" ? rawStatus : undefined;
  const query: PropertyListingFilterQuery = {
    page: safePositiveInt(req.query["page"]) ?? 1,
    limit: safePositiveInt(req.query["limit"]) ?? 10,
    categoryId: safePositiveInt(req.query["category_id"] ?? req.query["categoryId"]),
    subCategoryId: safePositiveInt(req.query["sub_category_id"] ?? req.query["subCategoryId"]),
    cityId: safePositiveInt(req.query["city_id"] ?? req.query["cityId"]),
    categorySlug: (req.query["category"] ?? req.query["categorySlug"]) as string | undefined,
    citySlug: (req.query["city"] ?? req.query["citySlug"]) as string | undefined,
    status: isAdminOrMod ? requestedStatus : "APPROVED",
    purpose: (req.query["purpose"] ?? req.query["rent_or_sell"] ?? req.query["listingType"]) as string | undefined,
    priceMin: req.query["price_min"] !== undefined && req.query["price_min"] !== "" && Number.isFinite(Number(req.query["price_min"])) ? Number(req.query["price_min"]) : req.query["priceMin"] !== undefined && req.query["priceMin"] !== "" && Number.isFinite(Number(req.query["priceMin"])) ? Number(req.query["priceMin"]) : undefined,
    priceMax: req.query["price_max"] !== undefined && req.query["price_max"] !== "" && Number.isFinite(Number(req.query["price_max"])) ? Number(req.query["price_max"]) : req.query["priceMax"] !== undefined && req.query["priceMax"] !== "" && Number.isFinite(Number(req.query["priceMax"])) ? Number(req.query["priceMax"]) : undefined,
    areaMin: req.query["areaMin"] !== undefined && req.query["areaMin"] !== "" && Number.isFinite(Number(req.query["areaMin"])) ? Number(req.query["areaMin"]) : undefined,
    areaMax: req.query["areaMax"] !== undefined && req.query["areaMax"] !== "" && Number.isFinite(Number(req.query["areaMax"])) ? Number(req.query["areaMax"]) : undefined,
    bedrooms: typeof req.query["bedrooms"] === "string" && req.query["bedrooms"].trim() ? req.query["bedrooms"].trim() : undefined,
    sortBy: typeof req.query["sortBy"] === "string" ? req.query["sortBy"].trim() : typeof req.query["sort"] === "string" ? req.query["sort"].trim() : undefined,
    includeCategoryCounts: String(req.query["includeCategoryCounts"] ?? "false") === "true",
    isPublished: isAdminOrMod
      ? ((req.query["is_published"] ?? req.query["isPublished"]) !== undefined
          ? String(req.query["is_published"] ?? req.query["isPublished"]) === "true"
          : undefined)
      : true,
    isVerified: req.query["is_verified"] !== undefined ? req.query["is_verified"] === "true" : undefined,
    isSold: req.query["is_sold"] !== undefined ? req.query["is_sold"] === "true" : undefined,
    provider: req.query["provider"] as string | undefined,
    search: req.query["search"] as string | undefined,
    includeStatusCounts: isAdminOrMod && String(req.query["includeStatusCounts"] ?? "true") === "true",
    requireMedia: !isAdminOrMod,
    isAdminQuery: isAdminOrMod,
  } as any;

  const data = await propertyService.listProperties(query);
  sendSuccess(res, data, "Properties fetched successfully");
}

export async function listAdminProperties(req: Request, res: Response): Promise<void> {
  const rawStatus = req.query["status"] ? String(req.query["status"]).toUpperCase() : undefined;
  const requestedStatus = rawStatus && rawStatus !== "ALL" ? rawStatus : undefined;
  const rawViewType = String(req.query["viewType"] ?? "all").toLowerCase();
  const rawDate = String(req.query["dateFilter"] ?? req.query["date"] ?? "").toLowerCase();
  const query: PropertyListingFilterQuery = {
    page: req.query["page"] ? Number(req.query["page"]) : 1,
    limit: req.query["limit"] ? Number(req.query["limit"]) : 20,
    status: requestedStatus,
    search: req.query["search"] as string | undefined,
    purpose: (req.query["purpose"] ?? req.query["rent_or_sell"]) as string | undefined,
    viewType: ["all", "completed", "incomplete", "deleted"].includes(rawViewType) ? rawViewType : "all",
    dateFilter: rawDate === "today" ? "today" : undefined,
    includeStatusCounts: true,
    requireMedia: false,
    isAdminQuery: true,
  } as any;

  const data = await propertyService.listProperties(query);
  sendSuccess(res, data, "Admin properties fetched successfully");
}

export async function getApprovedProperties(req: Request, res: Response): Promise<void> {
  const page = req.query["page"] ? Number(req.query["page"]) : 1;
  const limit = req.query["limit"] ? Number(req.query["limit"]) : 10;
  const data = await propertyService.getApprovedProperties(page, limit);
  sendSuccess(res, data, "Approved properties fetched successfully");
}

export async function getAdminCompletedProperties(req: Request, res: Response): Promise<void> {
  const page = req.query["page"] ? Number(req.query["page"]) : 1;
  const limit = req.query["limit"] ? Number(req.query["limit"]) : 10;
  const status = req.query["status"] as string | undefined;
  const data = await propertyService.getAdminCompletedProperties(page, limit, status);
  sendSuccess(res, data, "Admin completed properties fetched successfully");
}

export async function getMyProperties(req: Request, res: Response): Promise<void> {
  const userId = getRequiredUserId(req);
  const page = safePositiveInt(req.query["page"]) ?? 1;
  const limit = safePositiveInt(req.query["limit"]) ?? 20;

  const data = await propertyService.getUserProperties(userId, page, limit);
  sendSuccess(res, data, "User properties fetched successfully");
}

export async function getPropertyBySlug(req: Request, res: Response): Promise<void> {
  const slug = req.params["slug"] as string;
  const data = await propertyService.getProperty(slug);
  assertPublicOrAuthorizedListing(data, req, `Property listing '${slug}' not found`, {
    requireMedia: true,
  });
  sendSuccess(res, data, "Property listing fetched successfully");
}

export async function createPropertyListing(req: Request, res: Response): Promise<void> {
  const userId = getRequiredUserId(req);
  const payload = stripAdminOnlyListingFields(normalizePropertyPayload(req.body), req);

  if (!payload["categoryId"] || !payload["title"] || !payload["description"]) {
    throw new BadRequestError("categoryId, title, and description are required");
  }

  const listing = await propertyService.createProperty({
    ...payload,
    createdById: userId,
  } as CreatePropertyListingInput);

  sendSuccess(res, listing, "Property listing created successfully", 201);
}

export async function updatePropertyListing(req: Request, res: Response): Promise<void> {
  const idOrSlug = req.params["slug"] as string;
  const existing = await propertyService.getProperty(idOrSlug);
  assertOwnerOrAdmin(existing, req, "edit this property listing");
  const payload = stripAdminOnlyListingFields(normalizePropertyPayload(req.body), req);

  const listing = await propertyService.updateProperty(existing.id, payload as UpdatePropertyListingInput);
  sendSuccess(res, listing, "Property listing updated successfully");
}

export async function updatePropertyStep(req: Request, res: Response): Promise<void> {
  const slug = req.params["slug"] as string;
  const existing = await propertyService.getProperty(slug);
  assertOwnerOrAdmin(existing, req, "edit this property listing");
  const step = Number(req.params["step"]);
  const payload = stripAdminOnlyListingFields(normalizePropertyPayload(req.body), req);

  const listing = await propertyService.updatePropertyStep(existing.id, step, payload as UpdatePropertyListingInput);
  sendSuccess(res, listing, `Step ${step} saved successfully`);
}

export async function upsertAdditionalFields(req: Request, res: Response): Promise<void> {
  const id = req.params["id"] as string;
  const existing = await propertyService.getProperty(id);
  assertOwnerOrAdmin(existing, req, "edit this property listing");
  const additionalFields = req.body["additional_fields"] ?? req.body["additionalFields"] ?? {};

  const listing = await propertyService.upsertAdditionalFields(existing.id, additionalFields);
  sendSuccess(res, listing, "Additional fields updated successfully");
}

export async function updatePropertyStatus(req: Request, res: Response): Promise<void> {
  const id = req.params["id"] as string;
  const adminId = req.user?.id;
  const rawStatus = String(req.body.status).toUpperCase();
  const status = (rawStatus === "UNAPPROVED" ? "PENDING" : rawStatus) as "APPROVED" | "REJECTED" | "PENDING";
  const { rejectionReason, adminNote } = req.body;

  const listing = await propertyService.updatePropertyStatus(id, status, adminId, rejectionReason, adminNote);
  sendSuccess(res, listing, `Property status updated to ${status}`);
}

export async function updateLeadStatus(req: Request, res: Response): Promise<void> {
  const id = req.params["id"] as string;
  const leadStatus = String(req.body.leadStatus ?? req.body.lead_status).toUpperCase() as "HOT" | "WARM" | "COLD" | "NEW";

  const listing = await propertyService.updateLeadStatus(id, leadStatus);
  sendSuccess(res, listing, `Lead status updated to ${leadStatus}`);
}

export async function markAsSold(req: Request, res: Response): Promise<void> {
  const slug = req.params["slug"] as string;
  const existing = await propertyService.getProperty(slug);
  assertOwnerOrAdmin(existing, req, "update this property listing");
  const listing = await propertyService.markAsSold(existing.id);
  sendSuccess(res, listing, "Property marked as sold");
}

export async function publishProperty(req: Request, res: Response): Promise<void> {
  const slug = req.params["slug"] as string;
  const existing = await propertyService.getProperty(slug);
  assertOwnerOrAdmin(existing, req, "publish this property listing");
  if (!hasAdminRole(req) && existing.status !== "APPROVED") {
    throw new ForbiddenError("Only approved properties can be published.");
  }
  const listing = await propertyService.publishProperty(existing.id);
  sendSuccess(res, listing, "Property published successfully");
}

export async function unpublishProperty(req: Request, res: Response): Promise<void> {
  const slug = req.params["slug"] as string;
  const existing = await propertyService.getProperty(slug);
  assertOwnerOrAdmin(existing, req, "unpublish this property listing");
  const listing = await propertyService.unpublishProperty(existing.id);
  sendSuccess(res, listing, "Property unpublished successfully");
}

export async function deleteProperty(req: Request, res: Response): Promise<void> {
  const slug = req.params["slug"] as string;
  const existing = await propertyService.getProperty(slug);
  assertOwnerOrAdmin(existing, req, "delete this property listing");
  await propertyService.deleteProperty(existing.id);
  sendSuccess(res, { deleted: true }, "Property deleted successfully");
}
