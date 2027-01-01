import { ENV } from "@/config/env";
import { apiClient } from "@/lib/http/apiClient";
import { BusinessListing, FollowUpEntry, LeadStatus, ListingStatus } from "@/types";
import { normalizeCreatedBy, resolveLegacyBusinessLogo } from "@/lib/listingRoles";
import { MOCK_BUSINESS_LISTINGS, MOCK_CATEGORIES, MOCK_PLANS } from "@/data/mock";

let businessStore: BusinessListing[] = [...MOCK_BUSINESS_LISTINGS];

export interface GetListingsParams {
  search?: string;
  city?: string;
  category?: string;
  status?: string;
  isPublished?: boolean;
  leadStatus?: string;
  minRating?: number;
  verifiedOnly?: boolean;
  isVerified?: boolean;
  facilities?: Array<string | number>;
  services?: Array<string | number>;
  courses?: Array<string | number>;
  paymentModes?: Array<string | number>;
  sort?: "newest" | "oldest" | "popular" | "rating";
  sortBy?: "updatedAt" | "createdAt" | "rating" | "views";
  order?: "asc" | "desc";
  page?: number;
  limit?: number;
}

export interface ListingsResponse {
  listings: BusinessListing[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  statusCounts: { all: number; approved: number; pending: number; rejected: number };
}

function toCleanStringArray(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .map((entry) => {
      if (typeof entry === "string") return entry.trim();
      if (entry && typeof entry === "object") {
        const obj = entry as Record<string, unknown>;
        return String(obj.name || obj.label || obj.title || "").trim();
      }
      return "";
    })
    .filter((s) => Boolean(s) && !/^\d+$/.test(s));
}

function toIdArray(val: unknown): number[] {
  if (!Array.isArray(val)) return [];
  return val
    .map((entry) => {
      if (typeof entry === "number") return entry;
      if (typeof entry === "string" && /^\d+$/.test(entry.trim())) return Number(entry.trim());
      if (entry && typeof entry === "object" && "id" in entry) {
        const idNum = Number((entry as { id?: unknown }).id);
        return Number.isInteger(idNum) && idNum > 0 ? idNum : NaN;
      }
      return NaN;
    })
    .filter((n) => Number.isInteger(n) && n > 0);
}

export function normalizeBusinessRow(item: any): BusinessListing {
  const facilities = toCleanStringArray(item.facilities);
  const services = toCleanStringArray(item.services);
  const courses = toCleanStringArray(item.courses);
  const paymentModes = toCleanStringArray(item.paymentModes);

  const facilityIds = toIdArray(item.facilityIds ?? item.facilities);
  const serviceIds = toIdArray(item.serviceIds ?? item.services);
  const courseIds = toIdArray(item.courseIds ?? item.courses);
  const paymentModeIds = toIdArray(item.paymentModeIds ?? item.paymentModes);

      const bankDetail = item.bankDetail ?? null;
  return {
    ...item,
    ...(bankDetail ? { bankDetail } : {}),
    id: String(item.id),
    city:
      typeof item.city === "object" && item.city !== null
        ? item.city.name || ""
        : item.city || "",
    category:
      typeof item.category === "object" && item.category !== null
        ? {
            ...item.category,
            id: String(item.category.id),
          }
        : item.category || "",
    status: String(item.status || "pending").toLowerCase() as ListingStatus,
    rating: Number(item.rating ?? item.averageRating ?? 0) || 0,
    reviewCount: Number(item.reviewCount ?? item._count?.reviews ?? 0) || 0,
    views: Number(item.views ?? 0) || 0,
    callsCount: Number(item.callsCount ?? item.callCount ?? 0) || 0,
    whatsappCount: Number(item.whatsappCount ?? 0) || 0,
    enquiriesCount: Number(item.enquiriesCount ?? item.enquiryCount ?? 0) || 0,
    websiteVisitsCount: Number(item.websiteVisitsCount ?? item.websiteVisitCount ?? 0) || 0,
    isClaimed: Boolean(item.isClaimed),
    isVerified: Boolean(item.isVerified),
    isTrusted: Boolean(item.isTrusted),
    facilities,
    services,
    courses,
    paymentModes,
    facilityIds,
    serviceIds,
    courseIds,
    paymentModeIds,
    images: Array.isArray(item.images) ? item.images.filter(Boolean) : [],
    faqs: Array.isArray(item.faqs) ? item.faqs : [],
    logo: resolveLegacyBusinessLogo(item),
    createdBy: normalizeCreatedBy(item.createdBy),
    websiteLink: item.websiteLink || undefined,
    socialLinks: item.socialLinks || undefined,
    planAccess: item.planAccess || undefined,
  };
}

export const businessService = {
  async getListings(params: GetListingsParams = {}): Promise<ListingsResponse> {
    if (!ENV.USE_MOCK_DATA) {
      const sortParam =
        params.sort ||
        (params.sortBy === "views"
          ? "popular"
          : params.sortBy === "rating"
            ? "rating"
            : params.order === "asc"
              ? "oldest"
              : undefined);
      const raw = await apiClient.get<any>("/businesses", {
        search: params.search,
        city: params.city,
        category: params.category,
        status: params.status && params.status !== "all" ? params.status : undefined,
        isPublished: params.isPublished,
        isVerified: params.isVerified ?? (params.verifiedOnly ? true : undefined),
        facilities:
          params.facilities && params.facilities.length > 0
            ? params.facilities.join(",")
            : undefined,
        services:
          params.services && params.services.length > 0
            ? params.services.join(",")
            : undefined,
        courses:
          params.courses && params.courses.length > 0
            ? params.courses.join(",")
            : undefined,
        paymentModes:
          params.paymentModes && params.paymentModes.length > 0
            ? params.paymentModes.join(",")
            : undefined,
        sort: sortParam,
        page: params.page || 1,
        limit: params.limit || 20,
      });
      const rawList = Array.isArray(raw?.listings)
        ? raw.listings
        : Array.isArray(raw)
          ? raw
          : [];
      const list: BusinessListing[] = rawList.map(normalizeBusinessRow);
      const totalCount = Number(raw?.total ?? raw?.pagination?.total ?? list.length);
      const sc = raw?.statusCounts || {};
      return {
        listings: list,
        total: totalCount,
        page: Number(raw?.page ?? raw?.pagination?.page ?? 1),
        limit: Number(raw?.limit ?? raw?.pagination?.limit ?? (params.limit || 20)),
        totalPages: Number(raw?.totalPages ?? raw?.pagination?.totalPages ?? 1),
        statusCounts: {
          all: Number(sc.all ?? raw?.totalAll ?? totalCount),
          approved: Number(sc.approved ?? list.filter((b) => b.status === "approved").length),
          pending: Number(sc.pending ?? list.filter((b) => b.status === "pending").length),
          rejected: Number(sc.rejected ?? list.filter((b) => b.status === "rejected").length),
        },
      };
    }

    const {
      search = "",
      city = "",
      category = "",
      status = "all",
      leadStatus = "all",
      minRating,
      verifiedOnly,
      facilities = [],
      services = [],
      paymentModes = [],
      sortBy = "updatedAt",
      order = "desc",
      page = 1,
      limit = 20,
    } = params;

    let filtered = [...businessStore];

    if (status && status !== "all") {
      filtered = filtered.filter((b) => b.status === status);
    }

    if (leadStatus && leadStatus !== "all") {
      filtered = filtered.filter((b) => b.leadStatus === leadStatus);
    }

    if (city && city !== "all") {
      const normalizedCity = city.replace(/-/g, " ").toLowerCase();
      filtered = filtered.filter((b) => b.city.toLowerCase().includes(normalizedCity));
    }

    if (category && category !== "all") {
      filtered = filtered.filter((b) => {
        const catSlug = typeof b.category === "object" ? b.category.slug : b.category;
        const catName = typeof b.category === "object" ? b.category.name : b.category;
        return (
          catSlug.toLowerCase() === category.toLowerCase() ||
          catName.toLowerCase().includes(category.replace(/-/g, " ").toLowerCase())
        );
      });
    }

    if (verifiedOnly) {
      filtered = filtered.filter((b) => b.isVerified);
    }

    if (minRating && minRating > 0) {
      filtered = filtered.filter((b) => (b.rating || 0) >= minRating);
    }

    if (facilities.length > 0) {
      filtered = filtered.filter((b) =>
        facilities.every((f) => b.facilities?.some((bf) => bf.toLowerCase() === String(f).toLowerCase()))
      );
    }

    if (services.length > 0) {
      filtered = filtered.filter((b) =>
        services.every((s) => b.services?.some((bs) => bs.toLowerCase() === String(s).toLowerCase()))
      );
    }

    if (paymentModes.length > 0) {
      filtered = filtered.filter((b) =>
        paymentModes.every((p) => b.paymentModes?.some((bp) => bp.toLowerCase() === String(p).toLowerCase()))
      );
    }

    if (search.trim()) {
      const q = search.toLowerCase().trim();
      filtered = filtered.filter(
        (b) =>
          b.businessName.toLowerCase().includes(q) ||
          b.description.toLowerCase().includes(q) ||
          b.city.toLowerCase().includes(q) ||
          (b.locality && b.locality.toLowerCase().includes(q)) ||
          b.services?.some((s) => s.toLowerCase().includes(q))
      );
    }

    filtered.sort((a, b) => {
      const valA = a[sortBy] ?? a.createdAt;
      const valB = b[sortBy] ?? b.createdAt;
      const numA = typeof valA === "string" ? new Date(valA).getTime() : Number(valA);
      const numB = typeof valB === "string" ? new Date(valB).getTime() : Number(valB);
      return order === "asc" ? numA - numB : numB - numA;
    });

    const total = filtered.length;
    const startIndex = (page - 1) * limit;
    const paginated = filtered.slice(startIndex, startIndex + limit);

    return {
      listings: paginated,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
      statusCounts: {
        all: businessStore.length,
        approved: businessStore.filter((b) => b.status === "approved").length,
        pending: businessStore.filter((b) => b.status === "pending").length,
        rejected: businessStore.filter((b) => b.status === "rejected").length,
      },
    };
  },

  async getAdminCompletedListings(params: {
    page?: number;
    limit?: number;
    status?: string;
    search?: string;
    viewType?: "completed" | "incomplete" | "deleted" | "all";
    dateFilter?: "all" | "today";
    leadStatus?: string;
    role?: string;
    planFilter?: "all" | "paid" | "admin_assigned" | "expired" | "free";
    includeAnalytics?: boolean;
  } = {}) {
    if (!ENV.USE_MOCK_DATA) {
      const raw = await apiClient.get<any>("/businesses/admin/completed", {
        page: params.page || 1,
        limit: params.limit || 25,
        viewType: params.viewType || "completed",
        ...(params.dateFilter === "today" ? { dateFilter: "today" } : {}),
        ...(params.status && params.status !== "all" ? { status: params.status } : {}),
        ...(params.search ? { search: params.search } : {}),
        ...(params.leadStatus && params.leadStatus !== "all"
          ? { leadStatus: params.leadStatus }
          : {}),
        ...(params.role && params.role !== "all" ? { role: params.role } : {}),
        ...(params.planFilter && params.planFilter !== "all"
          ? { planFilter: params.planFilter }
          : {}),
        ...(params.includeAnalytics ? { includeAnalytics: "true" } : {}),
      });
      const rawList = Array.isArray(raw?.listings) ? raw.listings : [];
      return {
        listings: rawList.map(normalizeBusinessRow),
        pagination: raw?.pagination || {
          total: rawList.length,
          page: params.page || 1,
          limit: params.limit || 25,
          totalPages: 1,
        },
        statusCounts: raw?.statusCounts || { pending: 0, approved: 0, rejected: 0 },
        totalAll: Number(raw?.totalAll ?? raw?.pagination?.total ?? rawList.length),
        completedCount: Number(raw?.completedCount ?? raw?.totalAll ?? 0),
        incompleteCount: Number(raw?.incompleteCount ?? 0),
        deletedCount: Number(raw?.deletedCount ?? 0),
        todayCount: Number(raw?.todayCount ?? 0),
        analytics: raw?.analytics || null,
      };
    }

    const res = await this.getListings({
      status: params.status,
      search: params.search,
      leadStatus: params.leadStatus,
      page: params.page,
      limit: params.limit,
    });
    return {
      listings: res.listings,
      pagination: {
        total: res.total,
        page: res.page,
        limit: res.limit,
        totalPages: res.totalPages,
      },
      statusCounts: res.statusCounts,
      totalAll: res.total,
      completedCount: res.total,
      incompleteCount: 0,
      deletedCount: 0,
      todayCount: 0,
      analytics: null,
    };
  },

  async getMyListings(page = 1, limit = 50, userId?: string): Promise<ListingsResponse> {
    if (!ENV.USE_MOCK_DATA) {
      const raw = await apiClient.get<any>("/businesses/user/me", { page, limit });
      const rawList = Array.isArray(raw?.listings)
        ? raw.listings
        : Array.isArray(raw)
          ? raw
          : [];
      const list: BusinessListing[] = rawList.map(normalizeBusinessRow);
      const totalCount = Number(raw?.total ?? raw?.pagination?.total ?? list.length);
      const sc = raw?.statusCounts || {};
      return {
        listings: list,
        total: totalCount,
        page: Number(raw?.page ?? raw?.pagination?.page ?? page),
        limit: Number(raw?.limit ?? raw?.pagination?.limit ?? limit),
        totalPages: Number(raw?.totalPages ?? raw?.pagination?.totalPages ?? 1),
        statusCounts: {
          all: Number(sc.all ?? totalCount),
          approved: Number(sc.approved ?? list.filter((b) => b.status === "approved").length),
          pending: Number(sc.pending ?? list.filter((b) => b.status === "pending").length),
          rejected: Number(sc.rejected ?? list.filter((b) => b.status === "rejected").length),
        },
      };
    }
    const mine = userId
      ? businessStore.filter((b) => !b.createdById || b.createdById === userId)
      : [...businessStore];
    return {
      listings: mine,
      total: mine.length,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(mine.length / limit)),
      statusCounts: {
        all: mine.length,
        approved: mine.filter((l) => l.status === "approved").length,
        pending: mine.filter((l) => l.status === "pending").length,
        rejected: mine.filter((l) => l.status === "rejected").length,
      },
    };
  },

  async getListingBySlug(slug: string, forEdit = false): Promise<BusinessListing | null> {
    if (!ENV.USE_MOCK_DATA) {
      const raw = await apiClient.get<any>(
        `/businesses/${slug}`,
        forEdit ? { forEdit: true } : undefined
      );
      return raw ? normalizeBusinessRow(raw) : null;
    }
    const found = businessStore.find(
      (b) => b.slug.toLowerCase() === slug.toLowerCase() || b.id === slug
    );
    return found ? { ...found } : null;
  },

  async createListing(data: Partial<BusinessListing>): Promise<BusinessListing> {
    if (!ENV.USE_MOCK_DATA) {
      const created = await apiClient.post<any>("/businesses", data);
      return normalizeBusinessRow(created);
    }
    const baseName = data.businessName || "New Business";
    const baseSlug = baseName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    const now = new Date().toISOString();

    const matchedCategory =
      typeof data.category === "string"
        ? MOCK_CATEGORIES.find((c) => c.id === data.category || c.slug === data.category || c.name === data.category) ||
          data.category
        : data.category || MOCK_CATEGORIES[0];

    const newListing: BusinessListing = {
      id: `biz-${Date.now()}`,
      businessName: baseName,
      slug: data.slug || `${baseSlug}-${Date.now().toString().slice(-4)}`,
      category: matchedCategory,
      city: data.city || "Delhi",
      locality: data.locality || "",
      businessAddress: data.businessAddress || "",
      description: data.description || "",
      email: data.email,
      countryCode: data.countryCode || "+91",
      mobileNumber: data.mobileNumber || "",
      websiteLink: data.websiteLink,
      logo: data.logo || "/assets/addressguru_logo.png",
      images: data.images && data.images.length > 0 ? data.images : ["/assets/bannerImg.png"],
      rating: 5.0,
      reviewCount: 0,
      views: 1,
      callsCount: 0,
      enquiriesCount: 0,
      isVerified: false,
      isTrusted: false,
      status: "pending",
      leadStatus: "new",
      plan: data.plan || MOCK_PLANS[0],
      stepCompleted: 4,
      createdAt: now,
      updatedAt: now,
      ...data,
    };

    businessStore = [newListing, ...businessStore];
    return newListing;
  },

  async updateListing(id: string, updates: Partial<BusinessListing>): Promise<BusinessListing | null> {
    if (!ENV.USE_MOCK_DATA) {
      const updated = await apiClient.put<any>(`/businesses/${id}`, updates);
      return updated ? normalizeBusinessRow(updated) : null;
    }
    const idx = businessStore.findIndex((b) => b.id === id);
    if (idx === -1) return null;

    businessStore[idx] = {
      ...businessStore[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    return { ...businessStore[idx] };
  },

  async saveBusinessStep(
    idOrSlug: string,
    step: number,
    payload: Record<string, unknown>
  ): Promise<BusinessListing | null> {
    if (!ENV.USE_MOCK_DATA) {
      const updated = await apiClient.put<any>(`/businesses/${idOrSlug}/steps/${step}`, payload);
      return updated ? normalizeBusinessRow(updated) : null;
    }
    return this.updateListing(idOrSlug, payload as Partial<BusinessListing>);
  },

  async updateListingStatus(
    id: string,
    status: ListingStatus,
    rejectionReason?: string
  ): Promise<boolean> {
    if (!ENV.USE_MOCK_DATA) {
      await apiClient.patch(`/businesses/${id}/status`, { status, rejectionReason });
      return true;
    }
    const listing = businessStore.find((b) => b.id === id);
    if (!listing) return false;
    listing.status = status;
    listing.rejectionReason = status === "rejected" ? rejectionReason : undefined;
    listing.updatedAt = new Date().toISOString();
    return true;
  },

  async updateLeadStatus(id: string, leadStatus: LeadStatus): Promise<boolean> {
    if (!ENV.USE_MOCK_DATA) {
      await apiClient.patch(`/businesses/${id}/lead-status`, { leadStatus });
      return true;
    }
    const listing = businessStore.find((b) => b.id === id);
    if (!listing) return false;
    listing.leadStatus = leadStatus;
    return true;
  },

  async addFollowUp(
    listingId: string,
    entry: Omit<FollowUpEntry, "id" | "listingId" | "createdAt">
  ): Promise<FollowUpEntry | null> {
    if (!ENV.USE_MOCK_DATA) {
      return apiClient.post<FollowUpEntry>(`/businesses/${listingId}/followups`, entry);
    }
    const listing = businessStore.find((b) => b.id === listingId);
    if (!listing) return null;

    const newEntry: FollowUpEntry = {
      id: `fu-${Date.now()}`,
      listingId,
      createdAt: new Date().toISOString(),
      ...entry,
    };
    listing.followUps = [newEntry, ...(listing.followUps || [])];
    if (entry.leadStatus) listing.leadStatus = entry.leadStatus;
    listing.updatedAt = new Date().toISOString();
    return newEntry;
  },

  async deleteListing(id: string): Promise<boolean> {
    if (!ENV.USE_MOCK_DATA) {
      await apiClient.delete(`/businesses/${id}`);
      return true;
    }
    businessStore = businessStore.filter((b) => b.id !== id);
    return true;
  },
};
