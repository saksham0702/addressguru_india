import { businessService } from "@/services/business.service";
import { propertyService } from "@/services/property.service";
import { marketplaceService } from "@/services/marketplace.service";
import { jobService } from "@/services/job.service";
import { MOCK_CATEGORIES, MOCK_CITIES } from "@/data/mock";
import { BusinessListing, SearchSuggestion } from "@/types";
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
 * Resolves live autocomplete dropdown suggestions and search intent routing (`/{slug}` or `/{category}/{city}`).
 */
export const searchController = {
  async getSuggestions(rawQuery: string, selectedCity?: string): Promise<SearchSuggestion[]> {
    const q = rawQuery.trim().toLowerCase();
    if (q.length < 2) return [];

    const suggestions: SearchSuggestion[] = [];
    const citySlug = selectedCity ? selectedCity.toLowerCase().replace(/\s+/g, "-") : "";

    // 1. Category matches
    MOCK_CATEGORIES.forEach((cat) => {
      if (cat.name.toLowerCase().includes(q) || cat.slug.includes(q)) {
        suggestions.push({
          type: citySlug ? "category_city" : "category",
          label: selectedCity ? `${cat.name} in ${selectedCity}` : cat.name,
          subLabel: cat.description,
          redirectUrl: slugController.getCategoryUrl(cat.slug, citySlug || undefined),
        });
      }
    });

    // 2. Business matches (URL = `/{slug}`)
    const { listings } = await businessService.getListings({ search: q, status: "approved", limit: 5 });
    listings.forEach((b) => {
      const catName = typeof b.category === "object" ? b.category.name : b.category;
      suggestions.push({
        type: "business",
        label: b.businessName,
        subLabel: `${catName} · ${b.city}`,
        redirectUrl: slugController.getBusinessUrl(b.slug),
        logo: b.logo,
      });
    });

    // 3. Jobs / Properties / Marketplace quick matches
    const [{ jobs }, { properties }, { items }] = await Promise.all([
      jobService.getJobs({ search: q, limit: 3 }),
      propertyService.getProperties({ search: q, limit: 3 }),
      marketplaceService.getItems({ search: q, limit: 3 }),
    ]);

    jobs.forEach((j) =>
      suggestions.push({
        type: "job",
        label: j.title,
        subLabel: `Job · ${j.companyName} · ${j.city}`,
        redirectUrl: slugController.getJobUrl(j.slug),
      })
    );
    properties.forEach((p) =>
      suggestions.push({
        type: "property",
        label: p.title,
        subLabel: `${p.listingType} · ${p.locality}, ${p.city}`,
        redirectUrl: slugController.getPropertyUrl(p.slug),
      })
    );
    items.forEach((m) =>
      suggestions.push({
        type: "marketplace",
        label: m.title,
        subLabel: `Marketplace · ${m.city}`,
        redirectUrl: slugController.getMarketplaceUrl(m.slug),
      })
    );

    return suggestions.slice(0, 10);
  },

  async resolveQuery(rawQuery: string, selectedCity?: string): Promise<SearchResolutionResult> {
    const q = rawQuery.trim().toLowerCase();
    if (!q) {
      return { intent: "keyword_search", listings: [], total: 0 };
    }

    // Detect `"{category} in {city}"` pattern
    const inSplit = q.split(/\s+in\s+/i);
    if (inSplit.length === 2) {
      const catPart = inSplit[0].trim();
      const cityPart = inSplit[1].trim();
      const matchedCat = MOCK_CATEGORIES.find(
        (c) => c.name.toLowerCase().includes(catPart) || c.slug.includes(catPart.replace(/\s+/g, "-"))
      );
      const matchedCity = MOCK_CITIES.find(
        (c) => c.name.toLowerCase().includes(cityPart) || c.slug.includes(cityPart.replace(/\s+/g, "-"))
      );
      if (matchedCat && matchedCity) {
        return {
          intent: "category_city",
          redirectUrl: slugController.getCategoryUrl(matchedCat.slug, matchedCity.slug),
          listings: [],
          total: 0,
        };
      }
    }

    // Detect exact category match
    const exactCategory = MOCK_CATEGORIES.find(
      (c) => c.name.toLowerCase() === q || c.slug === q.replace(/\s+/g, "-")
    );
    if (exactCategory) {
      return {
        intent: "category",
        redirectUrl: slugController.getCategoryUrl(
          exactCategory.slug,
          selectedCity ? selectedCity.toLowerCase().replace(/\s+/g, "-") : undefined
        ),
        listings: [],
        total: 0,
      };
    }

    // Search businesses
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
