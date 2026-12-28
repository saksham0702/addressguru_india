"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShoppingBag, Search, SlidersHorizontal, X } from "lucide-react";
import { marketplaceService } from "@/services/marketplace.service";
import type { Category, MarketplaceListing } from "@/types";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";

interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
import { ClassifiedsFilters } from "@/components/website/ClassifiedsFilters";
import { RecentListingCard } from "@/components/website/RecentListingCard";

const PER_PAGE = 12; // Exact 3x4 on lg, 4x3 on md, 6x2 on mobile — ZERO empty slots!

interface Props {
  initialItems: MarketplaceListing[];
  initialPagination: PaginationMeta;
  categories: Category[];
  conditions?: string[];
  initialCategorySlug?: string;
  initialCondition?: string;
  initialSearch?: string;
}

export function MarketplaceDirectoryClient({
  initialItems,
  initialPagination,
  categories,
  conditions = [],
  initialCategorySlug = "",
  initialCondition = "",
  initialSearch = "",
}: Props) {
  const router = useRouter();
  const [items, setItems] = useState<MarketplaceListing[]>(initialItems);
  const [totalItems, setTotalItems] = useState(initialPagination.total);
  const [totalPages, setTotalPages] = useState(Math.max(1, initialPagination.totalPages));
  const [page, setPage] = useState(initialPagination.page || 1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Only show parent categories cleanly in the sidebar
  const filterCategories = useMemo(
    () =>
      categories
        .filter((c) => !(c as any).parentId)
        .map((c) => ({
          id: String(c.id),
          name: c.name,
          slug: c.slug,
        })),
    [categories]
  );

  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    initialCategorySlug ? [initialCategorySlug] : []
  );
  const [selectedCondition, setSelectedCondition] = useState(initialCondition);
  const [searchInput, setSearchInput] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const lastFetchedKeyRef = useRef(
    JSON.stringify({
      category: initialCategorySlug,
      condition: initialCondition,
      search: initialSearch.trim(),
      page: initialPagination.page || 1,
    })
  );

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchInput.trim()), 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    const activeCat = selectedCategories.length === 1 ? selectedCategories[0] : "";
    const nextKey = JSON.stringify({
      category: activeCat,
      condition: selectedCondition,
      search: debouncedSearch,
      page,
    });
    if (nextKey === lastFetchedKeyRef.current) {
      return;
    }
    lastFetchedKeyRef.current = nextKey;

    let active = true;
    setLoading(true);
    setError(null);

    const qs = new URLSearchParams();
    if (activeCat) qs.set("category", activeCat);
    if (selectedCondition) qs.set("condition", selectedCondition);
    if (debouncedSearch) qs.set("search", debouncedSearch);
    if (page > 1) qs.set("page", String(page));
    router.replace(qs.toString() ? `/marketplace?${qs.toString()}` : "/marketplace", {
      scroll: false,
    });

    marketplaceService
      .getItems({
        status: "APPROVED",
        isPublished: true,
        category: activeCat || undefined,
        condition: selectedCondition || undefined,
        search: debouncedSearch || undefined,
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
        if (!active) return;
        setError("Could not load marketplace items right now. Please try again.");
        setItems([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedCategories, selectedCondition, debouncedSearch, page, router]);

  const safePage = Math.min(page, totalPages);

  const toggleCategory = (catSlug: string) => {
    setPage(1);
    setSelectedCategories((prev) => (prev.includes(catSlug) ? [] : [catSlug]));
  };

  const resetAll = () => {
    setPage(1);
    setSelectedCategories([]);
    setSelectedCondition("");
    setSearchInput("");
    setDebouncedSearch("");
  };

  const goToPage = (nextPage: number) => {
    setPage(nextPage);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <div className="bg-white min-h-screen pb-14">
      <div className="w-full mx-auto bg-white p-4 md:p-6 space-y-5">
        {/* Sticky Desktop Header */}
        <div className="md:sticky md:top-[70px] z-30 bg-white -mx-4 md:-mx-6 px-4 md:px-6 pt-1 pb-3 border-b border-gray-100 relative space-y-3">
          <Breadcrumbs items={[{ label: "Marketplace India" }]} />

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-lg md:text-xl font-bold text-[#1A1A1A] flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-[#FF6E04]" />
                <span>India Marketplace — Buy &amp; Sell Pre-Owned Goods</span>
              </h1>
              <p className="text-xs text-gray-500 mt-0.5">
                Showing <span className="font-bold text-gray-900">{totalItems.toLocaleString()}</span> verified classifieds across India
              </p>
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto">
              <div className="relative flex-1 md:w-72">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => {
                    setSearchInput(e.target.value);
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

        {/* Slightly narrower Category-Only Filter Sidebar + Exact 4-col Grid */}
        <div className="flex gap-5 items-start">
          <div className="w-[19%] min-w-[190px] max-w-[235px] max-md:hidden sticky top-[190px] self-start max-h-[calc(100vh-205px)] overflow-y-auto orange-scrollbar">
            <ClassifiedsFilters
              mode="marketplace"
              categories={filterCategories}
              conditions={conditions}
              selectedCategories={selectedCategories}
              selectedCondition={selectedCondition}
              onToggleCategory={toggleCategory}
              onChangeCondition={(c) => {
                setSelectedCondition(c);
                setPage(1);
              }}
              onResetFilters={resetAll}
            />
          </div>

          <div className="flex-1 min-w-0 space-y-5">
            {error ? (
              <div className="border border-red-200 bg-red-50 rounded-xl p-8 text-center space-y-2">
                <p className="text-sm font-bold text-red-700">{error}</p>
                <button
                  type="button"
                  onClick={() => goToPage(page)}
                  className="px-4 py-2 rounded-lg bg-[#FF6E04] text-white text-xs font-bold cursor-pointer"
                >
                  Retry
                </button>
              </div>
            ) : loading ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {Array.from({ length: PER_PAGE }).map((_, i) => (
                  <div key={i} className="h-[320px] rounded-xl bg-gray-100 animate-pulse" />
                ))}
              </div>
            ) : items.length > 0 ? (
              <>
                {/* True responsive CSS grid: 2 cols mobile, 3 cols tablet, 4 cols desktop — 12 items fill every row completely */}
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                  {items.map((item) => (
                    <RecentListingCard key={item.id} data={item} width="100%" />
                  ))}
                </div>

                {/* Full-width CTA banner below the grid */}
                <div className="bg-[#DAECFD] border border-blue-200/70 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="text-[11px] font-bold uppercase text-[#1861BF]">
                      Sell Directly Zero Fee
                    </span>
                    <h3 className="text-base md:text-lg font-extrabold text-[#1A1A1A] mt-0.5">
                      Looking For Genuine <strong>Buyers</strong>?
                    </h3>
                    <p className="text-xs text-gray-600 mt-1">
                      Post Your Ads Today &amp; connect instantly with verified buyers across India.
                    </p>
                  </div>
                  <Link
                    href="/dashboard/marketplace-listing"
                    className="inline-block text-center shrink-0 py-2.5 px-5 rounded-lg bg-[#FF6E04] hover:bg-orange-600 text-white text-xs font-bold shadow-xs transition"
                  >
                    Post Your Ads Today →
                  </Link>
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

            {/* Pagination */}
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
                    onClick={() => goToPage(Math.max(1, safePage - 1))}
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
                        onClick={() => goToPage(p)}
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
                    onClick={() => goToPage(Math.min(totalPages, safePage + 1))}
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
              conditions={conditions}
              selectedCategories={selectedCategories}
              selectedCondition={selectedCondition}
              onToggleCategory={toggleCategory}
              onChangeCondition={(c) => {
                setSelectedCondition(c);
                setPage(1);
              }}
              onResetFilters={resetAll}
            />
          </div>
        </div>
      )}
    </div>
  );
}
