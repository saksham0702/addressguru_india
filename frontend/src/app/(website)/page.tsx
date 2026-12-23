import React from "react";
import {
  fetchApprovedMarketplace,
  fetchApprovedProperties,
  fetchPublicCategories,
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

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [businesses, categories, properties, marketplaceItems] = await Promise.all([
    fetchRecentBusinesses(10),
    fetchPublicCategories("business"),
    fetchApprovedProperties(10),
    fetchApprovedMarketplace(10),
  ]);

  return (
    <div className="h-auto flex flex-col items-center w-full justify-center hide-scroll overflow-x-clip bg-[#F8F7F7]">
      {/* Exact AE Banner1: w-full 2xl:w-[80%] h-[290px] bg-blue-700 */}
      <HeroBanner />

      {/* Exact AE Center White Container */}
      <div className="flex flex-col xl:w-[80%] bg-white w-full">
        {/* Popular Categories */}
        <div className="flex-col px-2 text-xl font-semibold">
          <h2 className="text-center max-md:text-left max-md:pl-2 max-md:text-lg w-full lg:my-6 max-md:mt-5 text-[#212121]">
            Popular Categories
          </h2>
          <PopularCategoriesSection categories={categories} />

          {/* Mobile Ad Banner matching AE */}
          <div className="w-full max-h-55 md:hidden p-2">
            <div className="border border-gray-100 w-full h-full flex items-center justify-center">
              <img
                src="/assets/ads-img-small.png"
                alt="Promote Business on AddressGuru India"
                className="object-contain h-full w-full"
              />
            </div>
          </div>

          {/* Popular Home Services */}
          <h2 className="mt-4 mb-2 text-[#212121] max-md:text-lg max-md:pl-2 pl-5">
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
