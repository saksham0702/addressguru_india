import { ENV } from "@/config/env";
import { apiClient } from "@/lib/http/apiClient";
import { ListingStatus, PropertyListing } from "@/types";
import { normalizeCreatedBy } from "@/lib/listingRoles";
import { MOCK_PROPERTIES } from "@/data/mock";

let propertyStore: PropertyListing[] = [...MOCK_PROPERTIES];

export interface GetPropertiesParams {
  search?: string;
  city?: string;
  listingType?: string;
  category?: string;
  subType?: string;
  purpose?: string;
  status?: string;
  isPublished?: boolean;
  viewType?: "all" | "completed" | "incomplete" | "deleted";
  dateFilter?: "all" | "today";
  page?: number;
  limit?: number;
}

function normalizePropertyRow(item: any): PropertyListing {
  const rawPurpose = String(item.purpose || item.listingType || "sale").toLowerCase();
  const listingType: PropertyListing["listingType"] = rawPurpose.includes("rent")
    ? "For Rent"
    : rawPurpose.includes("lease")
      ? "For Lease"
      : "For Sale";
  return {
    ...item,
    id: String(item.id),
    listingType,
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
    areaSqFt: Number(item.areaSqFt ?? item.areaSize ?? 0) || 0,
    areaUnit: item.areaUnit || "Sq. Ft.",
    bedrooms: item.bedrooms ?? undefined,
    bathrooms: item.bathrooms ?? undefined,
    stateName:
      typeof item.city === "object" && item.city !== null
        ? item.city.stateName || ""
        : item.stateName || "",
    contactName: item.contactName || item.contactPersonName || "",
    phone: item.phone || item.mobileNumber || "",
    locality: item.locality || "",
    address: item.address || "",
    pincode: item.pincode || "",
    paid: Boolean(item.paid),
    isFeatured: Boolean(item.isFeatured),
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

export const propertyService = {
  async getProperties(params: GetPropertiesParams = {}) {
    if (!ENV.USE_MOCK_DATA) {
      const raw = await apiClient.get<any>("/properties", params as Record<string, string | number>);
      const rawList = Array.isArray(raw?.properties)
        ? raw.properties
        : Array.isArray(raw?.listings)
          ? raw.listings
          : [];
      const list: PropertyListing[] = rawList.map(normalizePropertyRow);
      return {
        properties: list,
        total: Number(raw?.total ?? raw?.pagination?.total ?? list.length),
        page: Number(raw?.page ?? raw?.pagination?.page ?? 1),
        limit: Number(raw?.limit ?? raw?.pagination?.limit ?? (params.limit || 20)),
        totalPages: Number(raw?.totalPages ?? raw?.pagination?.totalPages ?? 1),
        categoryCounts: raw?.categoryCounts || {},
      };
    }

    const {
      search = "",
      city = "",
      listingType = "all",
      category = "all",
      subType = "all",
      status = "all",
      page = 1,
      limit = 20,
    } = params;

    let filtered = [...propertyStore];

    if (status && status !== "all") {
      filtered = filtered.filter((p) => p.status === status);
    }
    if (listingType && listingType !== "all") {
      filtered = filtered.filter((p) =>
        p.listingType.toLowerCase().includes(listingType.toLowerCase())
      );
    }
    if (category && category !== "all") {
      filtered = filtered.filter((p) => p.category.toLowerCase() === category.toLowerCase());
    }
    if (subType && subType !== "all") {
      filtered = filtered.filter(
        (p) => p.propertySubType?.toLowerCase() === subType.toLowerCase()
      );
    }
    if (city && city !== "all" && city !== "india") {
      const normalized = city.replace(/-/g, " ").toLowerCase();
      filtered = filtered.filter((p) => p.city.toLowerCase().includes(normalized));
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      filtered = filtered.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.locality.toLowerCase().includes(q) ||
          p.city.toLowerCase().includes(q)
      );
    }

    const total = filtered.length;
    const startIndex = (page - 1) * limit;
    const paginated = filtered.slice(startIndex, startIndex + limit);

    return {
      properties: paginated,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  },

  async getPropertyBySlug(slug: string, forEdit = false): Promise<PropertyListing | null> {
    if (!ENV.USE_MOCK_DATA) {
      const raw = await apiClient.get<any>(
        `/properties/${slug}`,
        forEdit ? { forEdit: true } : undefined
      );
      return raw ? normalizePropertyRow(raw) : null;
    }
    const found = propertyStore.find(
      (p) => p.slug.toLowerCase() === slug.toLowerCase() || p.id === slug
    );
    return found ? { ...found } : null;
  },

  async createProperty(data: Partial<PropertyListing>): Promise<PropertyListing> {
    if (!ENV.USE_MOCK_DATA) {
      const created = await apiClient.post<any>("/properties", data);
      return normalizePropertyRow(created);
    }
    const baseSlug = (data.title || "new-property")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    const now = new Date().toISOString();

    const newProp: PropertyListing = {
      id: `prop-${Date.now()}`,
      title: data.title || "New Property",
      slug: `${baseSlug}-${Date.now().toString().slice(-4)}`,
      listingType: data.listingType || "For Rent",
      category: data.category || "Residential",
      price: data.price || 0,
      pricePeriod: data.listingType === "For Sale" ? "total" : "monthly",
      currency: "INR",
      areaSqFt: data.areaSqFt || 500,
      city: data.city || "Mumbai",
      locality: data.locality || "Bandra West",
      address: data.address || `${data.locality || ""}, ${data.city || "Mumbai"}`,
      description: data.description || "",
      images:
        data.images && data.images.length > 0 ? data.images : ["/assets/bannerImg.png"],
      status: "approved",
      contactName: data.contactName || "Property Owner",
      countryCode: data.countryCode || "+91",
      phone: data.phone || "",
      email: data.email || "",
      views: 1,
      isVerified: true,
      createdAt: now,
      updatedAt: now,
      ...data,
    };
    propertyStore = [newProp, ...propertyStore];
    return newProp;
  },

  async getMyProperties(page = 1, limit = 50, userId?: string) {
    if (!ENV.USE_MOCK_DATA) {
      const raw = await apiClient.get<any>("/properties/user/me", { page, limit });
      const rawList = Array.isArray(raw?.properties)
        ? raw.properties
        : Array.isArray(raw?.listings)
          ? raw.listings
          : [];
      const list: PropertyListing[] = rawList.map(normalizePropertyRow);
      return {
        properties: list,
        total: Number(raw?.total ?? raw?.pagination?.total ?? list.length),
      };
    }
    const mine = userId
      ? propertyStore.filter((p) => !p.createdById || p.createdById === userId)
      : [...propertyStore];
    return { properties: mine, total: mine.length };
  },

  async getAdminProperties(params: GetPropertiesParams = {}) {
    if (!ENV.USE_MOCK_DATA) {
      const raw = await apiClient.get<any>("/properties/admin", {
        ...params,
        limit: params.limit ?? 20,
      } as Record<string, string | number | boolean | undefined>);
      const rawList = Array.isArray(raw?.properties)
        ? raw.properties
        : Array.isArray(raw?.listings)
          ? raw.listings
          : [];
      const list: PropertyListing[] = rawList.map(normalizePropertyRow);
      return {
        properties: list,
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
    const res = await this.getProperties(params);
    return {
      ...res,
      totalAll: res.total,
      incompleteCount: 0,
      deletedCount: 0,
      todayCount: 0,
      statusCounts: { pending: 0, approved: 0, rejected: 0 },
    };
  },

  async updateProperty(id: string, updates: Partial<PropertyListing>): Promise<PropertyListing | null> {
    if (!ENV.USE_MOCK_DATA) {
      const updated = await apiClient.put<any>(`/properties/${id}`, updates);
      return updated ? normalizePropertyRow(updated) : null;
    }
    const idx = propertyStore.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    propertyStore[idx] = { ...propertyStore[idx], ...updates, updatedAt: new Date().toISOString() };
    return propertyStore[idx];
  },

  async savePropertyStep(
    idOrSlug: string,
    step: number,
    payload: Record<string, unknown>
  ): Promise<PropertyListing | null> {
    if (!ENV.USE_MOCK_DATA) {
      const updated = await apiClient.put<any>(`/properties/${idOrSlug}/step/${step}`, payload);
      return updated ? normalizePropertyRow(updated) : null;
    }
    return this.updateProperty(idOrSlug, payload as Partial<PropertyListing>);
  },

  async updatePropertyStatus(
    id: string,
    status: ListingStatus,
    rejectionReason?: string
  ): Promise<boolean> {
    if (!ENV.USE_MOCK_DATA) {
      await apiClient.patch(`/properties/${id}/status`, {
        status,
        ...(rejectionReason ? { rejectionReason } : {}),
      });
      return true;
    }
    const item = propertyStore.find((p) => p.id === id);
    if (!item) return false;
    item.status = status;
    item.updatedAt = new Date().toISOString();
    return true;
  },

  async deleteProperty(id: string): Promise<boolean> {
    if (!ENV.USE_MOCK_DATA) {
      await apiClient.delete(`/properties/${id}`);
      return true;
    }
    propertyStore = propertyStore.filter((p) => p.id !== id);
    return true;
  },
};
