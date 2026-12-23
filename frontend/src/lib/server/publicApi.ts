import { cookies } from "next/headers";
import { normalizeBusinessRow } from "@/services/business.service";
import type {
  BusinessListing,
  Category,
  ListingStatus,
  LocationCity,
  MarketplaceListing,
  PropertyListing,
} from "@/types";

export interface FeatureOption {
  id: number;
  name: string;
  slug: string;
  type: string;
  iconSvg?: string | null;
}

export interface CategoryFeaturesPayload {
  facilities: FeatureOption[];
  services: FeatureOption[];
  courses: FeatureOption[];
  paymentModes: FeatureOption[];
  additionalFields: any[];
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
  params?: Record<string, string | number | boolean | undefined | null>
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
    const headers = await getAuthHeaders();
    const res = await fetch(url.toString(), {
      method: "GET",
      headers,
      cache: "no-store",
    });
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
  const res = await serverGet<any[]>("/businesses/public/recent", { limit });
  if (!res.ok || !Array.isArray(res.data)) return [];
  return res.data.map(normalizeBusinessRow);
}

export async function fetchApprovedProperties(limit = 10): Promise<PropertyListing[]> {
  const res = await serverGet<any>("/properties/public/approved", { page: 1, limit });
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
  const res = await serverGet<any>("/marketplace/public/approved", { page: 1, limit });
  const raw = Array.isArray(res.data?.items)
    ? res.data.items
    : Array.isArray(res.data?.listings)
      ? res.data.listings
      : Array.isArray(res.data)
        ? res.data
        : [];
  return raw.map(normalizeMarketplace);
}

export async function fetchPublicCategories(type?: string): Promise<Category[]> {
  const res = await serverGet<any[]>("/categories", type ? { type } : undefined);
  if (!res.ok || !Array.isArray(res.data)) return [];
  return res.data.map(normalizeCategory);
}

export async function fetchPublicCities(): Promise<LocationCity[]> {
  const res = await serverGet<any[]>("/locations/cities");
  if (!res.ok || !Array.isArray(res.data)) return [];
  return res.data.map(normalizeCity);
}

export async function fetchBusinessBySlug(slug: string): Promise<{
  listing: BusinessListing | null;
  status: number;
}> {
  const res = await serverGet<any>(`/businesses/${encodeURIComponent(slug)}`);
  if (!res.ok || !res.data) {
    return { listing: null, status: res.status };
  }
  return { listing: normalizeBusinessRow(res.data), status: res.status };
}

export async function fetchBusinessesList(params: {
  category?: string;
  city?: string;
  search?: string;
  isVerified?: boolean;
  facilities?: string;
  services?: string;
  paymentModes?: string;
  sort?: string;
  page?: number;
  limit?: number;
}): Promise<{ listings: BusinessListing[]; pagination: PaginationMeta }> {
  const res = await serverGet<any>("/businesses", {
    status: "APPROVED",
    isPublished: true,
    category: params.category,
    city: params.city,
    search: params.search,
    isVerified: params.isVerified ? true : undefined,
    facilities: params.facilities,
    services: params.services,
    paymentModes: params.paymentModes,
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
    search?: string;
    ag_verified?: boolean;
    facilities?: string;
    services?: string;
    paymentModes?: string;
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
      search: params.search,
      ag_verified: params.ag_verified ? true : undefined,
      facilities: params.facilities,
      services: params.services,
      paymentModes: params.paymentModes,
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

export async function fetchCategoryFeaturesAndFields(
  categorySlug: string
): Promise<CategoryFeaturesPayload> {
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
  };
}
