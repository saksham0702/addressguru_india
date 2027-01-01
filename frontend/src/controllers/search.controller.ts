import { apiClient } from "@/lib/http/apiClient";
import { businessService } from "@/services/business.service";
import { BusinessListing, Category, LocationCity, SearchSuggestion } from "@/types";
import { slugController } from "./slug.controller";

export type SearchIntent =
  | "category_city"
  | "category"
  | "exact_business"
  | "service_match"
  | "keyword_search";

export interface SearchResolutionResult {
  intent: SearchIntent;
  redirectUrl?: string;
  listings: BusinessListing[];
  total: number;
}

/**
 * Search & Autocomplete Controller
 * Uses the unified backend `GET /api/v1/search` endpoint (1 request per keystroke instead of 4!)
 * and live categories/cities from context (no hardcoded mocks).
 */
export const searchController = {
  async getSuggestions(
    rawQuery: string,
    selectedCity?: string,
    liveCategories: Category[] = [],
    canonicalMap: Record<string, string> = {}
  ): Promise<SearchSuggestion[]> {
    const q = rawQuery.trim().toLowerCase();
    if (q.length < 2) return [];

    const suggestions: SearchSuggestion[] = [];
    const citySlug = selectedCity ? selectedCity.toLowerCase().replace(/\s+/g, "-") : "";

    // 1. Live category matches (zero network cost; uses ranked canonical surl if available)
    liveCategories
      .filter((c) => c.name.toLowerCase().includes(q) || c.slug.includes(q))
      .slice(0, 4)
      .forEach((cat) => {
        const directUrl =
          (citySlug && canonicalMap[cat.slug.toLowerCase()]) ||
          slugController.getCategoryUrl(cat.slug, citySlug || undefined);
        suggestions.push({
          type: citySlug ? "category_city" : "category",
          label: selectedCity ? `${cat.name} in ${selectedCity}` : cat.name,
          subLabel: cat.description,
          redirectUrl: directUrl,
        });
      });

    // 2. Single unified backend search request
    try {
      const data = await apiClient.get<any>("/search", {
        q,
        city: citySlug || undefined,
        limit: 6,
      });
      const businesses = Array.isArray(data?.businesses) ? data.businesses : [];
      const jobs = Array.isArray(data?.jobs) ? data.jobs : [];
      const properties = Array.isArray(data?.properties) ? data.properties : [];
      const marketplace = Array.isArray(data?.marketplace) ? data.marketplace : [];

      businesses.slice(0, 4).forEach((b: any) => {
        const catName = typeof b.category === "object" ? b.category?.name : b.category || "";
        const cityName = typeof b.city === "object" ? b.city?.name : b.city || "";
        suggestions.push({
          type: "business",
          label: b.businessName || b.title,
          subLabel: [catName, cityName].filter(Boolean).join(" · "),
          redirectUrl: slugController.getBusinessUrl(b.slug),
          logo: b.logo,
        });
      });
      jobs.slice(0, 2).forEach((j: any) =>
        suggestions.push({
          type: "job",
          label: j.title,
          subLabel: `Job · ${j.companyName || ""}`,
          redirectUrl: slugController.getJobUrl(j.slug),
        })
      );
      properties.slice(0, 2).forEach((p: any) =>
        suggestions.push({
          type: "property",
          label: p.title,
          subLabel: `Property · ${p.locality || ""}`,
          redirectUrl: slugController.getPropertyUrl(p.slug),
        })
      );
      marketplace.slice(0, 2).forEach((m: any) =>
        suggestions.push({
          type: "marketplace",
          label: m.title,
          subLabel: "Marketplace",
          redirectUrl: slugController.getMarketplaceUrl(m.slug),
        })
      );
    } catch {
      // Keep category suggestions even if search API is briefly unreachable
    }

    return suggestions.slice(0, 10);
  },

  async resolveQuery(
    rawQuery: string,
    selectedCity?: string,
    liveCategories: Category[] = [],
    liveCities: LocationCity[] = [],
    canonicalMap: Record<string, string> = {}
  ): Promise<SearchResolutionResult> {
    const q = rawQuery.trim().toLowerCase();
    if (!q) {
      return { intent: "keyword_search", listings: [], total: 0 };
    }

    // Detect `"{category} in {city}"` pattern
    const inSplit = q.split(/\s+in\s+/i);
    if (inSplit.length === 2) {
      const catPart = inSplit[0]!.trim();
      const cityPart = inSplit[1]!.trim();
      const matchedCat = liveCategories.find(
        (c) => c.name.toLowerCase().includes(catPart) || c.slug.includes(catPart.replace(/\s+/g, "-"))
      );
      const matchedCity = liveCities.find(
        (c) => c.name.toLowerCase().includes(cityPart) || c.slug.includes(cityPart.replace(/\s+/g, "-"))
      );
      if (matchedCat && matchedCity) {
        const useMap =
          selectedCity &&
          matchedCity.slug.toLowerCase() === selectedCity.toLowerCase().replace(/\s+/g, "-");
        const directUrl =
          (useMap && canonicalMap[matchedCat.slug.toLowerCase()]) ||
          slugController.getCategoryUrl(matchedCat.slug, matchedCity.slug);
        return {
          intent: "category_city",
          redirectUrl: directUrl,
          listings: [],
          total: 0,
        };
      }
    }

    // Exact category match
    const exactCategory = liveCategories.find(
      (c) => c.name.toLowerCase() === q || c.slug === q.replace(/\s+/g, "-")
    );
    if (exactCategory) {
      const cSlug = selectedCity ? selectedCity.toLowerCase().replace(/\s+/g, "-") : "";
      const directUrl =
        (cSlug && canonicalMap[exactCategory.slug.toLowerCase()]) ||
        slugController.getCategoryUrl(exactCategory.slug, cSlug || undefined);
      return {
        intent: "category",
        redirectUrl: directUrl,
        listings: [],
        total: 0,
      };
    }

    const res = await businessService.getListings({ search: q, status: "approved", limit: 20 });
    const exactBiz = res.listings.find((b) => b.businessName.toLowerCase() === q);
    if (exactBiz) {
      return {
        intent: "exact_business",
        redirectUrl: slugController.getBusinessUrl(exactBiz.slug),
        listings: [exactBiz],
        total: 1,
      };
    }

    const hasServiceMatch = res.listings.some((b) =>
      b.services?.some((s) => s.toLowerCase().includes(q))
    );

    return {
      intent: hasServiceMatch ? "service_match" : "keyword_search",
      listings: res.listings,
      total: res.total,
    };
  },
};
