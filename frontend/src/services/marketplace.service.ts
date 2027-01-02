import { ENV } from "@/config/env";
import { apiClient } from "@/lib/http/apiClient";
import { ListingStatus, MarketplaceListing } from "@/types";
import { normalizeCreatedBy } from "@/lib/listingRoles";
import { MOCK_MARKETPLACE } from "@/data/mock";

let marketStore: MarketplaceListing[] = [...MOCK_MARKETPLACE];

export interface GetMarketplaceParams {
  search?: string;
  city?: string;
  category?: string;
  condition?: string;
  status?: string;
  isPublished?: boolean;
  viewType?: "all" | "completed" | "incomplete" | "deleted";
  dateFilter?: "all" | "today";
  page?: number;
  limit?: number;
}

function normalizeMarketplaceRow(item: any): MarketplaceListing {
  const rawCond = String(item.condition || "good").toLowerCase();
  const condition: MarketplaceListing["condition"] =
    rawCond === "new" || rawCond === "brand new"
      ? "Brand New"
      : rawCond === "like_new" || rawCond === "like new"
        ? "Like New"
        : rawCond === "fair" || rawCond.includes("fair")
          ? "Used - Fair"
          : "Used - Good";
  return {
    ...item,
    id: String(item.id),
    condition,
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
    contactName: item.contactName || item.contactPersonName || "",
    phone: item.phone || item.mobileNumber || "",
    locality: item.locality || "",
    address: item.address || "",
    pincode: item.pincode || "",
    title: String(item.title || ""),
    description: String(item.description || ""),
    email: item.email || "",
    countryCode: item.countryCode || "+91",
    views: Number(item.views ?? 0) || 0,
    callsCount: Number(item.callsCount ?? item.callCount ?? 0) || 0,
    whatsappCount: Number(item.whatsappCount ?? 0) || 0,
    enquiriesCount: Number(item.enquiriesCount ?? item.enquiryCount ?? 0) || 0,
    websiteVisitsCount: Number(item.websiteVisitsCount ?? item.websiteVisitCount ?? 0) || 0,
    rating: Number(item.rating ?? 0) || 0,
    reviewCount: Number(item.reviewCount ?? 0) || 0,
    isClaimed: Boolean(item.isClaimed),
    images: Array.isArray(item.images) ? item.images.filter(Boolean) : [],
    createdBy: normalizeCreatedBy(item.createdBy),
    status: String(item.status || "pending").toLowerCase() as ListingStatus,
  };
}

export const marketplaceService = {
  async getItems(params: GetMarketplaceParams = {}) {
    if (!ENV.USE_MOCK_DATA) {
      const raw = await apiClient.get<any>("/marketplace", params as Record<string, string | number>);
      const rawList = Array.isArray(raw?.items)
        ? raw.items
        : Array.isArray(raw?.listings)
          ? raw.listings
          : [];
      const list: MarketplaceListing[] = rawList.map(normalizeMarketplaceRow);
      return {
        items: list,
        total: Number(raw?.total ?? raw?.pagination?.total ?? list.length),
        page: Number(raw?.page ?? raw?.pagination?.page ?? 1),
        limit: Number(raw?.limit ?? raw?.pagination?.limit ?? (params.limit || 20)),
        totalPages: Number(raw?.totalPages ?? raw?.pagination?.totalPages ?? 1),
      };
    }

    const {
      search = "",
      city = "",
      category = "all",
      condition = "all",
      status = "all",
      page = 1,
      limit = 20,
    } = params;

    let filtered = [...marketStore];

    if (status && status !== "all") {
      filtered = filtered.filter((m) => m.status === status);
    }
    if (category && category !== "all") {
      filtered = filtered.filter((m) =>
        m.category.toLowerCase().includes(category.toLowerCase())
      );
    }
    if (condition && condition !== "all") {
      filtered = filtered.filter(
        (m) => m.condition.toLowerCase() === condition.toLowerCase()
      );
    }
    if (city && city !== "all" && city !== "india") {
      filtered = filtered.filter((m) => m.city.toLowerCase().includes(city.toLowerCase()));
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      filtered = filtered.filter(
        (m) =>
          m.title.toLowerCase().includes(q) ||
          m.description.toLowerCase().includes(q) ||
          m.city.toLowerCase().includes(q)
      );
    }

    const total = filtered.length;
    const startIndex = (page - 1) * limit;
    const paginated = filtered.slice(startIndex, startIndex + limit);

    return {
      items: paginated,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  },

  async getItemBySlug(slug: string, forEdit = false): Promise<MarketplaceListing | null> {
    if (!ENV.USE_MOCK_DATA) {
      const raw = await apiClient.get<any>(
        `/marketplace/${slug}`,
        forEdit ? { forEdit: true } : undefined
      );
      return raw ? normalizeMarketplaceRow(raw) : null;
    }
    const found = marketStore.find(
      (m) => m.slug.toLowerCase() === slug.toLowerCase() || m.id === slug
    );
    return found ? { ...found } : null;
  },

  async createItem(data: Partial<MarketplaceListing>): Promise<MarketplaceListing> {
    if (!ENV.USE_MOCK_DATA) {
      const created = await apiClient.post<any>("/marketplace", data);
      return normalizeMarketplaceRow(created);
    }
    const baseSlug = (data.title || "product")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    const now = new Date().toISOString();

    const newItem: MarketplaceListing = {
      id: `mkt-${Date.now()}`,
      title: data.title || "Marketplace Product",
      slug: `${baseSlug}-${Date.now().toString().slice(-4)}`,
      category: data.category || "Electronics & Appliances",
      price: data.price || 0,
      currency: "INR",
      condition: data.condition || "Used - Good",
      city: data.city || "Mumbai",
      locality: data.locality || "",
      description: data.description || "",
      images:
        data.images && data.images.length > 0 ? data.images : ["/assets/marketPlace.png"],
      status: "approved",
      contactName: data.contactName || "Verified Seller",
      countryCode: data.countryCode || "+91",
      phone: data.phone || "",
      email: data.email || "",
      views: 1,
      isVerified: true,
      createdAt: now,
      updatedAt: now,
      ...data,
    };
    marketStore = [newItem, ...marketStore];
    return newItem;
  },

  async getMyItems(page = 1, limit = 50, userId?: string) {
    if (!ENV.USE_MOCK_DATA) {
      const raw = await apiClient.get<any>("/marketplace/user/me", { page, limit });
      const rawList = Array.isArray(raw?.items)
        ? raw.items
        : Array.isArray(raw?.listings)
          ? raw.listings
          : [];
      const list: MarketplaceListing[] = rawList.map(normalizeMarketplaceRow);
      return {
        items: list,
        total: Number(raw?.total ?? raw?.pagination?.total ?? list.length),
      };
    }
    const mine = userId
      ? marketStore.filter((m) => !m.createdById || m.createdById === userId)
      : [...marketStore];
    return { items: mine, total: mine.length };
  },

  async getAdminItems(params: GetMarketplaceParams = {}) {
    if (!ENV.USE_MOCK_DATA) {
      const raw = await apiClient.get<any>("/marketplace/admin", {
        ...params,
        limit: params.limit ?? 20,
      } as Record<string, string | number | boolean | undefined>);
      const rawList = Array.isArray(raw?.items)
        ? raw.items
        : Array.isArray(raw?.listings)
          ? raw.listings
          : [];
      const list: MarketplaceListing[] = rawList.map(normalizeMarketplaceRow);
      return {
        items: list,
        total: Number(raw?.total ?? raw?.pagination?.total ?? list.length),
        page: Number(raw?.pagination?.page ?? params.page ?? 1),
        limit: Number(raw?.pagination?.limit ?? params.limit ?? 20),
        totalPages: Number(raw?.pagination?.totalPages ?? 1),
        totalAll: Number(raw?.totalAll ?? raw?.pagination?.total ?? list.length),
        incompleteCount: Number(raw?.incompleteCount ?? 0),
        deletedCount: Number(raw?.deletedCount ?? 0),
        todayCount: Number(raw?.todayCount ?? 0),
        statusCounts: raw?.statusCounts ?? {
          pending: 0,
          approved: 0,
          rejected: 0,
        },
      };
    }
    const res = await this.getItems(params);
    return {
      ...res,
      totalAll: res.total,
      incompleteCount: 0,
      deletedCount: 0,
      todayCount: 0,
      statusCounts: { pending: 0, approved: 0, rejected: 0 },
    };
  },

  async updateItem(id: string, updates: Partial<MarketplaceListing>): Promise<MarketplaceListing | null> {
    if (!ENV.USE_MOCK_DATA) {
      const updated = await apiClient.put<any>(`/marketplace/${id}`, updates);
      return updated ? normalizeMarketplaceRow(updated) : null;
    }
    const idx = marketStore.findIndex((m) => m.id === id);
    if (idx === -1) return null;
    marketStore[idx] = { ...marketStore[idx], ...updates, updatedAt: new Date().toISOString() };
    return marketStore[idx];
  },

  async saveItemStep(
    idOrSlug: string,
    step: number,
    payload: Record<string, unknown>
  ): Promise<MarketplaceListing | null> {
    if (!ENV.USE_MOCK_DATA) {
      const updated = await apiClient.put<any>(`/marketplace/${idOrSlug}/step/${step}`, payload);
      return updated ? normalizeMarketplaceRow(updated) : null;
    }
    return this.updateItem(idOrSlug, payload as Partial<MarketplaceListing>);
  },

  async updateItemStatus(
    id: string,
    status: ListingStatus,
    rejectionReason?: string
  ): Promise<boolean> {
    if (!ENV.USE_MOCK_DATA) {
      await apiClient.patch(`/marketplace/${id}/status`, {
        status,
        ...(rejectionReason ? { rejectionReason } : {}),
      });
      return true;
    }
    const item = marketStore.find((m) => m.id === id);
    if (!item) return false;
    item.status = status;
    item.updatedAt = new Date().toISOString();
    return true;
  },

  async deleteItem(id: string): Promise<boolean> {
    if (!ENV.USE_MOCK_DATA) {
      await apiClient.delete(`/marketplace/${id}`);
      return true;
    }
    marketStore = marketStore.filter((m) => m.id !== id);
    return true;
  },
};
