import { ENV } from "@/config/env";
import { apiClient } from "@/lib/http/apiClient";

export interface CategoryListingCounts {
  totalByCategory: Record<string, number>;
  byCategoryAndCity: Record<string, Record<string, number>>;
  viewsByCategory?: Record<string, number>;
}

export interface AdminTrackedLastEvents {
  lastViewAt?: string | null;
  lastCallAt?: string | null;
  lastWhatsappAt?: string | null;
  lastWebsiteVisitAt?: string | null;
  lastLeadAt?: string | null;
  lastClickAt?: string | null;
  lastApplicationClickAt?: string | null;
  lastActivityAt?: string | null;
}

export interface AdminTrackedListing {
  id: number | string;
  title: string;
  slug: string;
  user?: {
    id: number | string;
    name?: string | null;
    email?: string | null;
  } | null;
  stats: {
    views?: number;
    calls?: number;
    websiteVisits?: number;
    whatsapp?: number;
    leads?: number;
    impressions?: number;
    clicks?: number;
    applicationClicks?: number;
    totalActions?: number;
  };
  lastEvents?: AdminTrackedLastEvents;
}

export interface AdminModuleTrackingResponse {
  items: AdminTrackedListing[];
  summary?: Record<
    string,
    {
      listings?: number;
      views?: number;
      calls?: number;
      whatsapp?: number;
      websiteVisits?: number;
      leads?: number;
      impressions?: number;
      clicks?: number;
      applicationClicks?: number;
    }
  >;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export type StatEventType =
  | "view"
  | "call"
  | "website_visit"
  | "lead"
  | "review"
  | "whatsapp"
  | "impression"
  | "click"
  | "application_click";

export const statService = {
  async trackEvent(
    type: "business" | "job" | "property" | "marketplace",
    slug: string,
    eventType: StatEventType
  ): Promise<void> {
    if (ENV.USE_MOCK_DATA || !slug) return;
    if (eventType === "lead" || eventType === "review") return; // tracked server-side
    try {
      await apiClient.post(
        `/stats/${type}/${encodeURIComponent(slug)}`,
        { eventType },
        { keepalive: true }
      );
    } catch {
      // Non-blocking analytics
    }
  },

  async getMyOverview(): Promise<{
    totalViews: number;
    totalCalls: number;
    totalWhatsapp: number;
    totalEnquiries: number;
    totalLeads: number;
    totalWebsiteVisits: number;
    totalReviews: number;
    avgRating: number;
    totalApplications: number;
    pendingClaims: number;
    modules: Record<string, any>;
    dailyTrend: Array<{ date: string; label: string; views: number; calls: number; whatsapp: number; leads: number }>;
  }> {
    return apiClient.get("/stats/my-overview");
  },

  async getAdminOverview(): Promise<any> {
    return apiClient.get("/stats/admin/overview");
  },

  async getListingStats(type: "business" | "job" | "property" | "marketplace", slug: string) {
    return apiClient.get<any>(`/stats/${type}/${encodeURIComponent(slug)}`);
  },

  async getCategoryListingCounts(type = "business"): Promise<CategoryListingCounts> {
    if (ENV.USE_MOCK_DATA) {
      return { totalByCategory: {}, byCategoryAndCity: {}, viewsByCategory: {} };
    }
    return apiClient.get<CategoryListingCounts>("/stats/category-counts", { type });
  },

  async getAdminModuleTracking(params: {
    module?: string;
    categoryId?: string | number;
    cityId?: string | number;
    search?: string;
    sortBy?: string;
    activity?: string;
    minViews?: string | number;
    dateFrom?: string;
    dateTo?: string;
    page?: number;
    limit?: number;
  }): Promise<AdminModuleTrackingResponse> {
    if (ENV.USE_MOCK_DATA) {
      return {
        items: [],
        pagination: {
          page: params.page || 1,
          limit: params.limit || 20,
          total: 0,
          totalPages: 1,
        },
      };
    }
    return apiClient.get<AdminModuleTrackingResponse>("/stats/admin/module-tracking", {
      module: params.module || "business",
      categoryId: params.categoryId,
      cityId: params.cityId,
      search: params.search,
      sortBy: params.sortBy,
      activity: params.activity,
      minViews: params.minViews,
      dateFrom: params.dateFrom,
      dateTo: params.dateTo,
      page: params.page || 1,
      limit: params.limit || 20,
    });
  },
};
