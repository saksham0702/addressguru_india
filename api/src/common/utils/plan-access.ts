import type { Request } from "express";
import { NotFoundError } from "../errors/app-error.js";

export interface PlanAccessResult {
  websiteAllowed: boolean;
  socialAllowed: boolean;
  videoAllowed: boolean;
  leadFormAllowed: boolean;
  isActivePaidPlan: boolean;
}

export const BUSINESS_HAS_MEDIA_WHERE = {
  OR: [
    { AND: [{ logo: { not: null } }, { logo: { not: "" } }] },
    { AND: [{ photo: { not: null } }, { photo: { not: "" } }] },
    { images: { isEmpty: false } },
  ],
};

export const HAS_IMAGES_WHERE = {
  images: { isEmpty: false },
};

export const JOB_HAS_MEDIA_WHERE = {
  OR: [
    { AND: [{ companyLogo: { not: null } }, { companyLogo: { not: "" } }] },
    { images: { isEmpty: false } },
  ],
};

// Mutually exclusive Completed / Incomplete predicates (step count + required fields + media).
// Explicit positive conjunctions avoid SQL 3-valued NULL traps in NOT(...).
export const BUSINESS_INCOMPLETE_WHERE = {
  OR: [
    { stepCompleted: { lt: 4 } },
    { businessName: "" },
    { businessAddress: "" },
    { description: "" },
    { mobileNumber: null },
    { mobileNumber: "" },
    {
      AND: [
        { OR: [{ logo: null }, { logo: "" }] },
        { OR: [{ photo: null }, { photo: "" }] },
        { images: { isEmpty: true } },
      ],
    },
  ],
};

export const BUSINESS_COMPLETED_WHERE = {
  AND: [
    { stepCompleted: { gte: 4 } },
    { businessName: { not: "" } },
    { businessAddress: { not: "" } },
    { description: { not: "" } },
    { mobileNumber: { not: null } },
    { mobileNumber: { not: "" } },
    BUSINESS_HAS_MEDIA_WHERE,
  ],
};

export const JOB_INCOMPLETE_WHERE = {
  OR: [
    { stepCompleted: { lt: 3 } },
    { title: "" },
    { description: null },
    { description: "" },
    { companyName: null },
    { companyName: "" },
    { mobileNumber: null },
    { mobileNumber: "" },
    {
      AND: [
        { OR: [{ companyLogo: null }, { companyLogo: "" }] },
        { images: { isEmpty: true } },
      ],
    },
  ],
};

export const JOB_COMPLETED_WHERE = {
  AND: [
    { stepCompleted: { gte: 3 } },
    { title: { not: "" } },
    { description: { not: null } },
    { description: { not: "" } },
    { companyName: { not: null } },
    { companyName: { not: "" } },
    { mobileNumber: { not: null } },
    { mobileNumber: { not: "" } },
    JOB_HAS_MEDIA_WHERE,
  ],
};

export const PROPERTY_INCOMPLETE_WHERE = {
  OR: [
    { stepCompleted: { lt: 4 } },
    { title: "" },
    { description: "" },
    { address: null },
    { address: "" },
    { mobileNumber: null },
    { mobileNumber: "" },
    { images: { isEmpty: true } },
  ],
};

export const PROPERTY_COMPLETED_WHERE = {
  AND: [
    { stepCompleted: { gte: 4 } },
    { title: { not: "" } },
    { description: { not: "" } },
    { address: { not: null } },
    { address: { not: "" } },
    { mobileNumber: { not: null } },
    { mobileNumber: { not: "" } },
    HAS_IMAGES_WHERE,
  ],
};

export const MARKETPLACE_INCOMPLETE_WHERE = {
  OR: [
    { stepCompleted: { lt: 4 } },
    { title: "" },
    { description: "" },
    { mobileNumber: null },
    { mobileNumber: "" },
    { images: { isEmpty: true } },
  ],
};

export const MARKETPLACE_COMPLETED_WHERE = {
  AND: [
    { stepCompleted: { gte: 4 } },
    { title: { not: "" } },
    { description: { not: "" } },
    { mobileNumber: { not: null } },
    { mobileNumber: { not: "" } },
    HAS_IMAGES_WHERE,
  ],
};

export function hasListingMedia(listing: {
  logo?: string | null;
  companyLogo?: string | null;
  photo?: string | null;
  images?: unknown;
}): boolean {
  if (typeof listing?.logo === "string" && listing.logo.trim().length > 0) return true;
  if (typeof listing?.companyLogo === "string" && listing.companyLogo.trim().length > 0) return true;
  if (typeof listing?.photo === "string" && listing.photo.trim().length > 0) return true;
  if (
    Array.isArray(listing?.images) &&
    listing.images.some((img) => typeof img === "string" && img.trim().length > 0)
  ) {
    return true;
  }
  return false;
}

/**
 * Shared guard for single-listing public endpoints:
 * - APPROVED listings are publicly visible (optionally requiring image/logo media).
 * - Unapproved listings (PENDING, REJECTED, DRAFT, etc.) return 404 unless
 *   the requester is an ADMIN/MODERATOR or the logged-in listing owner.
 */
export function assertPublicOrAuthorizedListing(
  listing: {
    status?: string;
    createdById?: number | null;
    logo?: string | null;
    companyLogo?: string | null;
    photo?: string | null;
    images?: unknown;
  },
  req: Request,
  notFoundMessage = "Listing not found",
  options?: { requireMedia?: boolean }
): { isAdminOrMod: boolean; isOwner: boolean; isEditMode: boolean } {
  const roles = (req.user?.roles || []).map((r) => String(r || "").toUpperCase());
  const isAdminOrMod = roles.includes("ADMIN") || roles.includes("MODERATOR");
  const isOwner =
    Boolean(req.user?.id) &&
    listing.createdById !== null &&
    listing.createdById !== undefined &&
    Number(listing.createdById) === Number(req.user?.id);
  const isEditMode = req.query["forEdit"] === "true" || req.query["preview"] === "true";

  if (!isAdminOrMod && !isOwner) {
    if (listing.status !== "APPROVED") {
      throw new NotFoundError(notFoundMessage);
    }
    if (options?.requireMedia && !hasListingMedia(listing)) {
      throw new NotFoundError(notFoundMessage);
    }
  }

  return { isAdminOrMod, isOwner, isEditMode };
}

function normalizeToken(val: unknown): string {
  return String(val || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function toBool(val: unknown): boolean {
  if (typeof val === "boolean") return val;
  if (typeof val === "number") return val > 0;
  const s = String(val ?? "").trim().toLowerCase();
  if (!s || s === "false" || s === "0" || s === "no" || s === "none") return false;
  return true;
}

/**
 * Evaluates plan feature flags & active payment/expiry state for a BusinessListing.
 */
export function resolveBusinessPlanAccess(listing: any): PlanAccessResult {
  const plan = listing?.plan;
  const planStatus = String(listing?.planStatus || "").toUpperCase();
  const paymentStatus = String(listing?.paymentStatus || "").toUpperCase();
  const expiry = listing?.planExpiryDate ? new Date(listing.planExpiryDate) : null;
  const isExpired = expiry ? expiry.getTime() < Date.now() : false;

  const isFreeSlug =
    plan?.slug === "free-plan" ||
    plan?.slug === "free" ||
    (typeof plan?.name === "string" && /^free\b/i.test(plan.name.trim()));

  const isPaidStatus =
    planStatus === "ADMIN_ASSIGNED" ||
    planStatus === "ROLE_FREE" ||
    paymentStatus === "PAID" ||
    paymentStatus === "COMPLETED" ||
    Boolean(listing?.paid) ||
    (planStatus === "ACTIVE" && !isExpired);

  const isFreeOrUnpaid =
    !plan ||
    isFreeSlug ||
    planStatus === "EXPIRED" ||
    planStatus === "CANCELLED" ||
    isExpired ||
    (Number(plan.price || 0) <= 0 && !isPaidStatus);

  const flags = (plan?.flags && typeof plan.flags === "object" ? plan.flags : {}) as Record<
    string,
    any
  >;
  const tableFeatures = Array.isArray(plan?.tableFeatures) ? plan.tableFeatures : [];

  const tableAllows = (exactKeys: string[], keywords: string[], fallback: boolean): boolean => {
    const exactSet = new Set(exactKeys.map(normalizeToken));
    const exact = tableFeatures.find((tf: any) => exactSet.has(normalizeToken(tf?.key)));
    if (exact && exact.value !== undefined) return toBool(exact.value);

    const match = tableFeatures.find((tf: any) =>
      keywords.some((kw) =>
        `${tf?.key || ""} ${tf?.label || ""}`.toLowerCase().includes(kw)
      )
    );
    if (!match || match.value === undefined) return fallback;
    return toBool(match.value);
  };

  if (isFreeOrUnpaid) {
    return {
      websiteAllowed: tableAllows(
        ["websiteLinkDisplay"],
        ["website"],
        false
      ) && !isExpired && Boolean(plan) && !isFreeSlug,
      socialAllowed: tableAllows(
        ["socialMediaLinks"],
        ["social"],
        false
      ) && !isExpired && Boolean(plan) && !isFreeSlug,
      videoAllowed: false,
      leadFormAllowed: Boolean(flags["leadEnquiryForm"] ?? true),
      isActivePaidPlan: false,
    };
  }

  return {
    websiteAllowed: tableAllows(
      ["websiteLinkDisplay"],
      ["website"],
      Boolean(flags["websiteLinkAllowed"] ?? true)
    ),
    socialAllowed: tableAllows(
      ["socialMediaLinks"],
      ["social"],
      Boolean(flags["socialMediaLinks"] ?? flags["websiteLinkAllowed"] ?? true)
    ),
    videoAllowed: tableAllows(
      ["videoLinkAllowed"],
      ["video"],
      Boolean(flags["websiteLinkAllowed"] ?? true)
    ),
    leadFormAllowed: tableAllows(
      ["leadEnquiryForm"],
      ["lead", "enquiry"],
      Boolean(flags["leadEnquiryForm"] ?? true)
    ),
    isActivePaidPlan: true,
  };
}

/**
 * Strips gated business fields on public responses when the active plan does not allow them.
 * Preserves all saved fields when bypassPublicPlanGate is true (admin/mod or logged-in owner).
 */
export function applyBusinessPlanGating<T extends Record<string, any>>(
  listing: T,
  { bypassPublicPlanGate = false }: { bypassPublicPlanGate?: boolean } = {}
): T {
  if (!listing) return listing;

  const access = resolveBusinessPlanAccess(listing);
  const gated = { ...listing } as Record<string, any>;

  if (!bypassPublicPlanGate) {
    if (!access.websiteAllowed) {
      gated["websiteLink"] = null;
    }
    if (!access.socialAllowed) {
      gated["socialLinks"] = null;
    }
    if (!access.videoAllowed) {
      gated["videoLink"] = null;
    }
    delete gated["plan"];
    delete gated["createdById"];
  }

  gated["isTrusted"] = access.isActivePaidPlan;
  gated["planAccess"] = bypassPublicPlanGate
    ? {
        websiteAllowed: true,
        socialAllowed: true,
        videoAllowed: true,
        leadFormAllowed: true,
        isActivePaidPlan: access.isActivePaidPlan,
      }
    : access;

  return gated as T;
}
