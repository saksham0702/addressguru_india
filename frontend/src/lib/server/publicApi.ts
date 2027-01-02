import { cache } from "react";
import { cookies } from "next/headers";
import { normalizeBusinessRow } from "@/services/business.service";
import type {
  BusinessListing,
  Category,
  JobListing,
  ListingStatus,
  LocationCity,
  MarketplaceListing,
  PropertyListing,
} from "@/types";

export interface ResolvedSeoPage {
  matched: boolean;
  redirectTo?: string;
  httpStatus?: number;
  reason?: string;
  source?: string;
  module?: "business" | "property" | "marketplace" | "job" | string;
  url?: string;
  pattern?: string;
  isLegacy?: boolean;
  isCanonical?: boolean;
  category?: Category;
  city?: LocationCity & { id: string | number | null };
  locality?: string | null;
  limitCount?: number | null;
  filterToken?: string | null;
  filters?: Record<string, any>;
  metaTitle?: string | null;
  metaDescription?: string | null;
  canonicalPath?: string | null;
}

export interface FeatureOption {
  id: number;
  name: string;
  slug: string;
  type: string;
  iconSvg?: string | null;
}

export interface SubCategoryFacet {
  id: number;
  name: string;
  slug: string;
  count: number;
}

export interface OnlyForOption {
  value: string;
  label: string;
  count: number;
}

export interface CategoryFacets {
  hasSeats: boolean;
  hasFoodPrice: boolean;
  hasRoomPrice: boolean;
  hasRoomsJson: boolean;
  hasRoomSharing: boolean;
  roomSharingOptions: string[];
}

export interface CategoryFeaturesPayload {
  facilities: FeatureOption[];
  services: FeatureOption[];
  courses: FeatureOption[];
  paymentModes: FeatureOption[];
  additionalFields: any[];
  subCategories?: SubCategoryFacet[];
  onlyForOptions?: OnlyForOption[];
  facets?: CategoryFacets;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

function getApiBase(): string {
  return (
    process.env.INTERNAL_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "http://localhost:4000/api/v1"
  ).replace(/\/+$/, "");
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  try {
    const store = await cookies();
    const token =
      store.get("accessToken")?.value ||
      store.get("authToken")?.value ||
      store.get("ag_token")?.value ||
      store.get("token")?.value;
    const headers: Record<string, string> = {};
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    const cookieHeader = store
      .getAll()
      .map((c) => `${c.name}=${c.value}`)
      .join("; ");
    if (cookieHeader) {
      headers.Cookie = cookieHeader;
    }
    return headers;
  } catch {
    return {};
  }
}

async function serverGet<T>(
  path: string,
  params?: Record<string, string | number | boolean | undefined | null>,
  options?: { revalidate?: number; skipCookies?: boolean }
): Promise<{ ok: boolean; status: number; data: T | null }> {
  const url = new URL(`${getApiBase()}${path.startsWith("/") ? path : `/${path}`}`);
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "") {
        url.searchParams.set(k, String(v));
      }
    });
  }

  try {
    const headers = options?.skipCookies ? {} : await getAuthHeaders();
    const fetchOpts: RequestInit & { next?: { revalidate: number } } =
      options?.revalidate && options.revalidate > 0
        ? { method: "GET", headers, next: { revalidate: options.revalidate } }
        : { method: "GET", headers, cache: "no-store" };
    const res = await fetch(url.toString(), fetchOpts);
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      return { ok: false, status: res.status, data: null };
    }
    const data =
      json && typeof json === "object" && "success" in json && "data" in json
        ? json.data
        : json;
    return { ok: true, status: res.status, data: (data ?? null) as T | null };
  } catch {
    return { ok: false, status: 500, data: null };
  }
}

function normalizeProperty(item: any): PropertyListing {
  return {
    ...item,
    id: String(item.id),
    city:
      typeof item.city === "object" && item.city !== null
        ? item.city.name || ""
        : item.city || "",
    stateName:
      typeof item.city === "object" && item.city !== null
        ? item.city.stateName || ""
        : item.stateName || "",
    category:
      typeof item.category === "object" && item.category !== null
        ? item.category.name || ""
        : item.category || "",
    categorySlug:
      typeof item.category === "object" && item.category !== null
        ? item.category.slug || ""
        : item.categorySlug || "",
    subCategory:
      typeof item.subCategory === "object" && item.subCategory !== null
        ? item.subCategory.name || ""
        : item.subCategory || "",
    price: Number(item.price ?? item.priceAmount ?? 0) || 0,
    areaSqFt: Number(item.areaSqFt ?? item.areaSize ?? 0) || 0,
    bedrooms: item.bedrooms ?? undefined,
    bathrooms: item.bathrooms ?? undefined,
    images: Array.isArray(item.images) ? item.images.filter(Boolean) : [],
    status: String(item.status || "approved").toLowerCase() as ListingStatus,
  } as PropertyListing;
}

function normalizeMarketplace(item: any): MarketplaceListing {
  return {
    ...item,
    id: String(item.id),
    city:
      typeof item.city === "object" && item.city !== null
        ? item.city.name || ""
        : item.city || "",
    category:
      typeof item.category === "object" && item.category !== null
        ? item.category.name || ""
        : item.category || "",
    subCategory:
      typeof item.subCategory === "object" && item.subCategory !== null
        ? item.subCategory.name || ""
        : item.subCategory || "",
    price: Number(item.price ?? item.priceAmount ?? 0) || 0,
    images: Array.isArray(item.images) ? item.images.filter(Boolean) : [],
    status: String(item.status || "approved").toLowerCase() as ListingStatus,
  };
}

function normalizeCategory(item: any): Category {
  return {
    ...item,
    id: String(item.id),
    image: item.image || item.iconPng || undefined,
    iconPng: item.iconPng || undefined,
    iconSvg: item.iconSvg || undefined,
    type: item.type ? String(item.type).toLowerCase() : "business",
    subCategories: Array.isArray(item.subCategories)
      ? item.subCategories.map((s: any) => ({ ...s, id: String(s.id) }))
      : [],
  };
}

function normalizeCity(item: any): LocationCity {
  return {
    ...item,
    id: String(item.id),
    state:
      typeof item.state === "object" && item.state !== null
        ? item.state.name || ""
        : item.state || item.stateName || "",
  };
}

export async function fetchRecentBusinesses(limit = 10): Promise<BusinessListing[]> {
  const res = await serverGet<any[]>(
    "/businesses/public/recent",
    { limit },
    { revalidate: 60, skipCookies: true }
  );
  if (!res.ok || !Array.isArray(res.data)) return [];
  return res.data.map(normalizeBusinessRow);
}

export async function fetchApprovedProperties(limit = 10): Promise<PropertyListing[]> {
  const res = await serverGet<any>(
    "/properties/public/approved",
    { page: 1, limit },
    { revalidate: 60, skipCookies: true }
  );
  const raw = Array.isArray(res.data?.properties)
    ? res.data.properties
    : Array.isArray(res.data?.listings)
      ? res.data.listings
      : Array.isArray(res.data)
        ? res.data
        : [];
  return raw.map(normalizeProperty);
}

export async function fetchApprovedMarketplace(limit = 10): Promise<MarketplaceListing[]> {
  const res = await serverGet<any>(
    "/marketplace/public/approved",
    { page: 1, limit },
    { revalidate: 60, skipCookies: true }
  );
  const raw = Array.isArray(res.data?.items)
    ? res.data.items
    : Array.isArray(res.data?.listings)
      ? res.data.listings
      : Array.isArray(res.data)
        ? res.data
        : [];
  return raw.map(normalizeMarketplace);
}

export const fetchPublicCategories = cache(async (type?: string): Promise<Category[]> => {
  const res = await serverGet<any[]>(
    "/categories",
    type ? { type } : undefined,
    { revalidate: 300, skipCookies: true }
  );
  if (!res.ok || !Array.isArray(res.data)) return [];
  return res.data.map(normalizeCategory);
});

export const fetchPublicCategoriesSlim = cache(async (type?: string): Promise<Category[]> => {
  const res = await serverGet<any[]>(
    "/categories",
    type ? { type, includeSvg: "false" } : { includeSvg: "false" },
    { revalidate: 300, skipCookies: true }
  );
  if (!res.ok || !Array.isArray(res.data)) return [];
  return res.data.map(normalizeCategory);
});

export const fetchPublicCities = cache(async (): Promise<LocationCity[]> => {
  const res = await serverGet<any[]>("/locations/cities", undefined, {
    revalidate: 300,
    skipCookies: true,
  });
  if (!res.ok || !Array.isArray(res.data)) return [];
  return res.data.map(normalizeCity);
});

export const fetchPublicCitiesSlim = cache(async (limit = 80): Promise<LocationCity[]> => {
  const res = await serverGet<any[]>("/locations/cities", { limit }, {
    revalidate: 300,
    skipCookies: true,
  });
  if (!res.ok || !Array.isArray(res.data)) return [];
  return res.data.map(normalizeCity);
});

export async function fetchPropertiesList(params: {
  category?: string;
  city?: string;
  purpose?: string;
  search?: string;
  priceMin?: number;
  priceMax?: number;
  areaMin?: number;
  areaMax?: number;
  bedrooms?: string;
  sortBy?: string;
  includeCategoryCounts?: boolean;
  page?: number;
  limit?: number;
}): Promise<{
  properties: PropertyListing[];
  pagination: PaginationMeta;
  categoryCounts: Record<string, number>;
}> {
  const limit = params.limit || 12;
  const page = params.page || 1;
  const res = await serverGet<any>(
    "/properties",
    {
      status: "APPROVED",
      isPublished: true,
      category: params.category,
      city: params.city,
      purpose: params.purpose,
      search: params.search,
      priceMin: params.priceMin,
      priceMax: params.priceMax,
      areaMin: params.areaMin,
      areaMax: params.areaMax,
      bedrooms: params.bedrooms,
      sortBy: params.sortBy,
      includeCategoryCounts: params.includeCategoryCounts ? "true" : undefined,
      page,
      limit,
    },
    { skipCookies: true }
  );
  const raw = Array.isArray(res.data?.listings)
    ? res.data.listings
    : Array.isArray(res.data?.properties)
      ? res.data.properties
      : [];
  const p = res.data?.pagination || {};
  const total = Number(p.total ?? raw.length);
  return {
    properties: raw.map(normalizeProperty),
    pagination: {
      total,
      page: Number(p.page ?? page),
      limit: Number(p.limit ?? limit),
      totalPages: Math.max(1, Number(p.totalPages ?? Math.ceil(total / limit))),
    },
    categoryCounts: res.data?.categoryCounts || {},
  };
}

export async function fetchPropertyBySlug(slug: string): Promise<PropertyListing | null> {
  const res = await serverGet<any>(`/properties/${encodeURIComponent(slug)}`);
  if (!res.ok || !res.data) return null;
  return normalizeProperty(res.data);
}

export async function fetchMarketplaceList(params: {
  category?: string;
  city?: string;
  condition?: string;
  search?: string;
  page?: number;
  limit?: number;
}): Promise<{ items: MarketplaceListing[]; pagination: PaginationMeta }> {
  const limit = params.limit || 12;
  const page = params.page || 1;
  const res = await serverGet<any>(
    "/marketplace",
    {
      status: "APPROVED",
      isPublished: true,
      category: params.category,
      city: params.city,
      condition: params.condition,
      search: params.search,
      page,
      limit,
    },
    { skipCookies: true }
  );
  const raw = Array.isArray(res.data?.listings)
    ? res.data.listings
    : Array.isArray(res.data?.items)
      ? res.data.items
      : [];
  const p = res.data?.pagination || {};
  const total = Number(p.total ?? raw.length);
  return {
    items: raw.map(normalizeMarketplace),
    pagination: {
      total,
      page: Number(p.page ?? page),
      limit: Number(p.limit ?? limit),
      totalPages: Math.max(1, Number(p.totalPages ?? Math.ceil(total / limit))),
    },
  };
}

export async function fetchMarketplaceBySlug(slug: string): Promise<MarketplaceListing | null> {
  const res = await serverGet<any>(`/marketplace/${encodeURIComponent(slug)}`);
  if (!res.ok || !res.data) return null;
  return normalizeMarketplace(res.data);
}

export async function fetchMarketplaceMeta(): Promise<{
  dropdowns: Record<string, string[]>;
  categories: Category[];
}> {
  const res = await serverGet<any>("/marketplace/meta", undefined, {
    revalidate: 300,
    skipCookies: true,
  });
  return {
    dropdowns: res.data?.dropdowns || {},
    categories: Array.isArray(res.data?.categories)
      ? res.data.categories.map(normalizeCategory)
      : [],
  };
}

export async function fetchBankMeta(): Promise<any | null> {
  const res = await serverGet<any>("/banks/meta", undefined, {
    revalidate: 300,
    skipCookies: true,
  });
  return res.ok ? res.data : null;
}

function normalizeJob(item: any): JobListing {
  return {
    ...item,
    id: String(item.id),
    title: String(item.title || ""),
    description: String(item.description || ""),
    email: item.email || "",
    countryCode: item.countryCode || "+91",
    jobType: String(item.jobType || "full-time"),
    workMode: item.workMode || "On-site",
    city:
      typeof item.city === "object" && item.city !== null
        ? item.city.name || ""
        : item.city || "",
    category:
      typeof item.category === "object" && item.category !== null
        ? item.category.name || ""
        : item.category || "",
    subCategory:
      typeof item.subCategory === "object" && item.subCategory !== null
        ? item.subCategory.name || ""
        : item.subCategory || "",
    salaryMin: item.salaryMin ?? item.salaryFrom ?? undefined,
    salaryMax: item.salaryMax ?? item.salaryTo ?? undefined,
    salaryPeriod: String(item.salaryPeriod || item.salary_period || "monthly").trim().toLowerCase(),
    companyName: item.companyName || item.contactPersonName || "Employer",
    companyLogo: item.companyLogo || item.company_logo || item.company?.logo || "",
    applicantsCount: Number(item.applicantsCount ?? item.applications ?? item._count?.applications ?? 0) || 0,
    views: Number(item.views ?? 0) || 0,
    status: String(item.status || "approved").toLowerCase() as ListingStatus,
  };
}

export async function fetchJobsList(params: {
  category?: string;
  city?: string;
  search?: string;
  page?: number;
  limit?: number;
}): Promise<{ jobs: JobListing[]; pagination: PaginationMeta }> {
  const limit = params.limit || 20;
  const page = params.page || 1;
  const res = await serverGet<any>(
    "/jobs",
    {
      status: "APPROVED",
      isPublished: true,
      category: params.category,
      city: params.city,
      search: params.search,
      page,
      limit,
    },
    { skipCookies: true }
  );
  const raw = Array.isArray(res.data?.jobs)
    ? res.data.jobs
    : Array.isArray(res.data?.listings)
      ? res.data.listings
      : [];
  const p = res.data?.pagination || {};
  const total = Number(res.data?.total ?? p.total ?? raw.length);
  return {
    jobs: raw.map(normalizeJob),
    pagination: {
      total,
      page: Number(res.data?.page ?? p.page ?? page),
      limit: Number(res.data?.limit ?? p.limit ?? limit),
      totalPages: Math.max(1, Number(res.data?.totalPages ?? p.totalPages ?? Math.ceil(total / limit))),
    },
  };
}

export async function resolveLegacySurl(rawPath: string): Promise<ResolvedSeoPage | null> {
  const res = await serverGet<ResolvedSeoPage>("/surls/resolve", { path: rawPath }, {
    skipCookies: true,
  });
  return res.ok ? res.data : null;
}

export async function fetchCanonicalUrl(
  catSlug: string,
  citySlug: string,
  moduleKey = "business"
): Promise<{
  found: boolean;
  canonicalPath: string | null;
  pattern: string | null;
  isLegacy: boolean;
}> {
  const res = await serverGet<any>(
    "/surls/canonical",
    { cat: catSlug, city: citySlug, module: moduleKey },
    { revalidate: 60, skipCookies: true }
  );
  if (!res.ok || !res.data) {
    return { found: false, canonicalPath: null, pattern: null, isLegacy: false };
  }
  return {
    found: Boolean(res.data.found),
    canonicalPath: res.data.canonicalPath || null,
    pattern: res.data.pattern || null,
    isLegacy: Boolean(res.data.isLegacy),
  };
}

export async function fetchSeoContentLookup(categorySlug: string, citySlug: string): Promise<any | null> {
  const res = await serverGet<any>(
    "/seo-content/lookup",
    { category: categorySlug, city: citySlug },
    { revalidate: 300, skipCookies: true }
  );
  return res.ok ? res.data : null;
}

export const fetchBusinessBySlug = cache(async (slug: string): Promise<{
  listing: BusinessListing | null;
  status: number;
}> => {
  const res = await serverGet<any>(`/businesses/${encodeURIComponent(slug)}`);
  if (!res.ok || !res.data) {
    return { listing: null, status: res.status };
  }
  return { listing: normalizeBusinessRow(res.data), status: res.status };
});

export async function fetchBusinessesList(params: {
  category?: string;
  subCategory?: string;
  city?: string;
  search?: string;
  isVerified?: boolean;
  facilities?: string;
  services?: string;
  courses?: string;
  paymentModes?: string;
  onlyFor?: string;
  foodType?: string;
  minSeats?: number;
  maxRoomPrice?: number;
  roomSharing?: string;
  sort?: string;
  page?: number;
  limit?: number;
}): Promise<{ listings: BusinessListing[]; pagination: PaginationMeta }> {
  const res = await serverGet<any>("/businesses", {
    status: "APPROVED",
    isPublished: true,
    category: params.category,
    subCategory: params.subCategory,
    city: params.city,
    search: params.search,
    isVerified: params.isVerified ? true : undefined,
    facilities: params.facilities,
    services: params.services,
    courses: params.courses,
    paymentModes: params.paymentModes,
    onlyFor: params.onlyFor,
    foodType: params.foodType,
    minSeats: params.minSeats,
    maxRoomPrice: params.maxRoomPrice,
    roomSharing: params.roomSharing,
    sort: params.sort,
    page: params.page || 1,
    limit: params.limit || 20,
  });

  const rawList = Array.isArray(res.data?.listings) ? res.data.listings : [];
  const p = res.data?.pagination || {};
  const limit = Number(p.limit ?? params.limit ?? 20);
  const total = Number(p.total ?? rawList.length);
  return {
    listings: rawList.map(normalizeBusinessRow),
    pagination: {
      total,
      page: Number(p.page ?? params.page ?? 1),
      limit,
      totalPages: Math.max(1, Number(p.totalPages ?? Math.ceil(total / limit))),
    },
  };
}

export async function fetchBusinessesByCategoryAndCity(
  categorySlug: string,
  citySlug: string,
  params: {
    subCategory?: string;
    search?: string;
    ag_verified?: boolean;
    facilities?: string;
    services?: string;
    courses?: string;
    paymentModes?: string;
    onlyFor?: string;
    foodType?: string;
    minSeats?: number;
    maxRoomPrice?: number;
    roomSharing?: string;
    sort_by?: string;
    page?: number;
    limit?: number;
  }
): Promise<{
  category: Category;
  city: LocationCity;
  listings: BusinessListing[];
  pagination: PaginationMeta;
} | null> {
  const res = await serverGet<any>(
    `/businesses/category/${encodeURIComponent(categorySlug)}/city/${encodeURIComponent(citySlug)}`,
    {
      page: params.page || 1,
      limit: params.limit || 20,
      subCategory: params.subCategory,
      search: params.search,
      ag_verified: params.ag_verified ? true : undefined,
      facilities: params.facilities,
      services: params.services,
      courses: params.courses,
      paymentModes: params.paymentModes,
      onlyFor: params.onlyFor,
      foodType: params.foodType,
      minSeats: params.minSeats,
      maxRoomPrice: params.maxRoomPrice,
      roomSharing: params.roomSharing,
      sort_by: params.sort_by,
    }
  );
  if (!res.ok || !res.data?.category || !res.data?.city) return null;

  const rawList = Array.isArray(res.data.listings) ? res.data.listings : [];
  const p = res.data.pagination || {};
  const limit = Number(p.limit ?? params.limit ?? 20);
  const total = Number(p.total ?? rawList.length);

  return {
    category: normalizeCategory(res.data.category),
    city: normalizeCity(res.data.city),
    listings: rawList.map(normalizeBusinessRow),
    pagination: {
      total,
      page: Number(p.page ?? params.page ?? 1),
      limit,
      totalPages: Math.max(1, Number(p.totalPages ?? Math.ceil(total / limit))),
    },
  };
}

export const fetchCategoryFeaturesAndFields = cache(async (
  categorySlug: string
): Promise<CategoryFeaturesPayload> => {
  const res = await serverGet<any>(
    `/businesses/category/slug/${encodeURIComponent(categorySlug)}/fields-and-features`
  );
  if (!res.ok || !res.data) {
    return { facilities: [], services: [], courses: [], paymentModes: [], additionalFields: [] };
  }
  const clean = (arr: any): FeatureOption[] =>
    Array.isArray(arr)
      ? arr
          .filter((x) => x && typeof x === "object" && x.id && x.name)
          .map((x) => ({
            id: Number(x.id),
            name: String(x.name),
            slug: String(x.slug || ""),
            type: String(x.type || ""),
            iconSvg: x.iconSvg || null,
          }))
      : [];
  return {
    facilities: clean(res.data.facilities),
    services: clean(res.data.services),
    courses: clean(res.data.courses),
    paymentModes: clean(res.data.paymentModes),
    additionalFields: Array.isArray(res.data.additionalFields) ? res.data.additionalFields : [],
    subCategories: Array.isArray(res.data.subCategories) ? res.data.subCategories : [],
    onlyForOptions: Array.isArray(res.data.onlyForOptions) ? res.data.onlyForOptions : [],
    facets: res.data.facets || {
      hasSeats: false,
      hasFoodPrice: false,
      hasRoomPrice: false,
      hasRoomsJson: false,
      hasRoomSharing: false,
      roomSharingOptions: [],
    },
  };
});

export interface PublicLiveCounts {
  totalLiveAds: number;
  businesses: number;
  jobs: number;
  properties: number;
  marketplace: number;
}

export const fetchPublicLiveCounts = cache(async (): Promise<PublicLiveCounts | null> => {
  const res = await serverGet<PublicLiveCounts>("/stats/public/live-counts", undefined, {
    revalidate: 300,
    skipCookies: true,
  });
  if (!res.ok || !res.data || typeof res.data.totalLiveAds !== "number") return null;
  return res.data;
});
