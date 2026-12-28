import type { Request, Response } from "express";
import { propertyService } from "./property.service.js";
import { sendSuccess } from "../../common/utils/response.js";
import { BadRequestError } from "../../common/errors/app-error.js";
import { assertPublicOrAuthorizedListing } from "../../common/utils/plan-access.js";
import type {
  CreatePropertyListingInput,
  UpdatePropertyListingInput,
  PropertyListingFilterQuery,
} from "./property.types.js";

function normalizePropertyPayload(body: Record<string, any>): Record<string, any> {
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

  const title = body["title"];
  if (title !== undefined) result["title"] = String(title).trim();

  const description = body["description"];
  if (description !== undefined) result["description"] = String(description).trim();

  const soldBy = body["soldBy"] ?? body["sold_by"];
  if (soldBy !== undefined) result["soldBy"] = String(soldBy).trim();

  const caeNumber = body["caeNumber"] ?? body["cae_number"];
  if (caeNumber !== undefined) result["caeNumber"] = caeNumber ? String(caeNumber).trim() : null;

  const purpose = body["purpose"];
  if (purpose !== undefined) result["purpose"] = String(purpose).toLowerCase().trim();

  const priceAmount = body["priceAmount"] ?? body["price_amount"];
  if (priceAmount !== undefined) result["priceAmount"] = priceAmount ? Number(priceAmount) : null;

  const priceCurrency = body["priceCurrency"] ?? body["price_currency"];
  if (priceCurrency !== undefined) result["priceCurrency"] = String(priceCurrency).trim();

  const priceNegotiable = body["priceNegotiable"] ?? body["price_negotiable"];
  if (priceNegotiable !== undefined) result["priceNegotiable"] = Boolean(priceNegotiable);

  const pricePeriod = body["pricePeriod"] ?? body["price_period"] ?? body["period"];
  if (pricePeriod !== undefined) result["pricePeriod"] = String(pricePeriod).trim();

  const priceType = body["priceType"] ?? body["price_type"];
  if (priceType !== undefined) result["priceType"] = priceType ? String(priceType).trim() : null;

  const areaSize = body["areaSize"] ?? body["area_size"];
  if (areaSize !== undefined) result["areaSize"] = areaSize ? Number(areaSize) : null;

  const areaUnit = body["areaUnit"] ?? body["area_unit"];
  if (areaUnit !== undefined) result["areaUnit"] = String(areaUnit).trim();

  const floorNumber = body["floorNumber"] ?? body["floor_number"];
  if (floorNumber !== undefined) result["floorNumber"] = floorNumber ? String(floorNumber).trim() : null;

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

  const cityId = body["cityId"] ?? body["city_id"];
  if (cityId !== undefined) result["cityId"] = cityId ? Number(cityId) : null;

  const countryCode = body["countryCode"] ?? body["country_code"];
  if (countryCode !== undefined) result["countryCode"] = countryCode;

  const mobileNumber = body["mobileNumber"] ?? body["mobile_number"] ?? body["phone"];
  if (mobileNumber !== undefined) result["mobileNumber"] = mobileNumber;

  const altCountryCode = body["altCountryCode"] ?? body["alt_country_code"];
  if (altCountryCode !== undefined) result["altCountryCode"] = altCountryCode;

  const alternateMobileNumber = body["alternateMobileNumber"] ?? body["second_mobile_number"];
  if (alternateMobileNumber !== undefined) result["alternateMobileNumber"] = alternateMobileNumber;

  const address = body["address"];
  if (address !== undefined) result["address"] = address;

  const locality = body["locality"];
  if (locality !== undefined) result["locality"] = locality;

  const hasWebsite = body["hasWebsite"] ?? body["has_website"];
  if (hasWebsite !== undefined) {
    result["hasWebsite"] = Boolean(hasWebsite);
  }

  const websiteLink = body["websiteLink"] ?? body["website_link"];
  if (result["hasWebsite"] === false) {
    result["websiteLink"] = null;
  } else if (websiteLink !== undefined) {
    result["websiteLink"] = websiteLink;
  }

  const videoLink = body["videoLink"] ?? body["video_link"];
  if (videoLink !== undefined) result["videoLink"] = videoLink;

  const socialLinks = body["socialLinks"] ?? body["social_links"];
  if (socialLinks !== undefined) result["socialLinks"] = socialLinks;

  const images = body["images"];
  if (images !== undefined) result["images"] = Array.isArray(images) ? images : [];

  const planId = body["planId"] ?? body["plan_id"];
  if (planId !== undefined) result["planId"] = planId ? Number(planId) : null;

  const seo = body["seo"];
  if (seo !== undefined) result["seo"] = seo;

  const stepCompleted = body["stepCompleted"] ?? body["step_completed"];
  if (stepCompleted !== undefined) result["stepCompleted"] = Number(stepCompleted);

  return result;
}

export async function listProperties(req: Request, res: Response): Promise<void> {
  const isAdminOrMod = (req.user?.roles || []).some((r) => r === "ADMIN" || r === "MODERATOR");
  const requestedStatus = req.query["status"] ? String(req.query["status"]).toUpperCase() : undefined;
  const query: PropertyListingFilterQuery = {
    page: req.query["page"] ? Number(req.query["page"]) : 1,
    limit: req.query["limit"] ? Number(req.query["limit"]) : 10,
    categoryId: req.query["category_id"] ? Number(req.query["category_id"]) : undefined,
    subCategoryId: req.query["sub_category_id"] ? Number(req.query["sub_category_id"]) : undefined,
    cityId: req.query["city_id"] ? Number(req.query["city_id"]) : undefined,
    categorySlug: (req.query["category"] ?? req.query["categorySlug"]) as string | undefined,
    citySlug: (req.query["city"] ?? req.query["citySlug"]) as string | undefined,
    status: requestedStatus || (isAdminOrMod ? undefined : "APPROVED"),
    purpose: (req.query["purpose"] ?? req.query["rent_or_sell"]) as string | undefined,
    priceMin: req.query["price_min"] ? Number(req.query["price_min"]) : undefined,
    priceMax: req.query["price_max"] ? Number(req.query["price_max"]) : undefined,
    isPublished:
      (req.query["is_published"] ?? req.query["isPublished"]) !== undefined
        ? String(req.query["is_published"] ?? req.query["isPublished"]) === "true"
        : isAdminOrMod
          ? undefined
          : true,
    isVerified: req.query["is_verified"] !== undefined ? req.query["is_verified"] === "true" : undefined,
    isSold: req.query["is_sold"] !== undefined ? req.query["is_sold"] === "true" : undefined,
    provider: req.query["provider"] as string | undefined,
    search: req.query["search"] as string | undefined,
    includeStatusCounts:
      String(req.query["includeStatusCounts"] ?? "") === "true" || isAdminOrMod,
    requireMedia: !isAdminOrMod,
  } as any;

  const data = await propertyService.listProperties(query);
  sendSuccess(res, data, "Properties fetched successfully");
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
  const userId = (req as any).user?.id || 1;
  const page = req.query["page"] ? Number(req.query["page"]) : 1;
  const limit = req.query["limit"] ? Number(req.query["limit"]) : 20;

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
  const userId = (req as any).user?.id || 1;
  const payload = normalizePropertyPayload(req.body);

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
  const payload = normalizePropertyPayload(req.body);

  const listing = await propertyService.updateProperty(idOrSlug, payload as UpdatePropertyListingInput);
  sendSuccess(res, listing, "Property listing updated successfully");
}

export async function updatePropertyStep(req: Request, res: Response): Promise<void> {
  const slug = req.params["slug"] as string;
  const step = Number(req.params["step"]);
  const payload = normalizePropertyPayload(req.body);

  const listing = await propertyService.updatePropertyStep(slug, step, payload as UpdatePropertyListingInput);
  sendSuccess(res, listing, `Step ${step} saved successfully`);
}

export async function upsertAdditionalFields(req: Request, res: Response): Promise<void> {
  const id = req.params["id"] as string;
  const additionalFields = req.body["additional_fields"] ?? req.body["additionalFields"] ?? [];

  const listing = await propertyService.upsertAdditionalFields(id, additionalFields);
  sendSuccess(res, listing, "Additional fields updated successfully");
}

export async function updatePropertyStatus(req: Request, res: Response): Promise<void> {
  const id = req.params["id"] as string;
  const adminId = (req as any).user?.id || 1;
  const status = String(req.body.status).toUpperCase() as "APPROVED" | "REJECTED" | "PENDING";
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
  const listing = await propertyService.markAsSold(slug);
  sendSuccess(res, listing, "Property marked as sold");
}

export async function publishProperty(req: Request, res: Response): Promise<void> {
  const slug = req.params["slug"] as string;
  const listing = await propertyService.publishProperty(slug);
  sendSuccess(res, listing, "Property published successfully");
}

export async function unpublishProperty(req: Request, res: Response): Promise<void> {
  const slug = req.params["slug"] as string;
  const listing = await propertyService.unpublishProperty(slug);
  sendSuccess(res, listing, "Property unpublished successfully");
}

export async function deleteProperty(req: Request, res: Response): Promise<void> {
  const slug = req.params["slug"] as string;
  await propertyService.deleteProperty(slug);
  sendSuccess(res, { deleted: true }, "Property deleted successfully");
}
