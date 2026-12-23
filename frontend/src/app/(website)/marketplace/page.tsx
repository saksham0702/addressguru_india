"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ShoppingBag, Search, SlidersHorizontal, X } from "lucide-react";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { marketplaceService } from "@/services/marketplace.service";
import { MarketplaceListing } from "@/types";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";
import { ClassifiedsFilters } from "@/components/website/ClassifiedsFilters";
import { RecentListingCard } from "@/components/website/RecentListingCard";

const PER_PAGE = 9;

export default function MarketplacePage() {
  const { categories, cities } = useClassifieds();

  const [items, setItems] = useState<MarketplaceListing[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedCities, setSelectedCities] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const marketplaceCats = useMemo(
    () => categories.filter((c) => String(c.type || "").toLowerCase() === "marketplace"),
    [categories]
  );

  const filterCategories = useMemo(
    () =>
      marketplaceCats.map((c) => ({
        id: String(c.id),
        name: c.name,
        slug: c.slug,
      })),
    [marketplaceCats]
  );

  React.useEffect(() => {
    let active = true;
    setLoading(true);
    const activeCat = selectedCategories.length === 1
      ? marketplaceCats.find((c) => c.name === selectedCategories[0] || c.slug === selectedCategories[0])?.slug
      : undefined;
    const activeCity = selectedCities.length === 1
      ? cities.find((c) => c.name === selectedCities[0] || c.slug === selectedCities[0])?.slug || selectedCities[0]
      : undefined;
    marketplaceService
      .getItems({
        status: "APPROVED",
        isPublished: true,
        category: activeCat,
        city: activeCity,
        search: search.trim() || undefined,
        page,
        limit: PER_PAGE,
      } as any)
      .then((res) => {
        if (!active) return;
        setItems(Array.isArray(res.items) ? res.items : []);
        setTotalItems(res.total || 0);
        setTotalPages(Math.max(1, res.totalPages || 1));
      })
      .catch(() => {
        if (active) {
          setItems([]);
          setTotalItems(0);
          setTotalPages(1);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedCategories, selectedCities, search, page, marketplaceCats, cities]);

  const filtered = items;
  const safePage = Math.min(page, totalPages);
  const paginated = items;

  const toggleCategory = (cat: string) => {
    setPage(1);
    setSelectedCategories((prev) => (prev.includes(cat) ? [] : [cat]));
  };

  const toggleCity = (city: string) => {
    setPage(1);
    setSelectedCities((prev) => (prev.includes(city) ? [] : [city]));
  };

  const resetAll = () => {
    setPage(1);
    setSelectedCategories([]);
    setSelectedCities([]);
    setSearch("");
  };

  return (
    <div className="bg-[#F8F7F7] min-h-screen pb-14 pt-3">
      {/* Exact AE White Container: md:w-[85%] lg:w-[80%] mx-auto bg-white rounded-xl */}
      <div className="w-full xl:w-[80%] mx-auto bg-white rounded-xl p-4 md:p-6 shadow-2xs space-y-5">
        {/* Sticky Desktop Header with Whitish Bottom Fade */}
        <div className="md:sticky md:top-[70px] z-30 bg-white -mx-4 md:-mx-6 px-4 md:px-6 pt-1 pb-3 border-b border-gray-100 relative space-y-3">
          <Breadcrumbs items={[{ label: "Marketplace India" }]} />

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-lg md:text-xl font-bold text-[#1A1A1A] flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-[#FF6E04]" />
                <span>India Marketplace — Buy &amp; Sell Pre-Owned Goods</span>
              </h1>
              <p className="text-xs text-gray-500 mt-0.5">
                Showing <span className="font-bold text-gray-900">{totalItems}</span> verified classifieds across India
              </p>
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto">
              <div className="relative flex-1 md:w-72">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search electronics, furniture, car..."
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-gray-300 focus:outline-none focus:border-[#FF6E04] bg-gray-50"
                />
              </div>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="md:hidden inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-gray-300 text-xs font-semibold text-gray-700"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" /> Filter
              </button>
            </div>
          </div>

          <div className="hidden md:block pointer-events-none absolute left-0 right-0 -bottom-5 h-5 bg-gradient-to-b from-white via-white/85 to-transparent" />
        </div>

        <div className="flex gap-5 items-start">
          <div className="w-[24%] max-md:hidden sticky top-[190px] self-start max-h-[calc(100vh-205px)] overflow-y-auto orange-scrollbar">
            <ClassifiedsFilters
              mode="marketplace"
              categories={filterCategories}
              cities={cities}
              selectedCategories={selectedCategories}
              selectedCities={selectedCities}
              onToggleCategory={toggleCategory}
              onToggleCity={toggleCity}
              onResetFilters={resetAll}
            />
          </div>

          <div className="flex-1 min-w-0 space-y-5">
            {loading ? (
              <>
                <div className="md:hidden w-full grid grid-cols-2 gap-2">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="h-[260px] rounded-xl bg-gray-100 animate-pulse" />
                  ))}
                </div>
                <div className="hidden md:flex flex-wrap gap-3 w-full">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <div key={i} className="w-[23.7%] min-w-[180px] h-[355px] rounded-xl bg-gray-100 animate-pulse" />
                  ))}
                </div>
              </>
            ) : paginated.length > 0 ? (
              <>
                {/* Mobile 2-column grid matching AE */}
                <div className="md:hidden w-full grid grid-cols-2 gap-2.5">
                  {paginated.map((item) => (
                    <RecentListingCard key={item.id} data={item} />
                  ))}
                </div>

                {/* Desktop 4-per-row wrap matching AE (23.7% width) */}
                <div className="hidden md:flex flex-wrap gap-3 w-full">
                  {paginated.map((item) => (
                    <RecentListingCard key={item.id} data={item} width="23.7%" />
                  ))}

                  {/* AE #DAECFD "Looking For Buyer / Post Your Ads Today" CTA Card */}
                  <div className="md:h-[275px] md:w-[23.7%] min-w-[180px] p-4 rounded-xl 2xl:h-[350px] bg-[#DAECFD] border border-blue-200/70 flex flex-col justify-between">
                    <div>
                      <span className="text-[11px] font-bold uppercase text-[#1861BF]">
                        Sell Directly Zero Fee
                      </span>
                      <h3 className="text-lg font-extrabold text-[#1A1A1A] mt-2 leading-tight">
                        Looking For <strong>Buyer</strong>?
                      </h3>
                      <p className="text-xs text-gray-600 mt-2 leading-relaxed">
                        Post Your Ads Today &amp; connect instantly with verified buyers across India.
                      </p>
                    </div>
                    <Link
                      href="/dashboard/marketplace-listing"
                      className="inline-block text-center py-2.5 px-3 rounded-lg bg-[#FF6E04] hover:bg-orange-600 text-white text-xs font-bold shadow-xs transition"
                    >
                      Post Your Ads Today
                    </Link>
                  </div>
                </div>
              </>
            ) : (
              <div className="border border-dashed border-gray-200 rounded-xl p-12 text-center space-y-3">
                <p className="text-sm font-bold text-gray-800">No items match your filters</p>
                <button
                  type="button"
                  onClick={resetAll}
                  className="px-5 py-2 rounded-lg bg-[#FF6E04] text-white text-xs font-bold cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            )}

            {/* AE Pagination */}
            {totalPages > 1 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-gray-100">
                <p className="text-xs text-gray-500">
                  Showing {(safePage - 1) * PER_PAGE + 1} to{" "}
                  {Math.min(safePage * PER_PAGE, totalItems)} of {totalItems} items
                </p>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={safePage === 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-gray-300 bg-white disabled:opacity-40 cursor-pointer"
                  >
                    Previous
                  </button>
                  {Array.from(
                    { length: Math.min(7, totalPages) },
                    (_, i) => Math.max(1, Math.min(totalPages - 6, safePage - 3)) + i
                  )
                    .filter((p) => p >= 1 && p <= totalPages)
                    .map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setPage(p)}
                        className={`w-8 h-8 text-xs font-bold rounded-lg border cursor-pointer ${
                          safePage === p
                            ? "bg-orange-500 border-orange-500 text-white"
                            : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  <button
                    type="button"
                    disabled={safePage === totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-gray-300 bg-white disabled:opacity-40 cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filters Drawer */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex justify-end md:hidden"
          onClick={() => setMobileFiltersOpen(false)}
        >
          <div
            className="w-80 max-w-full bg-white h-full p-4 overflow-y-auto space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b pb-2">
              <span className="text-sm font-bold">Filter Marketplace</span>
              <button type="button" onClick={() => setMobileFiltersOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <ClassifiedsFilters
              mode="marketplace"
              categories={filterCategories}
              cities={cities}
              selectedCategories={selectedCategories}
              selectedCities={selectedCities}
              onToggleCategory={toggleCategory}
              onToggleCity={toggleCity}
              onResetFilters={resetAll}
            />
          </div>
        </div>
      )}
    </div>
  );
}
