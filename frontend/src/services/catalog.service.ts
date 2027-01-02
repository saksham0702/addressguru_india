import { ENV } from "@/config/env";
import { apiClient } from "@/lib/http/apiClient";
import {
  BlogPost,
  Category,
  ClaimRequest,
  ContactInquiry,
  Enquiry,
  ListingStatus,
  LocationCity,
  PaymentRecord,
  Plan,
  Review,
  User,
} from "@/types";
import {
  MOCK_BLOGS,
  MOCK_CATEGORIES,
  MOCK_CITIES,
  MOCK_CLAIMS,
  MOCK_CONTACTS,
  MOCK_ENQUIRIES,
  MOCK_PAYMENTS,
  MOCK_PLANS,
  MOCK_REVIEWS,
  MOCK_USERS,
} from "@/data/mock";

let categoryStore: Category[] = [...MOCK_CATEGORIES];
let cityStore: LocationCity[] = [...MOCK_CITIES];
let enquiryStore: Enquiry[] = [...MOCK_ENQUIRIES];
let reviewStore: Review[] = [...MOCK_REVIEWS];
let claimStore: ClaimRequest[] = [...MOCK_CLAIMS];
let contactStore: ContactInquiry[] = [...MOCK_CONTACTS];
let userStore: User[] = [...MOCK_USERS];
let blogStore: BlogPost[] = [...MOCK_BLOGS];

const CACHE_TTL_MS = 5 * 60 * 1000;
const categoriesCache = new Map<string, { data: Category[]; ts: number }>();
const categoriesInFlight = new Map<string, Promise<Category[]>>();
let citiesCache: { data: LocationCity[]; ts: number } | null = null;
let citiesInFlight: Promise<LocationCity[]> | null = null;
const plansCache = new Map<string, { data: Plan[]; ts: number }>();
const plansInFlight = new Map<string, Promise<Plan[]>>();

export const catalogService = {
  // Categories & Subcategories (deduplicated & cached 5m)
  async getCategories(type?: string): Promise<Category[]> {
    if (!ENV.USE_MOCK_DATA) {
      const key = type ? type.toLowerCase() : "__all__";
      const cached = categoriesCache.get(key);
      if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
        return cached.data;
      }
      const pending = categoriesInFlight.get(key);
      if (pending) return pending;

      const promise = apiClient
        .get<Category[]>("/categories", type ? { type } : undefined)
        .then((res) => {
          const list = Array.isArray(res) ? res : [];
          categoriesCache.set(key, { data: list, ts: Date.now() });
          return list;
        })
        .finally(() => {
          categoriesInFlight.delete(key);
        });
      categoriesInFlight.set(key, promise);
      return promise;
    }
    return [...categoryStore];
  },

  async getSubCategories(parentIdOrSlug: string | number): Promise<Category[]> {
    if (!ENV.USE_MOCK_DATA) {
      return apiClient.get<Category[]>(`/categories/${parentIdOrSlug}/subcategories`);
    }
    const parent = categoryStore.find(
      (c) => String(c.id) === String(parentIdOrSlug) || c.slug === parentIdOrSlug
    );
    return (parent?.subCategories as unknown as Category[]) || [];
  },

  async createCategory(input: {
    name: string;
    slug?: string;
    description?: string;
    type?: string;
    parentId?: number | string | null;
    image?: string | null;
    icon?: string | null;
    iconSvg?: string | null;
    iconPng?: string | null;
    color?: string | null;
    textColor?: string | null;
    tags?: string[];
    isPopular?: boolean;
    seoTitle?: string | null;
    seoDescription?: string | null;
    seoOgImage?: string | null;
    imageLayout?: "slider" | "grid";
    ctaButtonText?: string;
    enableBookingRooms?: boolean;
  }): Promise<Category> {
    if (!ENV.USE_MOCK_DATA) {
      const created = await apiClient.post<any>("/categories", input);
      categoriesCache.clear();
      return { ...created, id: String(created.id) };
    }
    const newCat: Category = {
      id: `cat-${Date.now()}`,
      name: input.name,
      slug: input.slug || input.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      description: input.description || "",
      icon: input.icon || "",
      colorBg: "#FFF7ED",
      count: 0,
      status: "active",
      subCategories: [],
    };
    categoryStore = [newCat, ...categoryStore];
    return newCat;
  },

  async updateCategory(
    id: string | number,
    input: Partial<{
      name: string;
      slug: string;
      description: string;
      image: string | null;
      icon: string | null;
      iconSvg: string | null;
      iconPng: string | null;
      color: string | null;
      textColor: string | null;
      tags: string[];
      isPopular: boolean;
      isActive: boolean;
      seoTitle: string | null;
      seoDescription: string | null;
      seoOgImage: string | null;
      imageLayout: "slider" | "grid";
      ctaButtonText: string;
      enableBookingRooms: boolean;
    }>
  ): Promise<Category> {
    if (!ENV.USE_MOCK_DATA) {
      const updated = await apiClient.put<Category>(`/categories/${id}`, input);
      categoriesCache.clear();
      return updated;
    }
    const idx = categoryStore.findIndex((c) => String(c.id) === String(id));
    if (idx !== -1) {
      categoryStore[idx] = { ...categoryStore[idx], ...(input as Partial<Category>) };
      return categoryStore[idx];
    }
    return categoryStore[0];
  },

  async deleteCategory(id: string): Promise<boolean> {
    if (!ENV.USE_MOCK_DATA) {
      await apiClient.delete(`/categories/${id}`);
      categoriesCache.clear();
      return true;
    }
    categoryStore = categoryStore.filter((c) => c.id !== id);
    return true;
  },

  // Cities (deduplicated & cached 5m)
  async getCities(): Promise<LocationCity[]> {
    if (!ENV.USE_MOCK_DATA) {
      if (citiesCache && Date.now() - citiesCache.ts < CACHE_TTL_MS) {
        return citiesCache.data;
      }
      if (citiesInFlight) return citiesInFlight;

      citiesInFlight = apiClient
        .get<any[]>("/locations/cities")
        .then((list) => {
          const mapped = Array.isArray(list)
            ? list.map((c) => ({
                ...c,
                id: String(c.id),
                state: c.stateName || c.state || "",
              }))
            : [];
          citiesCache = { data: mapped, ts: Date.now() };
          return mapped;
        })
        .finally(() => {
          citiesInFlight = null;
        });
      return citiesInFlight;
    }
    return [...cityStore];
  },

  async searchCities(search: string, limit = 80): Promise<LocationCity[]> {
    if (!ENV.USE_MOCK_DATA) {
      const list = await apiClient.get<any[]>("/locations/cities", {
        search: search.trim(),
        limit,
      });
      return Array.isArray(list)
        ? list.map((c) => ({
            ...c,
            id: String(c.id),
            state: c.stateName || c.state || "",
          }))
        : [];
    }
    const q = search.trim().toLowerCase();
    return cityStore
      .filter(
        (c) =>
          c.name.toLowerCase().includes(q) || c.state.toLowerCase().includes(q)
      )
      .slice(0, limit);
  },

  async createCity(input: { name: string; state: string; isPopular?: boolean }): Promise<LocationCity> {
    if (!ENV.USE_MOCK_DATA) {
      const created = await apiClient.post<any>("/locations/cities", {
        name: input.name,
        stateName: input.state,
        isPopular: input.isPopular,
      });
      return {
        ...created,
        id: String(created.id),
        state: created.stateName || created.state || input.state,
      };
    }
    const newCity: LocationCity = {
      id: `city-${Date.now()}`,
      name: input.name,
      state: input.state,
      slug: input.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      count: 0,
      isPopular: Boolean(input.isPopular),
      localities: [],
    };
    cityStore = [newCity, ...cityStore];
    return newCity;
  },

  async updateCity(id: string, input: { name: string; state: string }): Promise<LocationCity> {
    if (!ENV.USE_MOCK_DATA) {
      const updated = await apiClient.put<any>(`/locations/${id}`, {
        name: input.name,
        stateName: input.state,
      });
      return {
        ...updated,
        id: String(updated.id),
        state: updated.stateName || updated.state || input.state,
      };
    }
    cityStore = cityStore.map((c) => (c.id === id ? { ...c, ...input } : c));
    return cityStore.find((c) => c.id === id) as LocationCity;
  },

  async deleteCity(id: string): Promise<boolean> {
    if (!ENV.USE_MOCK_DATA) {
      await apiClient.delete(`/locations/cities/${id}`);
      return true;
    }
    cityStore = cityStore.filter((c) => c.id !== id);
    return true;
  },

  async getStates(): Promise<Array<{ id: number | string; name: string; slug: string }>> {
    if (!ENV.USE_MOCK_DATA) {
      return apiClient.get("/locations/states");
    }
    return [];
  },

  async createState(input: { name: string; slug?: string }) {
    if (!ENV.USE_MOCK_DATA) {
      return apiClient.post("/locations/states", input);
    }
    return { id: `state-${Date.now()}`, name: input.name, slug: input.slug || input.name.toLowerCase() };
  },

  async getAdminLocations(params: {
    type: "STATE" | "CITY" | "LOCALITY";
    page?: number;
    limit?: number;
    search?: string;
    state?: string;
    stateId?: number;
    cityId?: number;
    filter?: "all" | "popular" | "active" | "inactive";
    sortBy?: "default" | "name_asc" | "name_desc" | "popular" | "order";
  }): Promise<{
    items: Array<{
      id: number;
      name: string;
      slug: string;
      type: "STATE" | "CITY" | "LOCALITY";
      parentId: number | null;
      parentName: string | null;
      stateName: string | null;
      isPopular: boolean;
      displayOrder: number;
      isDefault: boolean;
      status: boolean;
      pincodes: string[];
      metaTitle: string;
      metaDescription: string;
      childCount: number;
      listingCount: number;
    }>;
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    counts: {
      states: number;
      cities: number;
      localities: number;
      popularCities: number;
      active: number;
      inactive: number;
    };
  }> {
    const query: Record<string, string | number> = {
      type: params.type,
      page: params.page ?? 1,
      limit: params.limit ?? 50,
    };
    if (params.search?.trim()) query.search = params.search.trim();
    if (params.state && params.state !== "all") query.state = params.state;
    if (params.stateId) query.stateId = params.stateId;
    if (params.cityId) query.cityId = params.cityId;
    if (params.filter && params.filter !== "all") query.filter = params.filter;
    if (params.sortBy && params.sortBy !== "default") query.sortBy = params.sortBy;
    return apiClient.get("/locations/admin", query);
  },

  async getStatesSummary(): Promise<
    Array<{
      id: number;
      name: string;
      slug: string;
      status: boolean;
      displayOrder: number;
      citiesCount: number;
      popularCitiesCount: number;
      activeCitiesCount: number;
      inactiveCitiesCount: number;
      localitiesCount: number;
    }>
  > {
    if (!ENV.USE_MOCK_DATA) {
      return apiClient.get("/locations/states-summary");
    }
    return [];
  },

  async createLocation(input: {
    name: string;
    slug?: string;
    type: "STATE" | "CITY" | "LOCALITY";
    parentId?: number | null;
    stateName?: string | null;
    isPopular?: boolean;
    displayOrder?: number;
    status?: boolean;
    metaTitle?: string | null;
    metaDescription?: string | null;
  }) {
    const created = await apiClient.post<any>("/locations", input);
    citiesCache = null;
    return created;
  },

  async getLocalitiesByCity(
    cityId: number | string,
    search?: string
  ): Promise<Array<{ id: number; name: string; slug: string; pincodes: string[] }>> {
    const numericId = Number(cityId);
    if (!Number.isInteger(numericId) || numericId <= 0) return [];
    try {
      const params: Record<string, string | number> = {
        type: "LOCALITY",
        parentId: numericId,
        limit: 100,
      };
      if (search && search.trim()) params.search = search.trim();
      const raw = await apiClient.get<any[]>("/locations", params);
      if (!Array.isArray(raw)) return [];
      return raw
        .filter((item) => item && item.name)
        .map((item) => ({
          id: Number(item.id),
          name: String(item.name),
          slug: String(item.slug || ""),
          pincodes: Array.isArray(item.pincodes) ? item.pincodes.map(String) : [],
        }));
    } catch {
      return [];
    }
  },

  async ensureLocality(
    cityId: number | string,
    name: string,
    pincode?: string
  ): Promise<{ id: number; name: string; slug: string; pincodes: string[] } | null> {
    const numericId = Number(cityId);
    const cleanName = name.trim();
    if (!Number.isInteger(numericId) || numericId <= 0 || cleanName.length < 2) return null;
    const payload: Record<string, unknown> = { cityId: numericId, name: cleanName };
    if (pincode && /^\d{6}$/.test(pincode.trim())) payload.pincode = pincode.trim();
    const created = await apiClient.post<any>("/locations/localities", payload);
    if (!created || !created.name) return null;
    return {
      id: Number(created.id),
      name: String(created.name),
      slug: String(created.slug || ""),
      pincodes: Array.isArray(created.pincodes) ? created.pincodes.map(String) : [],
    };
  },

  async updateLocation(
    id: number | string,
    input: Partial<{
      name: string;
      slug: string;
      parentId: number | null;
      stateName: string | null;
      isPopular: boolean;
      displayOrder: number;
      status: boolean;
      metaTitle: string | null;
      metaDescription: string | null;
    }>
  ) {
    const updated = await apiClient.patch<any>(`/locations/${id}`, input);
    citiesCache = null;
    return updated;
  },

  async deleteLocation(id: number | string) {
    await apiClient.delete(`/locations/${id}`);
    citiesCache = null;
    return true;
  },

  async getFeaturesPaginated(params: {
    type?: "FACILITY" | "SERVICE" | "COURSE" | "PAYMENT_MODE";
    page?: number;
    limit?: number;
    search?: string;
  }): Promise<{
    items: Array<{ id: number; name: string; slug: string; type: string; isActive: boolean; createdAt: string }>;
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    countsByType: Record<string, number>;
  }> {
    const query: Record<string, string | number> = {
      paginated: "true",
      page: params.page ?? 1,
      limit: params.limit ?? 50,
    };
    if (params.type) query.type = params.type;
    if (params.search?.trim()) query.search = params.search.trim();
    return apiClient.get("/features", query);
  },

  // Plans (deduplicated & cached 5m)
  async getPlans(planType?: string): Promise<Plan[]> {
    const normalizedType = planType ? planType.toUpperCase() : undefined;
    if (!ENV.USE_MOCK_DATA) {
      const key = normalizedType || "__all__";
      const cached = plansCache.get(key);
      if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
        return cached.data;
      }
      const pending = plansInFlight.get(key);
      if (pending) return pending;

      const query = normalizedType ? `?planType=${encodeURIComponent(normalizedType)}` : "";
      const promise = apiClient
        .get<Plan[]>(`/plans${query}`)
        .then((res) => {
          const list = (Array.isArray(res) ? res : []).map((p: any) => {
            const rawCycle = String(p.billingPeriod || p.billingCycle || "").toLowerCase();
            const billingPeriod =
              rawCycle === "year" || rawCycle === "yearly" || rawCycle === "annual"
                ? "yearly"
                : rawCycle === "month" || rawCycle === "monthly"
                  ? "monthly"
                  : rawCycle === "one_time" || rawCycle === "one-time" || rawCycle === "onetime"
                    ? "one-time"
                    : rawCycle || "yearly";
            return { ...p, billingPeriod };
          });
          plansCache.set(key, { data: list, ts: Date.now() });
          return list;
        })
        .finally(() => {
          plansInFlight.delete(key);
        });
      plansInFlight.set(key, promise);
      return promise;
    }
    if (normalizedType) {
      return MOCK_PLANS.filter((p) => !p.planType || p.planType.toUpperCase() === normalizedType);
    }
    return [...MOCK_PLANS];
  },

  // Enquiries / Leads
  async getEnquiries(params?: {
    page?: number;
    limit?: number;
    category?: string;
    status?: string;
    search?: string;
  }): Promise<Enquiry[]> {
    const res = await this.getMyLeads(params);
    return res.enquiries;
  },

  async getMyLeads(params?: {
    page?: number;
    limit?: number;
    category?: string;
    status?: string;
    search?: string;
  }): Promise<{
    enquiries: Enquiry[];
    total: number;
    categoryCounts: { all: number; business: number; properties: number; jobs: number; marketplace: number };
    summary: { total: number; paidCount: number; lockedCount: number };
    pagination: { total: number; page: number; limit: number; totalPages: number };
  }> {
    if (!ENV.USE_MOCK_DATA) {
      const res = await apiClient.get<any>("/enquiries/my-leads", params as Record<string, string | number>);
      const list = Array.isArray(res) ? res : res?.enquiries || res?.result || [];
      return {
        enquiries: list.map((e: any) => ({
          id: String(e.id),
          listingId: String(e.listingId || ""),
          listingModel: e.listingModel || "BusinessListing",
          listingTitle: e.listingTitle || e.listingSlug || e.listingModel || "Listing",
          listingSlug: e.listingSlug || "",
          listingPublicPath: e.listingPublicPath || `/${e.listingSlug || ""}`,
          listingType:
            e.listingModel === "PropertyListing"
              ? "property"
              : e.listingModel === "MarketplaceListing"
                ? "marketplace"
                : e.listingModel === "Job"
                  ? "job"
                  : "business",
          senderName: e.senderName || e.fullName || "Customer",
          senderEmail: e.senderEmail || e.email || "",
          senderPhone: e.senderPhone || e.phone || `${e.countryCode || "+91"} ${e.mobileNumber || ""}`.trim(),
          countryCode: e.countryCode || "+91",
          mobileNumber: e.mobileNumber ?? null,
          message: e.message || "",
          skills: e.skills || null,
          exp: e.exp || null,
          status: e.status || "new",
          isPaidPlan: Boolean(e.isPaidPlan),
          isUnlocked: e.isUnlocked !== false,
          isContactLocked: Boolean(e.isContactLocked),
          freeQuotaExceeded: Boolean(e.freeQuotaExceeded),
          freeLeadNumber: Number(e.freeLeadNumber || 0),
          createdAt: e.createdAt,
        })),
        total: Number(res?.total ?? list.length),
        categoryCounts: res?.categoryCounts || {
          all: list.length,
          business: 0,
          properties: 0,
          jobs: 0,
          marketplace: 0,
        },
        summary: res?.summary || { total: list.length, paidCount: list.length, lockedCount: 0 },
        pagination: res?.pagination || { total: list.length, page: 1, limit: 25, totalPages: 1 },
      };
    }
    return {
      enquiries: [...enquiryStore],
      total: enquiryStore.length,
      categoryCounts: { all: enquiryStore.length, business: 0, properties: 0, jobs: 0, marketplace: 0 },
      summary: { total: enquiryStore.length, paidCount: enquiryStore.length, lockedCount: 0 },
      pagination: { total: enquiryStore.length, page: 1, limit: 25, totalPages: 1 },
    };
  },

  async getAdminEnquiries(params?: {
    page?: number;
    limit?: number;
    status?: string;
    listingModel?: string;
    type?: string;
    search?: string;
  }): Promise<{ enquiries: Enquiry[]; total: number; counts: any; pagination?: any }> {
    if (ENV.USE_MOCK_DATA) {
      return { enquiries: [...enquiryStore], total: enquiryStore.length, counts: { all: enquiryStore.length } };
    }
    const res = await apiClient.get<any>("/enquiries/admin", params as Record<string, string | number>);
    const list = Array.isArray(res?.enquiries) ? res.enquiries : [];
    return {
      total: Number(res?.total || list.length),
      counts: res?.counts || {},
      pagination: res?.pagination || { total: Number(res?.total || list.length), page: params?.page || 1, limit: params?.limit || 20, totalPages: Number(res?.totalPages || 1) },
      enquiries: list.map((e: any) => ({
        id: String(e.id),
        listingId: String(e.listingId || ""),
        listingModel: e.listingModel || "BusinessListing",
        listingTitle: e.listingTitle || e.listingSlug || e.listingModel || "Listing",
        listingSlug: e.listingSlug || "",
        listingPublicPath: e.listingPublicPath || `/${e.listingSlug || ""}`,
        listingType:
          e.listingModel === "PropertyListing"
            ? "property"
            : e.listingModel === "MarketplaceListing"
              ? "marketplace"
              : e.listingModel === "Job"
                ? "job"
                : "business",
        senderName: e.fullName || "Customer",
        senderEmail: e.email || "",
        senderPhone: `${e.countryCode || "+91"} ${e.mobileNumber || ""}`.trim(),
        countryCode: e.countryCode || "+91",
        mobileNumber: e.mobileNumber || "",
        message: e.message || "",
        skills: e.skills || null,
        exp: e.exp || null,
        status: e.status || "new",
        isPaidPlan: Boolean(e.isPaidPlan),
        listingOwner: e.listingOwner || null,
        createdAt: e.createdAt,
      })),
    };
  },

  async submitEnquiry(
    payload: Omit<Enquiry, "id" | "status" | "createdAt"> & { countryCode?: string }
  ): Promise<Enquiry> {
    if (!ENV.USE_MOCK_DATA) {
      const type = payload.listingType || "business";
      const slug = payload.listingSlug || payload.listingId;
      const rawPhone = String(payload.senderPhone || "").trim();
      const ccMatch = rawPhone.match(/^(\+\d{1,4})\s*(.+)$/);
      const countryCode = payload.countryCode || ccMatch?.[1] || "+91";
      const mobileNumber = (ccMatch?.[2] || rawPhone).replace(/[^\d]/g, "");
      return apiClient.post<Enquiry>(`/enquiries/${encodeURIComponent(type)}/${encodeURIComponent(slug)}`, {
        fullName: payload.senderName,
        email: payload.senderEmail,
        countryCode,
        mobileNumber,
        message: payload.message,
      });
    }
    const newEnq: Enquiry = {
      id: `enq-${Date.now()}`,
      status: "new",
      createdAt: new Date().toISOString(),
      ...payload,
    };
    enquiryStore = [newEnq, ...enquiryStore];
    return newEnq;
  },

  async updateEnquiryStatus(id: string, status: string): Promise<boolean> {
    if (!ENV.USE_MOCK_DATA) {
      await apiClient.patch(`/enquiries/${id}/status`, { status });
      return true;
    }
    enquiryStore = enquiryStore.map((e) => (e.id === id ? { ...e, status } : e));
    return true;
  },

  // Reviews
  async getListingReviews(
    type: "business" | "property" | "marketplace" | "job",
    slug: string,
    params?: { page?: number; limit?: number; sort?: string }
  ): Promise<{ reviews: Review[]; total: number; averageRating: number; distribution: Record<string, number> }> {
    if (ENV.USE_MOCK_DATA) {
      return { reviews: [...reviewStore], total: reviewStore.length, averageRating: 0, distribution: {} };
    }
    const res = await apiClient.get<any>(
      `/reviews/${encodeURIComponent(type)}/${encodeURIComponent(slug)}`,
      params as Record<string, string | number>
    );
    const list = Array.isArray(res?.reviews) ? res.reviews : [];
    return {
      total: Number(res?.total || list.length),
      averageRating: Number(res?.averageRating || 0),
      distribution: res?.distribution || {},
      reviews: list.map((r: any) => ({
        id: String(r.id),
        listingId: String(r.listingId || ""),
        listingSlug: r.listingSlug || slug,
        listingModel: r.listingModel || "",
        listingType: type,
        reviewerName: r.reviewerName || r.fullName || "Customer",
        rating: Number(r.rating || 5),
        comment: r.comment || r.reviewText || "",
        status: String(r.status || "approved").toLowerCase() as ListingStatus,
        createdAt: r.createdAt,
      })),
    };
  },

  async getReviews(listingId?: string, listingSlug?: string): Promise<Review[]> {
    if (!ENV.USE_MOCK_DATA) {
      if (!listingSlug) return [];
      const res = await this.getListingReviews("business", listingSlug, { limit: 100 });
      return res.reviews;
    }
    return listingId ? reviewStore.filter((r) => r.listingId === listingId) : [...reviewStore];
  },

  async getMyReviews(params?: { page?: number; limit?: number; status?: string; listingModel?: string }) {
    if (ENV.USE_MOCK_DATA) {
      return { reviews: [...reviewStore], total: reviewStore.length, averageRating: 0, counts: {}, totalPages: 1 };
    }
    const res = await apiClient.get<any>("/reviews/my-reviews", params as Record<string, string | number>);
    const list = Array.isArray(res?.reviews) ? res.reviews : [];
    return {
      reviews: list.map((r: any) => ({
        id: String(r.id),
        listingId: String(r.listingId || ""),
        listingTitle: r.listingTitle || r.listingSlug || "",
        listingSlug: r.listingSlug || "",
        listingModel: r.listingModel || "",
        listingPublicPath: r.listingPublicPath || `/${r.listingSlug || ""}`,
        reviewerName: r.reviewerName || r.fullName || "Customer",
        rating: Number(r.rating || 5),
        comment: r.comment || r.reviewText || "",
        status: String(r.status || "pending").toLowerCase() as ListingStatus,
        createdAt: r.createdAt,
      })),
      total: Number(res?.total || list.length),
      averageRating: Number(res?.averageRating || 0),
      counts: res?.counts || {},
      totalPages: Number(res?.totalPages || 1),
    };
  },

  async getAdminReviews(params?: { page?: number; limit?: number; status?: string; listingModel?: string; search?: string }): Promise<{
    reviews: Review[];
    total: number;
    averageRating?: number;
    counts: any;
    totalPages?: number;
  }> {
    if (ENV.USE_MOCK_DATA) {
      return { reviews: [...reviewStore], total: reviewStore.length, counts: {} };
    }
    const res = await apiClient.get<any>("/reviews/admin", params as Record<string, string | number>);
    const list = Array.isArray(res?.reviews) ? res.reviews : [];
    return {
      total: Number(res?.total || list.length),
      averageRating: Number(res?.averageRating || 0),
      counts: res?.counts || {},
      totalPages: Number(res?.totalPages || 1),
      reviews: list.map((r: any) => ({
        id: String(r.id),
        listingId: String(r.listingId || ""),
        listingTitle: r.listingTitle || r.listingSlug || r.listingModel || "",
        listingSlug: r.listingSlug || "",
        listingModel: r.listingModel || "",
        listingPublicPath: r.listingPublicPath || `/${r.listingSlug || ""}`,
        reviewerName: r.fullName || r.reviewerName || "Customer",
        reviewerEmail: r.email || r.reviewerEmail || "",
        rating: Number(r.rating || 5),
        comment: r.reviewText || r.comment || "",
        status: String(r.status || "pending").toLowerCase() as ListingStatus,
        createdAt: r.createdAt,
      })),
    };
  },

  async updateReviewStatus(id: string, status: ListingStatus): Promise<boolean> {
    if (ENV.USE_MOCK_DATA) return true;
    await apiClient.patch(`/reviews/${id}/status`, { status });
    return true;
  },

  async submitReview(payload: Omit<Review, "id" | "status" | "createdAt">): Promise<Review> {
    if (!ENV.USE_MOCK_DATA) {
      const type = payload.listingType || "business";
      const slug = payload.listingSlug || payload.listingId;
      return apiClient.post<Review>(`/reviews/${encodeURIComponent(type)}/${encodeURIComponent(slug)}`, {
        fullName: payload.reviewerName,
        email: payload.reviewerEmail || "",
        rating: Number(payload.rating),
        reviewText: payload.comment,
      });
    }
    const review: Review = {
      id: `rev-${Date.now()}`,
      status: "pending",
      createdAt: new Date().toISOString(),
      ...payload,
    };
    reviewStore = [review, ...reviewStore];
    return review;
  },

  async deleteReview(id: string): Promise<boolean> {
    if (!ENV.USE_MOCK_DATA) {
      await apiClient.delete(`/reviews/${id}`);
      return true;
    }
    reviewStore = reviewStore.filter((r) => r.id !== id);
    return true;
  },

  // Claims
  async uploadClaimProof(file: File): Promise<{ key: string; url: string; originalName: string }> {
    const fd = new FormData();
    fd.append("file", file);
    const res = await apiClient.post<any>("/media/single?profile=claimProof", fd);
    return {
      key: res?.key || "",
      url: res?.key ? `/api/v1/media/private/${res.key}` : res?.url || "",
      originalName: res?.originalName || file.name,
    };
  },

  async getClaims(): Promise<ClaimRequest[]> {
    const res = await this.getMyClaims({ limit: 50 });
    return res.claims;
  },

  async getMyClaims(params?: { page?: number; limit?: number; status?: string }): Promise<{
    claims: ClaimRequest[];
    total: number;
    statistics: { total: number; pending: number; approved: number; rejected: number };
    pagination: { total: number; page: number; limit: number; totalPages: number };
  }> {
    if (!ENV.USE_MOCK_DATA) {
      const res = await apiClient.get<any>("/claims/my-claims", params as Record<string, string | number>);
      const list = Array.isArray(res) ? res : res?.claims || [];
      return {
        claims: list.map((c: any) => ({
          id: String(c.id),
          listingId: String(c.listingId || ""),
          listingModel: c.listingModel || "BusinessListing",
          listingTitle: c.listingTitle || c.listingSlug || c.listingModel || "",
          listingSlug: c.listingSlug || "",
          listingPublicPath: c.listingPublicPath || `/${c.listingSlug || ""}`,
          listingIsClaimed: Boolean(c.listingIsClaimed),
          claimantName: c.claimantName || c.fullName || "",
          claimantEmail: c.claimantEmail || c.email || "",
          claimantPhone: c.claimantPhone || `${c.countryCode || "+91"} ${c.mobileNumber || ""}`.trim(),
          countryCode: c.countryCode || "+91",
          verificationReason: c.verificationReason || c.reasonForClaim || c.message || "",
          proofDocumentUrl: c.proofDocumentUrl || c.proofDocument || undefined,
          proofDocument: c.proofDocument || c.proofDocumentUrl || undefined,
          adminNote: c.adminNote || "",
          status: String(c.status || "pending").toLowerCase() as ListingStatus,
          reviewedAt: c.reviewedAt || undefined,
          createdAt: c.createdAt,
        })),
        total: Number(res?.total ?? list.length),
        statistics: res?.statistics || { total: list.length, pending: 0, approved: 0, rejected: 0 },
        pagination: res?.pagination || { total: list.length, page: 1, limit: 20, totalPages: 1 },
      };
    }
    return {
      claims: [...claimStore],
      total: claimStore.length,
      statistics: { total: claimStore.length, pending: 0, approved: 0, rejected: 0 },
      pagination: { total: claimStore.length, page: 1, limit: 20, totalPages: 1 },
    };
  },

  async getAdminClaims(params?: { page?: number; limit?: number; status?: string; listingModel?: string; search?: string }): Promise<{
    claims: ClaimRequest[];
    total: number;
    statistics?: { total: number; pending: number; approved: number; rejected: number };
    pagination?: { total: number; page: number; limit: number; totalPages: number };
  }> {
    if (ENV.USE_MOCK_DATA) {
      return { claims: [...claimStore], total: claimStore.length };
    }
    const res = await apiClient.get<any>("/claims/admin", params as Record<string, string | number>);
    const list = Array.isArray(res?.claims) ? res.claims : [];
    return {
      total: Number(res?.total || list.length),
      statistics: res?.statistics || { total: list.length, pending: 0, approved: 0, rejected: 0 },
      pagination: res?.pagination || { total: Number(res?.total || list.length), page: params?.page || 1, limit: params?.limit || 20, totalPages: 1 },
      claims: list.map((c: any) => ({
        id: String(c.id),
        listingId: String(c.listingId || ""),
        listingModel: c.listingModel || "BusinessListing",
        listingTitle: c.listingTitle || c.listingSlug || c.listingModel || "",
        listingSlug: c.listingSlug || "",
        listingPublicPath: c.listingPublicPath || `/${c.listingSlug || ""}`,
        listingIsClaimed: Boolean(c.listingIsClaimed),
        claimantName: c.fullName || "",
        claimantEmail: c.email || "",
        claimantPhone: `${c.countryCode || "+91"} ${c.mobileNumber || ""}`.trim(),
        countryCode: c.countryCode || "+91",
        verificationReason: c.reasonForClaim || c.message || "",
        proofDocumentUrl: c.proofDocumentUrl || c.proofDocument || undefined,
        proofDocument: c.proofDocument || c.proofDocumentUrl || undefined,
        adminNote: c.adminNote || "",
        currentOwner: c.currentOwner || null,
        status: String(c.status || "pending").toLowerCase() as ListingStatus,
        reviewedAt: c.reviewedAt || undefined,
        createdAt: c.createdAt,
      })),
    };
  },

  async submitClaim(
    payload: Omit<ClaimRequest, "id" | "status" | "createdAt"> & { idProofImage?: string | null }
  ): Promise<ClaimRequest> {
    if (!ENV.USE_MOCK_DATA) {
      const m = String(payload.listingModel || "Business").toLowerCase();
      const type = m.includes("prop")
        ? "property"
        : m.includes("market")
          ? "marketplace"
          : m.includes("job")
            ? "job"
            : "business";
      const slug = payload.listingSlug || payload.listingId;
      const rawPhone = String(payload.claimantPhone || "").trim();
      const ccMatch = rawPhone.match(/^(\+\d{1,4})\s*(.+)$/);
      const countryCode = payload.countryCode || ccMatch?.[1] || "+91";
      const mobileNumber = (ccMatch?.[2] || rawPhone).replace(/[^\d]/g, "");
      return apiClient.post<ClaimRequest>(`/claims/${encodeURIComponent(type)}/${encodeURIComponent(slug)}`, {
        fullName: payload.claimantName,
        email: payload.claimantEmail,
        countryCode,
        mobileNumber,
        idProofImage: payload.idProofImage || payload.proofDocumentUrl || null,
        message: payload.verificationReason,
        reasonForClaim: payload.verificationReason,
      });
    }
    const newClaim: ClaimRequest = {
      id: `clm-${Date.now()}`,
      status: "pending",
      createdAt: new Date().toISOString(),
      ...payload,
    };
    claimStore = [newClaim, ...claimStore];
    return newClaim;
  },

  async updateClaimStatus(id: string, status: ListingStatus, adminNote?: string): Promise<boolean> {
    if (!ENV.USE_MOCK_DATA) {
      await apiClient.patch(`/claims/admin/${id}`, { status, ...(adminNote ? { adminNote } : {}) });
      return true;
    }
    claimStore = claimStore.map((c) => (c.id === id ? { ...c, status } : c));
    return true;
  },

  async transferClaimOwnership(id: string, adminNote?: string): Promise<boolean> {
    await apiClient.patch(`/claims/admin/${id}/transfer`, { ...(adminNote ? { adminNote } : {}) });
    return true;
  },

  async sendClaimVerificationMessage(id: string, message: string, channel: "email" | "whatsapp" | "note" = "note") {
    return apiClient.post<any>(`/claims/admin/${id}/send-message`, { message, channel });
  },

  // Contacts
  async getContacts(): Promise<ContactInquiry[]> {
    if (!ENV.USE_MOCK_DATA) {
      const res = await apiClient.get<ContactInquiry[]>("/contacts");
      return Array.isArray(res) ? res : [];
    }
    return [...contactStore];
  },

  async submitContact(payload: Omit<ContactInquiry, "id" | "status" | "createdAt">): Promise<ContactInquiry> {
    if (!ENV.USE_MOCK_DATA) {
      return apiClient.post<ContactInquiry>("/contacts", payload);
    }
    const newContact: ContactInquiry = {
      id: `cnt-${Date.now()}`,
      status: "open",
      createdAt: new Date().toISOString(),
      ...payload,
    };
    contactStore = [newContact, ...contactStore];
    return newContact;
  },

  async updateContact(id: string, updates: Partial<{ status: string; adminNote: string }>): Promise<ContactInquiry> {
    return apiClient.patch<ContactInquiry>(`/contacts/${id}`, updates);
  },

  async deleteContact(id: string): Promise<boolean> {
    await apiClient.delete(`/contacts/${id}`);
    return true;
  },

  // Reports
  async getReportReasons(): Promise<string[]> {
    if (ENV.USE_MOCK_DATA) {
      return [
        "Illegal/Fraudulent",
        "Spam Ad",
        "Duplicate Ad",
        "Ad is in the wrong category",
        "Against Posting Rules",
        "Adult Content",
        "Other",
      ];
    }
    try {
      const res = await apiClient.get<{ reasons?: string[] }>("/reports/reasons");
      return Array.isArray(res?.reasons) && res.reasons.length > 0 ? res.reasons : [];
    } catch {
      return [
        "Illegal/Fraudulent",
        "Spam Ad",
        "Duplicate Ad",
        "Ad is in the wrong category",
        "Against Posting Rules",
        "Adult Content",
        "Other",
      ];
    }
  },

  async submitReport(
    type: "business" | "property" | "marketplace" | "job",
    slug: string,
    payload: { reason: string; description?: string; email?: string }
  ) {
    if (ENV.USE_MOCK_DATA) return { id: `rep-${Date.now()}` };
    return apiClient.post<any>(`/reports/${encodeURIComponent(type)}/${encodeURIComponent(slug)}`, payload);
  },

  async getReports(params?: {
    page?: number;
    limit?: number;
    status?: string;
    listingModel?: string;
    scope?: string;
    search?: string;
  }): Promise<{ reports: any[]; total: number; totalPages: number; counts?: any }> {
    if (ENV.USE_MOCK_DATA) return { reports: [], total: 0, totalPages: 1 };
    const res = await apiClient.get<any>("/reports", params as Record<string, string | number>);
    return {
      reports: Array.isArray(res?.reports) ? res.reports : [],
      total: Number(res?.total || 0),
      totalPages: Number(res?.totalPages || 1),
      counts: res?.counts || {},
    };
  },

  async updateReport(
    id: string,
    updates: { status?: string; adminNote?: string; listingAction?: "none" | "unpublish" | "reject" | "delete" }
  ) {
    if (ENV.USE_MOCK_DATA) return { id, ...updates };
    return apiClient.patch(`/reports/${id}`, updates);
  },

  async deleteReport(id: string) {
    if (ENV.USE_MOCK_DATA) return { deleted: true };
    return apiClient.delete(`/reports/${id}`);
  },

  // Users
  async getUsers(): Promise<User[]> {
    if (!ENV.USE_MOCK_DATA) {
      const res = await apiClient.get<{ users: User[] } | User[]>("/users");
      return Array.isArray(res) ? res : res?.users || [];
    }
    return [...userStore];
  },

  async getUsersPaginated(params: {
    page?: number;
    limit?: number;
    search?: string;
    role?: string;
    status?: string;
    sort?: string;
    hasListings?: boolean;
  }): Promise<{ users: User[]; total: number; page: number; limit: number; totalPages: number }> {
    if (!ENV.USE_MOCK_DATA) {
      const res = await apiClient.get<any>("/users", {
        page: params.page || 1,
        limit: params.limit || 20,
        search: params.search || undefined,
        role: params.role && params.role !== "all" ? params.role : undefined,
        status: params.status && params.status !== "all" ? params.status : undefined,
        sort: params.sort || undefined,
        hasListings: params.hasListings ? "true" : undefined,
      });
      const list = Array.isArray(res?.users) ? res.users : Array.isArray(res) ? res : [];
      return {
        users: list.map((u: any) => ({
          ...u,
          id: String(u.id),
          email: u.email || "",
          phone: u.phone || u.mobileNumber || "",
          city: u.city || "India",
        })),
        total: Number(res?.total ?? list.length),
        page: Number(res?.page ?? params.page ?? 1),
        limit: Number(res?.limit ?? params.limit ?? 20),
        totalPages: Math.max(1, Number(res?.totalPages ?? 1)),
      };
    }
    return { users: [...userStore], total: userStore.length, page: 1, limit: 20, totalPages: 1 };
  },

  async createUser(input: Partial<User>): Promise<User> {
    if (!ENV.USE_MOCK_DATA) {
      return apiClient.post<User>("/users", input);
    }
    const created: User = {
      id: `usr-${Date.now()}`,
      name: input.name || "New User",
      email: input.email || "",
      phone: input.phone || "",
      role: input.role || "user",
      status: "active",
      city: input.city || "Delhi",
      createdAt: new Date().toISOString(),
    };
    userStore = [created, ...userStore];
    return created;
  },

  async updateUser(id: string, updates: Partial<User>): Promise<User | null> {
    if (!ENV.USE_MOCK_DATA) {
      return apiClient.put<User>(`/users/${id}`, updates);
    }
    const idx = userStore.findIndex((u) => u.id === id);
    if (idx === -1) return null;
    userStore[idx] = { ...userStore[idx], ...updates };
    return userStore[idx];
  },

  async deleteUser(id: string): Promise<boolean> {
    if (!ENV.USE_MOCK_DATA) {
      await apiClient.delete(`/users/${id}`);
      return true;
    }
    userStore = userStore.filter((u) => u.id !== id);
    return true;
  },

  async impersonateUser(userId: string): Promise<{ authToken: string; user: User } | null> {
    if (!ENV.USE_MOCK_DATA) {
      return apiClient.post<{ authToken: string; user: User }>(`/auth/impersonate/${userId}`);
    }
    const found = userStore.find((u) => u.id === userId);
    return found ? { authToken: `mock-imp-${found.id}`, user: found } : null;
  },

  // Payments
  async getPayments(): Promise<PaymentRecord[]> {
    if (!ENV.USE_MOCK_DATA) {
      return apiClient.get<PaymentRecord[]>("/payments");
    }
    return [...MOCK_PAYMENTS];
  },

  async getMyPayments(): Promise<PaymentRecord[]> {
    if (!ENV.USE_MOCK_DATA) {
      return apiClient.get<PaymentRecord[]>("/payments/user/me");
    }
    return [...MOCK_PAYMENTS];
  },

  // Blogs
  async getBlogs(categorySlug?: string): Promise<BlogPost[]> {
    if (!ENV.USE_MOCK_DATA) {
      const res = await apiClient.get<{ blogs?: BlogPost[] } | BlogPost[]>(
        "/blogs",
        categorySlug ? { category: categorySlug } : undefined
      );
      return Array.isArray(res) ? res : res?.blogs || [];
    }
    return categorySlug
      ? blogStore.filter((b) => b.categorySlug === categorySlug)
      : [...blogStore];
  },

  async getMyBlogs(): Promise<BlogPost[]> {
    if (!ENV.USE_MOCK_DATA) {
      const res = await apiClient.get<{ blogs?: BlogPost[] } | BlogPost[]>("/blogs/user/me");
      return Array.isArray(res) ? res : res?.blogs || [];
    }
    return [...blogStore];
  },

  async getBlogCategories(): Promise<Array<{ id: number | string; name: string; slug: string }>> {
    if (!ENV.USE_MOCK_DATA) {
      return apiClient.get("/blogs/categories");
    }
    return [
      { id: 1, name: "Business Guides", slug: "business-guides" },
      { id: 2, name: "Local Tips", slug: "local-tips" },
      { id: 3, name: "Real Estate", slug: "real-estate" },
    ];
  },

  async createBlogCategory(input: { name: string; slug?: string; description?: string }) {
    if (!ENV.USE_MOCK_DATA) {
      return apiClient.post("/blogs/categories", input);
    }
    return {
      id: Date.now(),
      name: input.name,
      slug: input.slug || input.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    };
  },

  async getBlogBySlug(slugOrId: string): Promise<BlogPost | null> {
    if (!ENV.USE_MOCK_DATA) {
      return apiClient.get<BlogPost>(`/blogs/${slugOrId}`);
    }
    return blogStore.find((b) => b.slug === slugOrId || b.id === slugOrId) || null;
  },

  async createBlog(input: Record<string, any>): Promise<BlogPost> {
    if (!ENV.USE_MOCK_DATA) {
      return apiClient.post<BlogPost>("/blogs", input);
    }
    const newBlog: BlogPost = {
      id: `blog-${Date.now()}`,
      title: input.title || "Untitled",
      slug: (input.slug || input.title || "blog").toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      category: "Business Guides",
      categorySlug: "business-guides",
      excerpt: input.excerpt || "",
      content: input.content || "",
      coverImage: input.coverImage || "/assets/Png/popularService/bigImg.webp",
      author: "You",
      readTime: "3 min read",
      tags: Array.isArray(input.tags) ? input.tags : [],
      status: input.status || "draft",
      publishedAt: new Date().toISOString(),
      faqs: Array.isArray(input.faqs) ? input.faqs : [],
    };
    blogStore = [newBlog, ...blogStore];
    return newBlog;
  },

  async updateBlog(id: string | number, input: Record<string, any>): Promise<BlogPost> {
    if (!ENV.USE_MOCK_DATA) {
      return apiClient.put<BlogPost>(`/blogs/${id}`, input);
    }
    const idx = blogStore.findIndex((b) => String(b.id) === String(id));
    if (idx !== -1) {
      blogStore[idx] = { ...blogStore[idx], ...input };
      return blogStore[idx];
    }
    return blogStore[0];
  },

  async deleteBlog(id: string | number): Promise<boolean> {
    if (!ENV.USE_MOCK_DATA) {
      await apiClient.delete(`/blogs/${id}`);
      return true;
    }
    blogStore = blogStore.filter((b) => String(b.id) !== String(id));
    return true;
  },
};
