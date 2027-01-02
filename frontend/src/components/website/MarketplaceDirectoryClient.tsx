"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { marketplaceService } from "@/services/marketplace.service";
import type { Category, MarketplaceListing } from "@/types";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";
import { MarketplaceGridCard } from "@/components/website/MarketplaceGridCard";

interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

const PER_PAGE = 12;

type SortKey = "newest" | "price_asc" | "price_desc";

interface Props {
  initialItems: MarketplaceListing[];
  initialPagination: PaginationMeta;
  categories: Category[];
  conditions?: string[];
  initialCategorySlug?: string;
  initialCondition?: string;
  initialSearch?: string;
}

/**
 * Stand-out, highly readable Marketplace directory combining OLX / Facebook Marketplace
 * structure with subtle AddressGuru India accents.
 */
export function MarketplaceDirectoryClient({
  initialItems,
  initialPagination,
  categories,
  conditions = ["New", "Used"],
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
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [sortKey, setSortKey] = useState<SortKey>("newest");

  const filterCategories = useMemo(
    () =>
      categories
        .filter((c) => !(c as any).parentId)
        .map((c) => ({
          id: String(c.id),
          name: c.name,
          slug: c.slug,
        }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [categories]
  );

  const conditionOptions = useMemo(() => {
    const cleaned = (conditions.length > 0 ? conditions : ["New", "Used"])
      .map((c) => String(c || "").trim())
      .filter(Boolean);
    return Array.from(new Set(cleaned));
  }, [conditions]);

  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategorySlug);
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
    const nextKey = JSON.stringify({
      category: selectedCategory,
      condition: selectedCondition,
      search: debouncedSearch,
      page,
    });
    if (nextKey === lastFetchedKeyRef.current) return;
    lastFetchedKeyRef.current = nextKey;

    let active = true;
    setLoading(true);
    setError(null);

    const qs = new URLSearchParams();
    if (selectedCategory) qs.set("category", selectedCategory);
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
        category: selectedCategory || undefined,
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
  }, [selectedCategory, selectedCondition, debouncedSearch, page, router]);

  const sortedItems = useMemo(() => {
    if (sortKey === "newest") return items;
    const copy = [...items];
    copy.sort((a, b) => {
      const pa = Number(a.price) || 0;
      const pb = Number(b.price) || 0;
      if (pa === 0 && pb > 0) return 1;
      if (pb === 0 && pa > 0) return -1;
      return sortKey === "price_asc" ? pa - pb : pb - pa;
    });
    return copy;
  }, [items, sortKey]);

  const safePage = Math.min(page, totalPages);
  const hasActiveFilters = Boolean(selectedCategory || selectedCondition || searchInput.trim());
  const activeCategoryName =
    filterCategories.find((c) => c.slug === selectedCategory)?.name || "Marketplace";

  const toggleSave = (id: string) => {
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectCategory = (slug: string) => {
    setPage(1);
    setSelectedCategory((prev) => (prev === slug ? "" : slug));
  };

  const resetAll = () => {
    setPage(1);
    setSelectedCategory("");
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

  const renderSidebarContent = (onPick?: () => void) => (
    <div className="space-y-5">
      {/* Search */}
      <div>
        <label
          htmlFor="mkt-sidebar-search"
          className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-2"
        >
          Search Listings
        </label>
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            id="mkt-sidebar-search"
            type="text"
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setPage(1);
            }}
            placeholder="Cars, mobiles, sofa..."
            className="w-full pl-9 pr-7 py-2 text-[13px] rounded-md bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#FF6E04] outline-none text-slate-800 placeholder:text-slate-400 transition"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                setDebouncedSearch("");
                setPage(1);
              }}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Condition */}
      <div className="pt-4 border-t border-slate-100">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2.5">
          Condition
        </p>
        <div className="grid grid-cols-3 bg-slate-100 p-1 rounded-md gap-1">
          <button
            type="button"
            onClick={() => {
              setSelectedCondition("");
              setPage(1);
              onPick?.();
            }}
            className={`py-1.5 rounded text-xs font-semibold transition cursor-pointer ${
              !selectedCondition
                ? "bg-white text-slate-900 shadow-2xs ring-1 ring-slate-200"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            All
          </button>
          {conditionOptions.slice(0, 2).map((cond) => {
            const active = selectedCondition.toLowerCase() === cond.toLowerCase();
            return (
              <button
                key={cond}
                type="button"
                onClick={() => {
                  setSelectedCondition(active ? "" : cond);
                  setPage(1);
                  onPick?.();
                }}
                className={`py-1.5 rounded text-xs font-semibold transition cursor-pointer truncate px-1 ${
                  active
                    ? "bg-white text-[#e56200] shadow-2xs ring-1 ring-orange-200"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {cond}
              </button>
            );
          })}
        </div>
      </div>

      {/* Categories */}
      <div className="pt-4 border-t border-slate-100">
        <div className="flex items-center justify-between mb-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Categories
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                resetAll();
                onPick?.();
              }}
              className="text-[11px] font-semibold text-[#e56200] hover:underline cursor-pointer"
            >
              Reset all
            </button>
          )}
        </div>
        <nav className="space-y-0.5" aria-label="Marketplace categories">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory("");
              setPage(1);
              onPick?.();
            }}
            className={`w-full text-left px-3 py-2 rounded-md text-[13.5px] transition cursor-pointer border-l-2 ${
              !selectedCategory
                ? "border-[#FF6E04] bg-orange-50/70 text-slate-900 font-semibold"
                : "border-transparent text-slate-700 hover:bg-slate-50 hover:text-slate-900 font-medium"
            }`}
          >
            All Categories
          </button>
          {filterCategories.map((cat) => {
            const active = selectedCategory === cat.slug;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  selectCategory(cat.slug);
                  onPick?.();
                }}
                className={`w-full text-left px-3 py-2 rounded-md text-[13.5px] transition cursor-pointer border-l-2 truncate ${
                  active
                    ? "border-[#FF6E04] bg-orange-50/70 text-slate-900 font-semibold"
                    : "border-transparent text-slate-700 hover:bg-slate-50 hover:text-slate-900 font-normal"
                }`}
                title={cat.name}
              >
                {cat.name}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Subtle Buyer Trust Block */}
      <div className="pt-4 border-t border-slate-100 space-y-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
          Direct Local Deals
        </p>
        <ul className="space-y-1.5 text-[12px] text-slate-600">
          <li className="flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            Verified seller contacts
          </li>
          <li className="flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            Zero brokerage or commission
          </li>
          <li className="flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            Chat &amp; inspect before paying
          </li>
        </ul>
      </div>
    </div>
  );

  return (
    <div className="bg-slate-50/70 min-h-screen pb-14">
      <div className="w-full px-2.5 md:px-4 pt-2 md:pt-3 space-y-3 md:space-y-4">
        {/* Refined Editorial Page Header (flush on mobile so title & cards align on one left edge) */}
        <header className="bg-transparent md:bg-white border-0 md:border md:border-slate-200 md:rounded-lg px-0 md:px-5 pt-1 md:pt-3.5 pb-0 overflow-hidden">
          <Breadcrumbs items={[{ label: "Marketplace India" }]} />

          <div className="mt-2 md:mt-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 md:gap-3 pb-3 md:pb-3.5">
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-xl md:text-[24px] font-bold text-slate-900 tracking-tight">
                  {activeCategoryName}
                </h1>
                <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-700 tabular-nums">
                  {totalItems.toLocaleString("en-IN")} listings
                </span>
              </div>
              <p className="text-[13px] text-slate-500 mt-1">
                Buy and sell pre-owned cars, electronics, furniture, bikes &amp; everyday essentials directly from local sellers.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="lg:hidden inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-slate-300 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" /> Filters
              </button>
              <Link
                href="/dashboard/marketplace-listing"
                className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-md bg-[#FF6E04] hover:bg-[#e56200] text-white text-xs font-semibold transition whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                Sell an Item
              </Link>
            </div>
          </div>

          {/* Clean horizontal Category Tabs bar */}
          <div className="flex items-center gap-1 overflow-x-auto border-t border-slate-100 pt-1 mx-0 md:-mx-5 px-0 md:px-5 no-scrollbar">
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("");
                setPage(1);
              }}
              className={`px-3 py-2.5 text-[12.5px] whitespace-nowrap border-b-2 transition cursor-pointer ${
                !selectedCategory
                  ? "border-[#FF6E04] text-slate-900 font-semibold"
                  : "border-transparent text-slate-600 hover:text-slate-900 font-medium"
              }`}
            >
              All Items
            </button>
            {filterCategories.map((cat) => {
              const active = selectedCategory === cat.slug;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => selectCategory(cat.slug)}
                  className={`px-3 py-2.5 text-[12.5px] whitespace-nowrap border-b-2 transition cursor-pointer ${
                    active
                      ? "border-[#FF6E04] text-slate-900 font-semibold"
                      : "border-transparent text-slate-600 hover:text-slate-900 font-medium"
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
        </header>

        {/* Main 2-Column Workspace */}
        <div className="flex gap-4 items-start">
          {/* Desktop Left Rail */}
          <aside className="hidden lg:block w-[240px] shrink-0 sticky top-[82px] self-start bg-white border border-slate-200 rounded-lg p-4 max-h-[calc(100vh-98px)] overflow-y-auto">
            {renderSidebarContent()}
          </aside>

          {/* Right Listings Column */}
          <div className="flex-1 min-w-0 space-y-4">
            {/* Compact Toolbar: Result Count + Active Filter Chips + Sort */}
            <div className="bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <span className="text-[12.5px] text-slate-600 tabular-nums whitespace-nowrap">
                  {totalItems > 0 ? (
                    <>
                      Showing{" "}
                      <strong className="text-slate-900">
                        {(safePage - 1) * PER_PAGE + 1}–{Math.min(safePage * PER_PAGE, totalItems)}
                      </strong>{" "}
                      of <strong className="text-slate-900">{totalItems.toLocaleString("en-IN")}</strong>
                    </>
                  ) : (
                    "0 listings"
                  )}
                </span>

                {selectedCategory && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory("");
                      setPage(1);
                    }}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-orange-50 border border-orange-200 text-[11px] font-semibold text-[#c95500] cursor-pointer hover:bg-orange-100"
                  >
                    {activeCategoryName}
                    <X className="w-3 h-3" />
                  </button>
                )}

                {selectedCondition && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCondition("");
                      setPage(1);
                    }}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-700 cursor-pointer hover:bg-slate-200"
                  >
                    Condition: {selectedCondition}
                    <X className="w-3 h-3" />
                  </button>
                )}

                {debouncedSearch && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchInput("");
                      setDebouncedSearch("");
                      setPage(1);
                    }}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-700 cursor-pointer hover:bg-slate-200"
                  >
                    &ldquo;{debouncedSearch}&rdquo;
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <label htmlFor="mkt-sort" className="text-[11.5px] text-slate-500 whitespace-nowrap">
                  Sort by:
                </label>
                <select
                  id="mkt-sort"
                  value={sortKey}
                  onChange={(e) => setSortKey(e.target.value as SortKey)}
                  className="text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 outline-none focus:border-[#FF6E04] cursor-pointer"
                >
                  <option value="newest">Newest First</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                </select>
              </div>
            </div>

            {/* Cards Grid */}
            {error ? (
              <div className="border border-red-200 bg-white rounded-lg p-10 text-center space-y-2.5">
                <p className="text-sm font-semibold text-red-700">{error}</p>
                <button
                  type="button"
                  onClick={() => goToPage(page)}
                  className="px-4 py-2 rounded-md bg-[#FF6E04] hover:bg-[#e56200] text-white text-xs font-semibold cursor-pointer"
                >
                  Retry
                </button>
              </div>
            ) : loading ? (
              <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-3.5 md:gap-4">
                {Array.from({ length: PER_PAGE }).map((_, i) => (
                  <div key={i} className="bg-white rounded-lg border border-slate-200 overflow-hidden">
                    <div className="aspect-[4/3] bg-slate-100 animate-pulse" />
                    <div className="p-3.5 space-y-2.5">
                      <div className="h-5 w-1/2 bg-slate-100 rounded animate-pulse" />
                      <div className="h-4 w-5/6 bg-slate-100 rounded animate-pulse" />
                      <div className="h-3.5 w-2/3 bg-slate-100 rounded animate-pulse" />
                      <div className="h-8 w-full bg-slate-100 rounded animate-pulse mt-2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : sortedItems.length > 0 ? (
              <>
                <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-3.5 md:gap-4">
                  {sortedItems.map((item) => (
                    <MarketplaceGridCard
                      key={item.id}
                      data={item}
                      isSaved={savedIds.has(String(item.id))}
                      onToggleSave={toggleSave}
                    />
                  ))}
                </div>

                {/* Cohesive Warm Charcoal Sell Banner (matches /properties) */}
                <div className="rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#232931] border border-slate-700">
                  <div>
                    <span className="text-[11px] font-medium uppercase tracking-wider text-orange-200">
                      Zero Commission Selling
                    </span>
                    <h3 className="text-base font-bold text-white mt-0.5">
                      Turn Unused Items Into Quick Cash
                    </h3>
                    <p className="text-xs text-slate-200 mt-0.5">
                      Post your product in under a minute and connect directly with verified buyers near you.
                    </p>
                  </div>
                  <Link
                    href="/dashboard/marketplace-listing"
                    className="inline-flex items-center justify-center gap-1.5 shrink-0 py-2.5 px-5 rounded-md bg-white text-slate-900 hover:bg-orange-50 text-xs font-semibold transition whitespace-nowrap"
                  >
                    Post Free Ad
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </>
            ) : (
              <div className="bg-white border border-dashed border-slate-300 rounded-lg p-12 text-center space-y-2.5">
                <p className="text-sm font-semibold text-slate-800">No items match your filters</p>
                <p className="text-xs text-slate-500">
                  Try clearing a filter or broadening your search term.
                </p>
                <button
                  type="button"
                  onClick={resetAll}
                  className="px-4 py-2 rounded-md bg-[#FF6E04] hover:bg-[#e56200] text-white text-xs font-semibold cursor-pointer"
                >
                  Clear Filters
                </button>
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-200/80">
                <p className="text-xs text-slate-500 tabular-nums">
                  Page <strong className="text-slate-800">{safePage}</strong> of{" "}
                  <strong className="text-slate-800">{totalPages}</strong> ·{" "}
                  {totalItems.toLocaleString("en-IN")} total items
                </p>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={safePage === 1}
                    onClick={() => goToPage(Math.max(1, safePage - 1))}
                    className="px-3 py-1.5 text-xs font-semibold rounded border border-slate-200 bg-white text-slate-700 disabled:opacity-40 cursor-pointer hover:bg-slate-50"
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
                        className={`w-8 h-8 text-xs font-semibold rounded border cursor-pointer tabular-nums ${
                          safePage === p
                            ? "bg-[#FF6E04] border-[#FF6E04] text-white"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  <button
                    type="button"
                    disabled={safePage === totalPages}
                    onClick={() => goToPage(Math.min(totalPages, safePage + 1))}
                    className="px-3 py-1.5 text-xs font-semibold rounded border border-slate-200 bg-white text-slate-700 disabled:opacity-40 cursor-pointer hover:bg-slate-50"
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
          className="fixed inset-0 z-50 bg-black/40 flex justify-end lg:hidden"
          onClick={() => setMobileFiltersOpen(false)}
        >
          <div
            className="w-80 max-w-full bg-white h-full p-4 overflow-y-auto space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <span className="text-sm font-bold text-slate-900">Filter Marketplace</span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
                aria-label="Close filters"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {renderSidebarContent(() => setMobileFiltersOpen(false))}
          </div>
        </div>
      )}
    </div>
  );
}
