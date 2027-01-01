import { prisma } from "../../lib/prisma.js";

export type CanonicalListingModel =
  | "BusinessListing"
  | "Job"
  | "PropertyListing"
  | "MarketplaceListing";

export type CanonicalModuleKey = "business" | "job" | "property" | "marketplace";

export interface ResolvedListing {
  listing: any;
  modelName: CanonicalListingModel;
  moduleKey: CanonicalModuleKey;
  title: string;
  publicPath: string;
}

/**
 * Normalizes singular/plural/model-name route params into a canonical module key.
 * Fixes the legacy `.replace(/s$/, "")` bug that broke "businesses" -> "businesse"
 * and "properties" -> "propertie".
 */
export function normalizeModuleKey(raw: string | null | undefined): CanonicalModuleKey | null {
  const s = String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, "");

  if (!s) return null;
  if (["business", "businesses", "businesslisting", "businesslistings", "biz", "listing", "listings"].includes(s)) {
    return "business";
  }
  if (["job", "jobs", "joblisting", "joblistings"].includes(s)) {
    return "job";
  }
  if (["property", "properties", "propertylisting", "propertylistings", "propertie", "tolet"].includes(s)) {
    return "property";
  }
  if (["marketplace", "market", "marketplacelisting", "marketplacelistings", "product", "products"].includes(s)) {
    return "marketplace";
  }
  return null;
}

export function normalizeListingModel(raw: string | null | undefined): CanonicalListingModel | null {
  const key = normalizeModuleKey(raw);
  if (!key) return null;
  return MODEL_BY_KEY[key];
}

export const MODEL_BY_KEY: Record<CanonicalModuleKey, CanonicalListingModel> = {
  business: "BusinessListing",
  job: "Job",
  property: "PropertyListing",
  marketplace: "MarketplaceListing",
};

export const KEY_BY_MODEL: Record<CanonicalListingModel, CanonicalModuleKey> = {
  BusinessListing: "business",
  Job: "job",
  PropertyListing: "property",
  MarketplaceListing: "marketplace",
};

export function getListingDelegate(modelName: CanonicalListingModel): any {
  if (modelName === "Job") return prisma.jobListing;
  if (modelName === "PropertyListing") return prisma.propertyListing;
  if (modelName === "MarketplaceListing") return prisma.marketplaceListing;
  return prisma.businessListing;
}

export function getListingTitle(listing: any, fallbackSlug = ""): string {
  if (!listing) return fallbackSlug || "Listing";
  return String(listing.businessName || listing.title || fallbackSlug || "Listing").trim();
}

export function getListingPublicPath(modelName: string, slug: string): string {
  const cleanSlug = String(slug || "").trim();
  if (!cleanSlug) return "/";
  const norm = normalizeListingModel(modelName) || "BusinessListing";
  if (norm === "Job") return `/jobs/${cleanSlug}`;
  if (norm === "PropertyListing") return `/properties/${cleanSlug}`;
  if (norm === "MarketplaceListing") return `/marketplace/${cleanSlug}`;
  return `/${cleanSlug}`;
}

export function getListingPrimaryImage(listing: any): string | null {
  if (!listing) return null;
  if (typeof listing.logo === "string" && listing.logo.trim()) return listing.logo.trim();
  if (typeof listing.companyLogo === "string" && listing.companyLogo.trim()) return listing.companyLogo.trim();
  if (typeof listing.photo === "string" && listing.photo.trim()) return listing.photo.trim();
  if (Array.isArray(listing.images)) {
    const first = listing.images.find((v: unknown) => typeof v === "string" && v.trim());
    if (first) return first.trim();
  }
  return null;
}

export function formatMediaAccessUrl(storedValue: string | null | undefined): string | null {
  const val = String(storedValue || "").trim();
  if (!val) return null;
  if (val.startsWith("http://") || val.startsWith("https://") || val.startsWith("/api/v1/media/")) {
    return val;
  }
  if (val.startsWith("claims/") || val.startsWith("jobs/")) {
    return `/api/v1/media/private/${val.replace(/^\/+/, "")}`;
  }
  if (val.startsWith("uploads/")) {
    const rel = val.slice("uploads/".length);
    if (rel.startsWith("claims/") || rel.startsWith("jobs/")) {
      return `/api/v1/media/private/${rel}`;
    }
    return `/api/v1/media/public/${rel}`;
  }
  return val;
}

/**
 * Resolves a listing across all 4 modules by slug OR numeric ID.
 */
export async function resolveListingByType(
  type: string,
  slugOrId: string | number,
  options?: { includePlan?: boolean; includeOwner?: boolean }
): Promise<ResolvedListing | null> {
  const moduleKey = normalizeModuleKey(type);
  if (!moduleKey) return null;

  const modelName = MODEL_BY_KEY[moduleKey];
  const delegate = getListingDelegate(modelName);
  const raw = String(slugOrId ?? "").trim();
  if (!raw) return null;

  const include: Record<string, any> = {};
  if (options?.includePlan) {
    include.plan = true;
  }
  if (options?.includeOwner) {
    include.createdBy = { select: { id: true, name: true, email: true, phone: true } };
  }

  const queryOpts = Object.keys(include).length > 0 ? { include } : {};

  let listing: any = null;
  if (/^\d+$/.test(raw)) {
    listing = await delegate.findFirst({
      where: { id: Number.parseInt(raw, 10), isDeleted: false },
      ...queryOpts,
    });
  }
  if (!listing) {
    listing = await delegate.findFirst({
      where: { slug: raw, isDeleted: false },
      ...queryOpts,
    });
  }

  if (!listing) return null;
  return {
    listing,
    modelName,
    moduleKey,
    title: getListingTitle(listing, raw),
    publicPath: getListingPublicPath(modelName, listing.slug),
  };
}

/**
 * Checks whether a listing is currently on an active paid / admin-assigned plan
 * (unlocks all enquiries/leads without the 7-lead free quota).
 */
export function isListingPaidPlan(listing: any): boolean {
  if (!listing) return false;
  if (Boolean(listing.paid)) return true;
  const planStatus = String(listing.planStatus || "").toUpperCase();
  const paymentStatus = String(listing.paymentStatus || "").toUpperCase();
  const expiry = listing.planExpiryDate ? new Date(listing.planExpiryDate) : null;
  const isExpired = expiry ? expiry.getTime() < Date.now() : false;

  if (planStatus === "ADMIN_ASSIGNED" || planStatus === "ROLE_FREE") return true;
  if (paymentStatus === "PAID" || paymentStatus === "COMPLETED") return !isExpired;

  const plan = listing.plan;
  if (!plan) return false;
  const isFreeSlug =
    plan.slug === "free-plan" ||
    plan.slug === "free" ||
    (typeof plan.name === "string" && /^free\b/i.test(plan.name.trim()));
  if (isFreeSlug) return false;
  return planStatus === "ACTIVE" && !isExpired && Number(plan.price || 0) > 0;
}

export interface ListingSummaryInfo {
  id: number;
  modelName: CanonicalListingModel;
  title: string;
  slug: string;
  publicPath: string;
  image: string | null;
  isClaimed: boolean;
  isPaidPlan: boolean;
  status: string;
  isPublished: boolean;
  owner: { id: number; name: string; email: string | null; phone: string | null } | null;
}

/**
 * Batch-fetches titles, images, paid-plan flags, and owners for a list of
 * polymorphic rows (claims, enquiries, reviews, reports) in at most 4 queries.
 */
export async function batchFetchListingSummaries(
  refs: Array<{ listingId: number; listingModel: string }>
): Promise<Map<string, ListingSummaryInfo>> {
  const byModel: Record<CanonicalListingModel, Set<number>> = {
    BusinessListing: new Set(),
    Job: new Set(),
    PropertyListing: new Set(),
    MarketplaceListing: new Set(),
  };

  for (const ref of refs) {
    const id = Number(ref.listingId);
    if (!Number.isInteger(id) || id <= 0) continue;
    const model = normalizeListingModel(ref.listingModel) || "BusinessListing";
    byModel[model].add(id);
  }

  const map = new Map<string, ListingSummaryInfo>();

  const [bizRows, jobRows, propRows, mktRows] = await Promise.all([
    byModel.BusinessListing.size
      ? prisma.businessListing.findMany({
          where: { id: { in: Array.from(byModel.BusinessListing) } },
          select: {
            id: true,
            businessName: true,
            slug: true,
            logo: true,
            photo: true,
            images: true,
            isClaimed: true,
            paid: true,
            planStatus: true,
            paymentStatus: true,
            planExpiryDate: true,
            status: true,
            isPublished: true,
            plan: { select: { name: true, slug: true, price: true } },
            createdBy: { select: { id: true, name: true, email: true, phone: true } },
          },
        })
      : Promise.resolve([]),
    byModel.Job.size
      ? prisma.jobListing.findMany({
          where: { id: { in: Array.from(byModel.Job) } },
          select: {
            id: true,
            title: true,
            slug: true,
            companyLogo: true,
            images: true,
            isClaimed: true,
            paid: true,
            planStatus: true,
            planExpiryDate: true,
            status: true,
            isPublished: true,
            plan: { select: { name: true, slug: true, price: true } },
            createdBy: { select: { id: true, name: true, email: true, phone: true } },
          },
        })
      : Promise.resolve([]),
    byModel.PropertyListing.size
      ? prisma.propertyListing.findMany({
          where: { id: { in: Array.from(byModel.PropertyListing) } },
          select: {
            id: true,
            title: true,
            slug: true,
            images: true,
            isClaimed: true,
            paid: true,
            planStatus: true,
            paymentStatus: true,
            planExpiryDate: true,
            status: true,
            isPublished: true,
            plan: { select: { name: true, slug: true, price: true } },
            createdBy: { select: { id: true, name: true, email: true, phone: true } },
          },
        })
      : Promise.resolve([]),
    byModel.MarketplaceListing.size
      ? prisma.marketplaceListing.findMany({
          where: { id: { in: Array.from(byModel.MarketplaceListing) } },
          select: {
            id: true,
            title: true,
            slug: true,
            images: true,
            isClaimed: true,
            paid: true,
            planStatus: true,
            planExpiryDate: true,
            status: true,
            isPublished: true,
            plan: { select: { name: true, slug: true, price: true } },
            createdBy: { select: { id: true, name: true, email: true, phone: true } },
          },
        })
      : Promise.resolve([]),
  ]);

  const insert = (modelName: CanonicalListingModel, row: any) => {
    map.set(`${modelName}:${row.id}`, {
      id: row.id,
      modelName,
      title: getListingTitle(row, row.slug),
      slug: row.slug,
      publicPath: getListingPublicPath(modelName, row.slug),
      image: getListingPrimaryImage(row),
      isClaimed: Boolean(row.isClaimed),
      isPaidPlan: isListingPaidPlan(row),
      status: String(row.status || ""),
      isPublished: Boolean(row.isPublished),
      owner: row.createdBy || null,
    });
  };

  for (const r of bizRows) insert("BusinessListing", r);
  for (const r of jobRows) insert("Job", r);
  for (const r of propRows) insert("PropertyListing", r);
  for (const r of mktRows) insert("MarketplaceListing", r);

  return map;
}

/**
 * Recalculates and persists cached `rating` and `reviewCount` on a listing
 * (and updates owner's cached review stats) whenever an approved review changes.
 */
export async function recalculateListingRating(
  listingId: number,
  listingModel: string
): Promise<{ averageRating: number; reviewCount: number }> {
  const canonicalModel = normalizeListingModel(listingModel) || "BusinessListing";
  const agg = await prisma.listingReview.aggregate({
    where: {
      listingId,
      listingModel: canonicalModel,
      status: "approved",
      isDeleted: false,
    },
    _avg: { rating: true },
    _count: { id: true },
  });

  const averageRating = agg._avg.rating ? Number(Number(agg._avg.rating).toFixed(1)) : 0;
  const reviewCount = Number(agg._count.id || 0);

  const delegate = getListingDelegate(canonicalModel);
  const updatedListing = await delegate
    .update({
      where: { id: listingId },
      data: {
        rating: averageRating,
        reviewCount,
      },
      select: { createdById: true },
    })
    .catch(() => null);

  if (updatedListing?.createdById) {
    await recalculateUserReviewStats(Number(updatedListing.createdById)).catch(() => {});
  }

  return { averageRating, reviewCount };
}

export async function recalculateUserReviewStats(userId: number): Promise<void> {
  const [biz, jobs, props, mkt] = await Promise.all([
    prisma.businessListing.findMany({ where: { createdById: userId, isDeleted: false }, select: { id: true } }),
    prisma.jobListing.findMany({ where: { createdById: userId, isDeleted: false }, select: { id: true } }),
    prisma.propertyListing.findMany({ where: { createdById: userId, isDeleted: false }, select: { id: true } }),
    prisma.marketplaceListing.findMany({ where: { createdById: userId, isDeleted: false }, select: { id: true } }),
  ]);

  const orClauses: any[] = [];
  if (biz.length) orClauses.push({ listingModel: "BusinessListing", listingId: { in: biz.map((x) => x.id) } });
  if (jobs.length) orClauses.push({ listingModel: "Job", listingId: { in: jobs.map((x) => x.id) } });
  if (props.length) orClauses.push({ listingModel: "PropertyListing", listingId: { in: props.map((x) => x.id) } });
  if (mkt.length) orClauses.push({ listingModel: "MarketplaceListing", listingId: { in: mkt.map((x) => x.id) } });

  if (!orClauses.length) {
    await prisma.user.update({
      where: { id: userId },
      data: { statsTotalReviews: 0, statsRating: 0 },
    });
    return;
  }

  const agg = await prisma.listingReview.aggregate({
    where: {
      isDeleted: false,
      status: "approved",
      OR: orClauses,
    },
    _avg: { rating: true },
    _count: { id: true },
  });

  await prisma.user.update({
    where: { id: userId },
    data: {
      statsTotalReviews: Number(agg._count.id || 0),
      statsRating: agg._avg.rating ? Number(Number(agg._avg.rating).toFixed(1)) : 0,
    },
  });
}

export async function resolveOwnerListingRefs(userId: number): Promise<Array<{ listingModel: CanonicalListingModel; ids: number[] }>> {
  const [biz, jobs, props, mkt] = await Promise.all([
    prisma.businessListing.findMany({ where: { createdById: userId, isDeleted: false }, select: { id: true } }),
    prisma.jobListing.findMany({ where: { createdById: userId, isDeleted: false }, select: { id: true } }),
    prisma.propertyListing.findMany({ where: { createdById: userId, isDeleted: false }, select: { id: true } }),
    prisma.marketplaceListing.findMany({ where: { createdById: userId, isDeleted: false }, select: { id: true } }),
  ]);

  const out: Array<{ listingModel: CanonicalListingModel; ids: number[] }> = [];
  if (biz.length) out.push({ listingModel: "BusinessListing", ids: biz.map((x) => x.id) });
  if (jobs.length) out.push({ listingModel: "Job", ids: jobs.map((x) => x.id) });
  if (props.length) out.push({ listingModel: "PropertyListing", ids: props.map((x) => x.id) });
  if (mkt.length) out.push({ listingModel: "MarketplaceListing", ids: mkt.map((x) => x.id) });
  return out;
}
