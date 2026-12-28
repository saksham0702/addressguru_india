import type { Request, Response } from "express";
import { marketplaceService } from "./marketplace.service.js";
import { sendSuccess } from "../../common/utils/response.js";
import { BadRequestError } from "../../common/errors/app-error.js";
import { assertPublicOrAuthorizedListing } from "../../common/utils/plan-access.js";
import type {
  CreateMarketplaceListingInput,
  UpdateMarketplaceListingInput,
  MarketplaceListingFilterQuery,
} from "./marketplace.types.js";

function normalizeMarketplacePayload(body: Record<string, any>): Record<string, any> {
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

  const condition = body["condition"];
  if (condition !== undefined) result["condition"] = String(condition).trim();

  const priceAmount = body["priceAmount"] ?? body["price_amount"];
  if (priceAmount !== undefined) result["priceAmount"] = priceAmount ? Number(priceAmount) : null;

  const priceCurrency = body["priceCurrency"] ?? body["price_currency"];
  if (priceCurrency !== undefined) result["priceCurrency"] = String(priceCurrency).trim();

  const isNegotiable = body["isNegotiable"] ?? body["price_negotiable"];
  if (isNegotiable !== undefined) result["isNegotiable"] = Boolean(isNegotiable);

  const isFixed = body["isFixed"] ?? body["price_fixed"];
  if (isFixed !== undefined) result["isFixed"] = Boolean(isFixed);

  const isFree = body["isFree"] ?? body["price_free"];
  if (isFree !== undefined) result["isFree"] = Boolean(isFree);

  const priceType = body["priceType"] ?? body["price_type"];
  if (priceType !== undefined) result["priceType"] = String(priceType).trim();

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

  const altCountryCode = body["altCountryCode"] ?? body["alt_country_code"];
  if (altCountryCode !== undefined) result["altCountryCode"] = altCountryCode;

  const alternateMobileNumber = body["alternateMobileNumber"] ?? body["second_mobile_number"];
  if (alternateMobileNumber !== undefined) result["alternateMobileNumber"] = alternateMobileNumber;

  const locality = body["locality"];
  if (locality !== undefined) result["locality"] = locality;

  const address = body["address"];
  if (address !== undefined) result["address"] = address;

  const cityId = body["cityId"] ?? body["city_id"];
  if (cityId !== undefined) result["cityId"] = cityId ? Number(cityId) : null;

  const hasWebsite = body["hasWebsite"] ?? body["has_website"];
  if (hasWebsite !== undefined) result["hasWebsite"] = Boolean(hasWebsite);

  const websiteLink = body["websiteLink"] ?? body["website_link"];
  if (websiteLink !== undefined) result["websiteLink"] = websiteLink;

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

export async function listMarketplace(req: Request, res: Response): Promise<void> {
  const isAdminOrMod = (req.user?.roles || []).some((r) => r === "ADMIN" || r === "MODERATOR");
  const requestedStatus = req.query["status"] ? String(req.query["status"]).toUpperCase() : undefined;
  const query: MarketplaceListingFilterQuery = {
    page: req.query["page"] ? Number(req.query["page"]) : 1,
    limit: req.query["limit"] ? Number(req.query["limit"]) : 10,
    categoryId: req.query["category_id"] ? Number(req.query["category_id"]) : undefined,
    subCategoryId: req.query["sub_category_id"] ? Number(req.query["sub_category_id"]) : undefined,
    cityId: req.query["city_id"] ? Number(req.query["city_id"]) : undefined,
    categorySlug: (req.query["category"] ?? req.query["categorySlug"]) as string | undefined,
    citySlug: (req.query["city"] ?? req.query["citySlug"]) as string | undefined,
    condition: req.query["condition"] as string | undefined,
    priceMin: req.query["min_price"] ? Number(req.query["min_price"]) : undefined,
    priceMax: req.query["max_price"] ? Number(req.query["max_price"]) : undefined,
    isFree: req.query["is_free"] !== undefined ? req.query["is_free"] === "true" : undefined,
    isSold: req.query["is_sold"] !== undefined ? req.query["is_sold"] === "true" : undefined,
    isPublished:
      (req.query["is_published"] ?? req.query["isPublished"]) !== undefined
        ? String(req.query["is_published"] ?? req.query["isPublished"]) === "true"
        : isAdminOrMod
          ? undefined
          : true,
    isVerified: req.query["is_verified"] !== undefined ? req.query["is_verified"] === "true" : undefined,
    status: requestedStatus || (isAdminOrMod ? undefined : "APPROVED"),
    search: req.query["search"] as string | undefined,
    includeStatusCounts:
      String(req.query["includeStatusCounts"] ?? "") === "true" || isAdminOrMod,
    requireMedia: !isAdminOrMod,
  } as any;

  const data = await marketplaceService.listMarketplace(query);
  sendSuccess(res, data, "Marketplace listings fetched successfully");
}

export async function getApprovedMarketplace(req: Request, res: Response): Promise<void> {
  const page = req.query["page"] ? Number(req.query["page"]) : 1;
  const limit = req.query["limit"] ? Number(req.query["limit"]) : 10;
  const data = await marketplaceService.getApprovedMarketplace(page, limit);
  sendSuccess(res, data, "Approved marketplace listings fetched successfully");
}

export async function getMyMarketplace(req: Request, res: Response): Promise<void> {
  const userId = (req as any).user?.id || 1;
  const page = req.query["page"] ? Number(req.query["page"]) : 1;
  const limit = req.query["limit"] ? Number(req.query["limit"]) : 20;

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
  const userId = (req as any).user?.id || 1;
  const payload = normalizeMarketplacePayload(req.body);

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
  const payload = normalizeMarketplacePayload(req.body);

  const listing = await marketplaceService.updateMarketplace(idOrSlug, payload as UpdateMarketplaceListingInput);
  sendSuccess(res, listing, "Marketplace listing updated successfully");
}

export async function updateMarketplaceStep(req: Request, res: Response): Promise<void> {
  const slug = req.params["slug"] as string;
  const step = Number(req.params["step"]);
  const payload = normalizeMarketplacePayload(req.body);

  const listing = await marketplaceService.updateMarketplaceStep(slug, step, payload as UpdateMarketplaceListingInput);
  sendSuccess(res, listing, `Step ${step} saved successfully`);
}

export async function updateMarketplaceStatus(req: Request, res: Response): Promise<void> {
  const id = req.params["id"] as string;
  const adminId = (req as any).user?.id || 1;
  const status = String(req.body.status).toUpperCase() as "APPROVED" | "REJECTED" | "PENDING";
  const { rejectionReason } = req.body;

  const listing = await marketplaceService.updateMarketplaceStatus(id, status, adminId, rejectionReason);
  sendSuccess(res, listing, `Marketplace listing status updated to ${status}`);
}

export async function markAsSold(req: Request, res: Response): Promise<void> {
  const slug = req.params["slug"] as string;
  const listing = await marketplaceService.markAsSold(slug);
  sendSuccess(res, listing, "Marketplace listing marked as sold");
}

export async function publishMarketplace(req: Request, res: Response): Promise<void> {
  const slug = req.params["slug"] as string;
  const listing = await marketplaceService.publishMarketplace(slug);
  sendSuccess(res, listing, "Marketplace listing published successfully");
}

export async function unpublishMarketplace(req: Request, res: Response): Promise<void> {
  const slug = req.params["slug"] as string;
  const listing = await marketplaceService.unpublishMarketplace(slug);
  sendSuccess(res, listing, "Marketplace listing unpublished successfully");
}

export async function deleteMarketplace(req: Request, res: Response): Promise<void> {
  const slug = req.params["slug"] as string;
  await marketplaceService.deleteMarketplace(slug);
  sendSuccess(res, { deleted: true }, "Marketplace listing deleted successfully");
}
