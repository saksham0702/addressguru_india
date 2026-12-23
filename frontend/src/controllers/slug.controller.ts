import { businessService } from "@/services/business.service";
import { catalogService } from "@/services/catalog.service";
import { MOCK_CATEGORIES, MOCK_CITIES } from "@/data/mock";
import { BusinessListing, Category, LocationCity } from "@/types";

export type RootSlugResolution =
  | { kind: "business"; listing: BusinessListing }
  | { kind: "category"; category: Category; listings: BusinessListing[] }
  | { kind: "city"; city: LocationCity; listings: BusinessListing[] }
  | { kind: "not_found" };

/**
 * URL Builder & Root Slug Controller
 * Enforces exact SEO URL rules matching AddressGuru AE/India:
 *   - Business listing detail -> `/{slug}`
 *   - Category + City list    -> `/{categorySlug}/{citySlug}`
 *   - Jobs list / detail      -> `/jobs` and `/jobs/{slug}`
 *   - Marketplace list/detail -> `/marketplace` and `/marketplace/{slug}`
 *   - Properties list/detail  -> `/properties` and `/properties/{slug}`
 */
export const slugController = {
  getBusinessUrl(slug: string): string {
    return `/${slug.replace(/^\/+/, "")}`;
  },

  getCategoryUrl(categorySlug: string, citySlug?: string): string {
    const cleanCat = categorySlug.toLowerCase().replace(/\s+/g, "-");
    if (citySlug) {
      return `/${cleanCat}/${citySlug.toLowerCase().replace(/\s+/g, "-")}`;
    }
    return `/${cleanCat}`;
  },

  getJobUrl(slug: string): string {
    return `/jobs/${slug.replace(/^\/+/, "")}`;
  },

  getMarketplaceUrl(slug: string): string {
    return `/marketplace/${slug.replace(/^\/+/, "")}`;
  },

  getPropertyUrl(slug: string): string {
    return `/properties/${slug.replace(/^\/+/, "")}`;
  },

  /**
   * Resolves `/{slug}` using the same priority order as `pages/[slug].js`:
   *   1. Exact business listing slug -> Full Business Details Page
   *   2. Category slug -> Category Directory Page
   *   3. City slug -> City Directory Page
   *   4. Otherwise -> not_found
   */
  async resolveRootSlug(
    slug: string,
    allListings?: BusinessListing[],
    categories?: Category[],
    cities?: LocationCity[],
    forEdit = false
  ): Promise<RootSlugResolution> {
    const normalized = slug.toLowerCase().trim();

    // 1. Check live / state business store first
    const matchedInState = allListings?.find(
      (b) => b.slug.toLowerCase() === normalized || b.id === slug
    );
    if (matchedInState) {
      return { kind: "business", listing: matchedInState };
    }

    const matchedBusiness = await businessService.getListingBySlug(normalized, forEdit).catch(() => null);
    if (matchedBusiness) {
      return { kind: "business", listing: matchedBusiness };
    }

    // 2. Check category slug (live categories first, fallback to mock)
    const catPool =
      categories && categories.length > 0
        ? categories
        : await catalogService.getCategories().catch(() => MOCK_CATEGORIES);
    const matchedCategory = (catPool.length > 0 ? catPool : MOCK_CATEGORIES).find(
      (c) => c.slug.toLowerCase() === normalized
    );
    if (matchedCategory) {
      const pool = allListings || (await businessService.getListings({ status: "approved" })).listings;
      const catListings = pool.filter((b) => {
        if (b.status !== "approved") return false;
        const cs = typeof b.category === "object" ? b.category.slug : b.category;
        return cs.toLowerCase() === matchedCategory.slug.toLowerCase();
      });
      return { kind: "category", category: matchedCategory, listings: catListings };
    }

    // 3. Check city slug (live cities first, fallback to mock)
    const cityPool =
      cities && cities.length > 0
        ? cities
        : await catalogService.getCities().catch(() => MOCK_CITIES);
    const matchedCity = (cityPool.length > 0 ? cityPool : MOCK_CITIES).find(
      (c) => c.slug.toLowerCase() === normalized
    );
    if (matchedCity) {
      const pool = allListings || (await businessService.getListings({ status: "approved" })).listings;
      const cityListings = pool.filter(
        (b) => b.status === "approved" && b.city.toLowerCase().includes(matchedCity.name.toLowerCase())
      );
      return { kind: "city", city: matchedCity, listings: cityListings };
    }

    return { kind: "not_found" };
  },
};
