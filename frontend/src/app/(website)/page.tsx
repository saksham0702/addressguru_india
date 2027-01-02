import React from "react";
import {
  fetchApprovedMarketplace,
  fetchApprovedProperties,
  fetchPublicCategories,
  fetchPublicLiveCounts,
  fetchRecentBusinesses,
} from "@/lib/server/publicApi";
import { HeroBanner } from "@/components/website/HeroBanner";
import {
  PopularCategoriesSection,
  PopularServicesSection,
  RecentShowcaseSections,
  PropertyShowcaseSection,
  CustomersSection,
  LastBannerSection,
} from "@/components/website/HomeSections";

export const revalidate = 60;

export default async function HomePage() {
  const [businesses, categories, properties, marketplaceItems, liveCounts] = await Promise.all([
    fetchRecentBusinesses(10),
    fetchPublicCategories("business"),
    fetchApprovedProperties(10),
    fetchApprovedMarketplace(10),
    fetchPublicLiveCounts(),
  ]);

  const topCategories = categories
    .filter((c) => !(c as any).parentId && !/test/i.test(c.name || ""))
    .sort((a, b) => {
      const aPop = (a as any).isPopular ? 1 : 0;
      const bPop = (b as any).isPopular ? 1 : 0;
      if (aPop !== bPop) return bPop - aPop;
      const aIcon = a.iconSvg || a.image || a.iconPng ? 1 : 0;
      const bIcon = b.iconSvg || b.image || b.iconPng ? 1 : 0;
      if (aIcon !== bIcon) return bIcon - aIcon;
      return (a.name || "").localeCompare(b.name || "");
    })
    .map((c, idx) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      type: c.type,
      image: c.image,
      iconPng: c.iconPng,
      // Keep inline SVG only for the visible homepage tiles; "View More" drawer hydrates full SVGs lazily on click.
      iconSvg: idx < 20 ? c.iconSvg : undefined,
      icon: c.icon,
      isPopular: Boolean((c as any).isPopular),
      subCategories: [],
    })) as any;

  return (
    <div className="h-auto flex flex-col items-center w-full justify-center hide-scroll overflow-x-clip bg-white">
      {/* Banner1 */}
      <HeroBanner initialCounts={liveCounts} />

      {/* Unified White Content Container */}
      <div className="flex flex-col bg-white w-full">
        {/* Popular Categories */}
        <div className="flex-col px-2 md:px-4 text-xl font-semibold">
          <h2 className="text-center max-md:text-left max-md:pl-2 max-md:text-lg w-full lg:my-6 max-md:mt-5 text-[#212121]">
            Popular Categories
          </h2>
          <PopularCategoriesSection categories={topCategories} />

          {/* Mobile Ad Banner matching AE */}
          <div className="w-full max-h-55 md:hidden p-2">
            <div className="border border-gray-100 w-full h-full flex items-center justify-center">
              <img
                src="/assets/ads-img-small.webp"
                alt="Promote Business on AddressGuru India"
                width={500}
                height={220}
                loading="lazy"
                decoding="async"
                className="object-contain h-full w-full"
              />
            </div>
          </div>

          {/* Popular Home Services */}
          <h2 className="mt-6 mb-2 text-[#212121] max-md:text-lg max-md:pl-2 pl-4">
            Popular Home Services
          </h2>
          <div>
            <PopularServicesSection />
          </div>
        </div>

        <RecentShowcaseSections
          businesses={businesses}
          properties={properties}
          marketplaceItems={marketplaceItems}
        />

        <PropertyShowcaseSection />

        <CustomersSection />

        <LastBannerSection />
      </div>
    </div>
  );
}
