"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  ChevronDown,
  ChevronUp,
  Home,
  LayoutGrid,
  List,
  MapPin,
  BedDouble,
  IndianRupee,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { propertyService } from "@/services/property.service";
import type { Category, PropertyListing } from "@/types";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";
import {
  PropertyCardDesktop,
  PropertyCardList,
} from "@/components/website/PropertyCardDesktop";

interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

const PER_PAGE = 12; // Exact 4x3 on desktop, 6x2 on tablet

const LISTING_TYPES = [
  { label: "All", value: "" },
  { label: "For Sale", value: "sale" },
  { label: "For Rent", value: "rent" },
  { label: "For Lease", value: "lease" },
];

const BUDGET_PRESETS = [
  { label: "Any Budget", min: "", max: "" },
  { label: "Under ₹10,000", min: "", max: "10000" },
  { label: "₹10,000 – ₹25,000", min: "10000", max: "25000" },
  { label: "₹25,000 – ₹50,000", min: "25000", max: "50000" },
  { label: "₹50,000 – ₹1 Lakh", min: "50000", max: "100000" },
  { label: "₹1 Lakh – ₹25 Lakh", min: "100000", max: "2500000" },
  { label: "₹25 Lakh – ₹50 Lakh", min: "2500000", max: "5000000" },
  { label: "₹50 Lakh – ₹1 Cr", min: "5000000", max: "10000000" },
  { label: "₹1 Cr+", min: "10000000", max: "" },
];

const PRICE_OPTIONS = [
  { label: "₹5,000", value: "5000" },
  { label: "₹10,000", value: "10000" },
  { label: "₹25,000", value: "25000" },
  { label: "₹50,000", value: "50000" },
  { label: "₹1 Lakh", value: "100000" },
  { label: "₹10 Lakh", value: "1000000" },
  { label: "₹25 Lakh", value: "2500000" },
  { label: "₹50 Lakh", value: "5000000" },
  { label: "₹1 Cr", value: "10000000" },
  { label: "₹2 Cr", value: "20000000" },
  { label: "₹5 Cr", value: "50000000" },
];

const AREA_OPTIONS = [
  { label: "300 sq.ft", value: "300" },
  { label: "500 sq.ft", value: "500" },
  { label: "1,000 sq.ft", value: "1000" },
  { label: "1,500 sq.ft", value: "1500" },
  { label: "2,000 sq.ft", value: "2000" },
  { label: "3,000 sq.ft", value: "3000" },
  { label: "5,000 sq.ft", value: "5000" },
  { label: "10,000 sq.ft", value: "10000" },
];

const BEDROOM_OPTIONS = [
  { label: "Any Bedrooms", value: "" },
  { label: "1 BHK / Room", value: "1" },
  { label: "2 BHK / Rooms", value: "2" },
  { label: "3 BHK / Rooms", value: "3" },
  { label: "4+ BHK / Rooms", value: "4+" },
];

const SORT_OPTIONS = [
  { label: "Latest", value: "latest" },
  { label: "Price: Low to High", value: "price_asc" },
  { label: "Price: High to Low", value: "price_desc" },
  { label: "Area: Largest First", value: "area_desc" },
];

function SkylineHeroSvg() {
  return (
    <svg
      viewBox="0 0 1440 240"
      fill="none"
      preserveAspectRatio="xMaxYMax slice"
      className="absolute inset-0 w-full h-full pointer-events-none select-none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="agSkyWindow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFE8A3" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.55" />
        </linearGradient>
        <linearGradient id="agTowerFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1B2845" />
          <stop offset="100%" stopColor="#0A1224" />
        </linearGradient>
        <radialGradient id="agHorizonGlow" cx="68%" cy="92%" r="48%">
          <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.42" />
          <stop offset="45%" stopColor="#D97706" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#0B162C" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Warm golden dusk glow behind skyline */}
      <rect width="1440" height="240" fill="url(#agHorizonGlow)" />

      {/* Distant silhouette layer */}
      <path
        d="M520 240V185h34v55h14v-78h28v78h18v-52h40v52h16v-95h38v95h10v-62h32v62h22v-112h44v112h16v-70h34v70h18v-88h42v88h14v-124h36v124h24v-66h32v66h20v-98h44v98h18v-74h36v74h18v-110h42v110h24v-80h40v80h30v-60h38v60h32v-48h46v48Z"
        fill="#16213B"
        fillOpacity="0.78"
      />

      {/* Foreground architectural towers (right-weighted for crisp text legibility on left) */}
      <g fill="url(#agTowerFill)">
        <rect x="690" y="138" width="46" height="102" rx="1" />
        <rect x="752" y="110" width="58" height="130" rx="1" />
        <rect x="826" y="74" width="68" height="166" rx="1" />
        <rect x="842" y="62" width="36" height="12" rx="1" />
        <rect x="910" y="96" width="54" height="144" rx="1" />
        <rect x="980" y="42" width="76" height="198" rx="1" />
        <rect x="994" y="30" width="48" height="12" rx="1" />
        <rect x="1072" y="78" width="64" height="162" rx="1" />
        <rect x="1152" y="54" width="58" height="186" rx="1" />
        <rect x="1226" y="102" width="52" height="138" rx="1" />
        <rect x="1294" y="128" width="62" height="112" rx="1" />
      </g>

      {/* Warm golden-lit architectural windows */}
      <g fill="url(#agSkyWindow)">
        {[0, 1, 2, 3, 4].map((row) =>
          [0, 1, 2, 3].map((col) => (
            <rect key={`t1-${row}-${col}`} x={838 + col * 13} y={88 + row * 18} width="6" height="8" opacity={row % 2 === col % 2 ? 0.85 : 0.35} />
          ))
        )}
        {[0, 1, 2, 3, 4, 5, 6, 7].map((row) =>
          [0, 1, 2, 3, 4].map((col) => (
            <rect key={`t2-${row}-${col}`} x={990 + col * 12} y={56 + row * 16} width="5.5" height="7.5" opacity={(row + col) % 3 === 0 ? 0.9 : 0.3} />
          ))
        )}
        {[0, 1, 2, 3, 4, 5].map((row) =>
          [0, 1, 2, 3].map((col) => (
            <rect key={`t3-${row}-${col}`} x={1084 + col * 12} y={92 + row * 17} width="5" height="7" opacity={(row * 2 + col) % 3 === 0 ? 0.8 : 0.25} />
          ))
        )}
        {[0, 1, 2, 3, 4, 5, 6].map((row) =>
          [0, 1, 2, 3].map((col) => (
            <rect key={`t4-${row}-${col}`} x={1162 + col * 11} y={68 + row * 16} width="5" height="7" opacity={(row + col * 2) % 3 === 0 ? 0.88 : 0.28} />
          ))
        )}
        {[0, 1, 2, 3].map((row) =>
          [0, 1, 2].map((col) => (
            <rect key={`t5-${row}-${col}`} x={922 + col * 12} y={112 + row * 17} width="5" height="6.5" opacity={(row + col) % 2 === 0 ? 0.72 : 0.25} />
          ))
        )}
        {[0, 1, 2].map((row) =>
          [0, 1, 2].map((col) => (
            <rect key={`t6-${row}-${col}`} x={764 + col * 13} y={126 + row * 18} width="5" height="6.5" opacity={col === 1 || row === 0 ? 0.65 : 0.28} />
          ))
        )}
      </g>

      {/* Subtle golden horizon glow band */}
      <rect x="0" y="218" width="1440" height="22" fill="#F59E0B" fillOpacity="0.12" />
    </svg>
  );
}

interface Props {
  initialProperties: PropertyListing[];
  initialPagination: PaginationMeta;
  initialCategoryCounts?: Record<string, number>;
  categories: Category[];
  initialCategorySlug?: string;
  initialPurpose?: string;
  initialSearch?: string;
  initialPriceMin?: string;
  initialPriceMax?: string;
  initialAreaMin?: string;
  initialAreaMax?: string;
  initialBedrooms?: string;
  initialSortBy?: string;
}

export function PropertiesDirectoryClient({
  initialProperties,
  initialPagination,
  initialCategoryCounts = {},
  categories,
  initialCategorySlug = "",
  initialPurpose = "",
  initialSearch = "",
  initialPriceMin = "",
  initialPriceMax = "",
  initialAreaMin = "",
  initialAreaMax = "",
  initialBedrooms = "",
  initialSortBy = "latest",
}: Props) {
  const router = useRouter();
  const [items, setItems] = useState<PropertyListing[]>(initialProperties);
  const [totalItems, setTotalItems] = useState(initialPagination.total);
  const [totalPages, setTotalPages] = useState(Math.max(1, initialPagination.totalPages));
  const [page, setPage] = useState(initialPagination.page || 1);
  const [categoryCounts, setCategoryCounts] = useState<Record<string, number>>(initialCategoryCounts);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Collapsible sidebar sections
  const [openType, setOpenType] = useState(true);
  const [openPrice, setOpenPrice] = useState(true);
  const [openArea, setOpenArea] = useState(true);

  const propertyCats = useMemo(
    () =>
      categories.filter(
        (c) => String(c.type || "").toLowerCase() === "property" && !(c as any).parentId
      ),
    [categories]
  );

  const normalizePurposeParam = (raw: string) => {
    const p = raw.toLowerCase().trim();
    if (p.includes("sale")) return "sale";
    if (p.includes("rent")) return "rent";
    if (p.includes("lease")) return "lease";
    return "";
  };

  // Live filter state
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string>(initialCategorySlug);
  const [selectedPurpose, setSelectedPurpose] = useState<string>(normalizePurposeParam(initialPurpose));
  const [searchInput, setSearchInput] = useState(initialSearch);
  const [appliedSearch, setAppliedSearch] = useState(initialSearch);
  const [priceMin, setPriceMin] = useState(initialPriceMin);
  const [priceMax, setPriceMax] = useState(initialPriceMax);
  const [areaMin, setAreaMin] = useState(initialAreaMin);
  const [areaMax, setAreaMax] = useState(initialAreaMax);
  const [bedrooms, setBedrooms] = useState(initialBedrooms);
  const [sortBy, setSortBy] = useState(initialSortBy || "latest");

  // Hydrate saved favorites from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem("ag_saved_properties");
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) setSavedIds(new Set(arr.map(String)));
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleSave = (id: string) => {
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      try {
        localStorage.setItem("ag_saved_properties", JSON.stringify(Array.from(next)));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const lastFetchedKeyRef = useRef(
    JSON.stringify({
      category: initialCategorySlug,
      purpose: normalizePurposeParam(initialPurpose),
      search: initialSearch.trim(),
      priceMin: initialPriceMin,
      priceMax: initialPriceMax,
      areaMin: initialAreaMin,
      areaMax: initialAreaMax,
      bedrooms: initialBedrooms,
      sortBy: initialSortBy || "latest",
      page: initialPagination.page || 1,
    })
  );

  useEffect(() => {
    const nextKey = JSON.stringify({
      category: selectedCategorySlug,
      purpose: selectedPurpose,
      search: appliedSearch.trim(),
      priceMin,
      priceMax,
      areaMin,
      areaMax,
      bedrooms,
      sortBy,
      page,
    });
    if (nextKey === lastFetchedKeyRef.current) return;
    lastFetchedKeyRef.current = nextKey;

    let active = true;
    setLoading(true);
    setError(null);

    const qs = new URLSearchParams();
    if (selectedCategorySlug) qs.set("category", selectedCategorySlug);
    if (selectedPurpose) qs.set("purpose", selectedPurpose);
    if (appliedSearch.trim()) qs.set("search", appliedSearch.trim());
    if (priceMin) qs.set("priceMin", priceMin);
    if (priceMax) qs.set("priceMax", priceMax);
    if (areaMin) qs.set("areaMin", areaMin);
    if (areaMax) qs.set("areaMax", areaMax);
    if (bedrooms) qs.set("bedrooms", bedrooms);
    if (sortBy && sortBy !== "latest") qs.set("sortBy", sortBy);
    if (page > 1) qs.set("page", String(page));
    router.replace(qs.toString() ? `/properties?${qs.toString()}` : "/properties", {
      scroll: false,
    });

    propertyService
      .getProperties({
        status: "APPROVED",
        isPublished: true,
        category: selectedCategorySlug || undefined,
        purpose: selectedPurpose || undefined,
        search: appliedSearch.trim() || undefined,
        priceMin: priceMin ? Number(priceMin) : undefined,
        priceMax: priceMax ? Number(priceMax) : undefined,
        areaMin: areaMin ? Number(areaMin) : undefined,
        areaMax: areaMax ? Number(areaMax) : undefined,
        bedrooms: bedrooms || undefined,
        sortBy,
        includeCategoryCounts: true,
        page,
        limit: PER_PAGE,
      } as any)
      .then((res: any) => {
        if (!active) return;
        setItems(Array.isArray(res.properties) ? res.properties : []);
        setTotalItems(res.total || 0);
        setTotalPages(Math.max(1, res.totalPages || 1));
        if (res.categoryCounts) setCategoryCounts(res.categoryCounts);
      })
      .catch(() => {
        if (!active) return;
        setError("Could not load properties right now. Please try again.");
        setItems([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [
    selectedCategorySlug,
    selectedPurpose,
    appliedSearch,
    priceMin,
    priceMax,
    areaMin,
    areaMax,
    bedrooms,
    sortBy,
    page,
    router,
  ]);

  const handleHeroSearch = (e?: React.FormEvent) => {
    e?.preventDefault();
    setPage(1);
    setAppliedSearch(searchInput.trim());
  };

  const resetAll = () => {
    setPage(1);
    setSelectedCategorySlug("");
    setSelectedPurpose("");
    setSearchInput("");
    setAppliedSearch("");
    setPriceMin("");
    setPriceMax("");
    setAreaMin("");
    setAreaMax("");
    setBedrooms("");
    setSortBy("latest");
  };

  const goToPage = (nextPage: number) => {
    setPage(nextPage);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 240, behavior: "smooth" });
    }
  };

  const activeBudgetKey = `${priceMin}|${priceMax}`;
  const safePage = Math.min(page, totalPages);
  const headingPlace = appliedSearch.trim() ? `“${appliedSearch.trim()}”` : "India";

  const renderFilterPanel = () => (
    <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_2px_12px_rgba(15,23,42,0.04)] p-5 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-gray-100 pb-3">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-[#C68A1E]" />
          <h2 className="text-[15px] font-bold text-[#0F172A]">Filters</h2>
        </div>
        <button
          type="button"
          onClick={resetAll}
          className="text-xs font-semibold text-[#B87B14] hover:underline cursor-pointer"
        >
          Clear All
        </button>
      </div>

      {/* Listing Type Pills */}
      <div className="space-y-2.5">
        <p className="text-xs font-bold text-gray-800">Listing Type</p>
        <div className="flex flex-wrap gap-1.5">
          {LISTING_TYPES.map((lt) => {
            const active = selectedPurpose === lt.value;
            return (
              <button
                key={lt.label}
                type="button"
                onClick={() => {
                  setSelectedPurpose(lt.value);
                  setPage(1);
                }}
                style={
                  active
                    ? { background: "linear-gradient(135deg, #E2A832 0%, #B87B14 100%)" }
                    : undefined
                }
                className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold transition cursor-pointer border ${
                  active
                    ? "text-white border-transparent shadow-xs"
                    : "bg-white text-gray-700 border-gray-200 hover:border-[#E5CFA0] hover:bg-[#FFFCF5]"
                }`}
              >
                {lt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Property Type Checkboxes with Live DB Counts */}
      <div className="border-t border-gray-100 pt-4">
        <button
          type="button"
          onClick={() => setOpenType((v) => !v)}
          className="w-full flex items-center justify-between text-xs font-bold text-gray-800 cursor-pointer"
        >
          <span>Property Type</span>
          {openType ? (
            <ChevronUp className="w-4 h-4 text-gray-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-gray-400" />
          )}
        </button>
        {openType && (
          <div className="mt-3 space-y-2">
            {propertyCats.map((cat) => {
              const checked = selectedCategorySlug === cat.slug;
              const count = categoryCounts[cat.slug] ?? categoryCounts[String(cat.id)] ?? 0;
              return (
                <label
                  key={cat.id}
                  className="flex items-center justify-between gap-2 text-xs text-gray-700 cursor-pointer group py-0.5"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {
                        setSelectedCategorySlug(checked ? "" : cat.slug);
                        setPage(1);
                      }}
                      className="w-3.5 h-3.5 rounded accent-[#C68A1E] border-gray-300 shrink-0 cursor-pointer"
                    />
                    <span
                      className={`truncate transition ${
                        checked ? "font-semibold text-[#0F172A]" : "group-hover:text-[#0F172A]"
                      }`}
                    >
                      {cat.name}
                    </span>
                  </span>
                  <span className="text-[11px] text-gray-400 tabular-nums shrink-0">
                    ({count})
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </div>

      {/* Price Range */}
      <div className="border-t border-gray-100 pt-4">
        <button
          type="button"
          onClick={() => setOpenPrice((v) => !v)}
          className="w-full flex items-center justify-between text-xs font-bold text-gray-800 cursor-pointer"
        >
          <span>Price Range</span>
          {openPrice ? (
            <ChevronUp className="w-4 h-4 text-gray-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-gray-400" />
          )}
        </button>
        {openPrice && (
          <div className="mt-3 flex items-center gap-1.5">
            <select
              value={priceMin}
              onChange={(e) => {
                setPriceMin(e.target.value);
                setPage(1);
              }}
              aria-label="Minimum price"
              className="w-full min-w-0 rounded-lg border border-gray-200 bg-white px-2 py-2 text-[11px] text-gray-700 outline-none focus:border-[#C68A1E]"
            >
              <option value="">Min Price</option>
              {PRICE_OPTIONS.map((opt) => (
                <option key={`pmin-${opt.value}`} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <span className="text-[11px] text-gray-400 shrink-0">to</span>
            <select
              value={priceMax}
              onChange={(e) => {
                setPriceMax(e.target.value);
                setPage(1);
              }}
              aria-label="Maximum price"
              className="w-full min-w-0 rounded-lg border border-gray-200 bg-white px-2 py-2 text-[11px] text-gray-700 outline-none focus:border-[#C68A1E]"
            >
              <option value="">Max Price</option>
              {PRICE_OPTIONS.map((opt) => (
                <option key={`pmax-${opt.value}`} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Area (sq.ft) */}
      <div className="border-t border-gray-100 pt-4">
        <button
          type="button"
          onClick={() => setOpenArea((v) => !v)}
          className="w-full flex items-center justify-between text-xs font-bold text-gray-800 cursor-pointer"
        >
          <span>Area (sq.ft)</span>
          {openArea ? (
            <ChevronUp className="w-4 h-4 text-gray-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-gray-400" />
          )}
        </button>
        {openArea && (
          <div className="mt-3 flex items-center gap-1.5">
            <select
              value={areaMin}
              onChange={(e) => {
                setAreaMin(e.target.value);
                setPage(1);
              }}
              aria-label="Minimum area"
              className="w-full min-w-0 rounded-lg border border-gray-200 bg-white px-2 py-2 text-[11px] text-gray-700 outline-none focus:border-[#C68A1E]"
            >
              <option value="">Min Area</option>
              {AREA_OPTIONS.map((opt) => (
                <option key={`amin-${opt.value}`} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <span className="text-[11px] text-gray-400 shrink-0">to</span>
            <select
              value={areaMax}
              onChange={(e) => {
                setAreaMax(e.target.value);
                setPage(1);
              }}
              aria-label="Maximum area"
              className="w-full min-w-0 rounded-lg border border-gray-200 bg-white px-2 py-2 text-[11px] text-gray-700 outline-none focus:border-[#C68A1E]"
            >
              <option value="">Max Area</option>
              {AREA_OPTIONS.map((opt) => (
                <option key={`amax-${opt.value}`} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="bg-[#F7F8FA] min-h-screen pb-16">
      {/* ─── Dusk Skyline Real-Estate Hero Banner ─── */}
      <section
        className="relative w-full overflow-hidden"
        style={{
          background:
            "linear-gradient(110deg, #091326 0%, #112240 46%, #242E4C 76%, #3D3136 100%)",
        }}
      >
        <SkylineHeroSvg />
        {/* Soft left dark vignette so headline stays crystal-clear */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "linear-gradient(90deg, rgba(9,19,38,0.88) 0%, rgba(9,19,38,0.55) 45%, rgba(9,19,38,0.08) 100%)",
          }}
        />

        <div className="relative z-10 px-5 md:px-10 pt-10 pb-16 md:pt-12 md:pb-20 max-w-[1280px] mx-auto">
          <p className="text-[11px] md:text-xs font-semibold tracking-[0.26em] text-[#E8C16D] uppercase mb-2">
            Find Your Dream
          </p>
          <h1
            className="text-3xl sm:text-4xl md:text-[46px] font-bold text-white leading-[1.1] tracking-tight"
            style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
          >
            Property in {appliedSearch.trim() ? appliedSearch.trim() : "India"}
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs md:text-sm font-medium text-slate-200/90">
            {["Buy", "Rent", "Lease", "Invest"].map((word, idx) => (
              <React.Fragment key={word}>
                {idx > 0 && <span className="text-slate-400/70">|</span>}
                <button
                  type="button"
                  onClick={() => {
                    if (word === "Buy") setSelectedPurpose("sale");
                    else if (word === "Rent") setSelectedPurpose("rent");
                    else if (word === "Lease") setSelectedPurpose("lease");
                    else setSelectedPurpose("");
                    setPage(1);
                  }}
                  className="hover:text-[#F5C76A] transition cursor-pointer"
                >
                  {word}
                </button>
              </React.Fragment>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Floating White Search Bar Overlapping Hero Bottom ─── */}
      <div className="relative z-20 px-4 md:px-8 -mt-8 md:-mt-9 max-w-[1140px] mx-auto">
        <form
          onSubmit={handleHeroSearch}
          className="bg-white rounded-2xl shadow-[0_14px_42px_rgba(15,23,42,0.12)] border border-gray-100 p-2.5 md:p-3 flex flex-col md:flex-row items-stretch md:items-center gap-2 md:gap-0"
        >
          {/* Search input */}
          <div className="flex items-center gap-2.5 flex-[1.5] min-w-0 px-3 py-2 md:border-r border-gray-200">
            <MapPin className="w-4 h-4 text-[#C68A1E] shrink-0" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Enter city, locality or project"
              className="w-full bg-transparent outline-none text-xs md:text-[13px] text-gray-800 placeholder:text-gray-400"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  setAppliedSearch("");
                  setPage(1);
                }}
                className="text-gray-400 hover:text-gray-600 cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Property Type dropdown */}
          <div className="flex items-center gap-2 flex-1 min-w-0 px-3 py-2 md:border-r border-gray-200">
            <Home className="w-4 h-4 text-[#C68A1E] shrink-0" />
            <select
              value={selectedCategorySlug}
              onChange={(e) => {
                setSelectedCategorySlug(e.target.value);
                setPage(1);
              }}
              aria-label="Property Type"
              className="w-full bg-transparent outline-none text-xs md:text-[13px] font-medium text-gray-700 cursor-pointer"
            >
              <option value="">Property Type</option>
              {propertyCats.map((cat) => (
                <option key={cat.id} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          {/* Budget dropdown */}
          <div className="flex items-center gap-2 flex-1 min-w-0 px-3 py-2 md:border-r border-gray-200">
            <IndianRupee className="w-4 h-4 text-[#C68A1E] shrink-0" />
            <select
              value={
                BUDGET_PRESETS.some((b) => `${b.min}|${b.max}` === activeBudgetKey)
                  ? activeBudgetKey
                  : "custom"
              }
              onChange={(e) => {
                const v = e.target.value;
                if (v === "custom") return;
                const [mn, mx] = v.split("|");
                setPriceMin(mn || "");
                setPriceMax(mx || "");
                setPage(1);
              }}
              aria-label="Budget"
              className="w-full bg-transparent outline-none text-xs md:text-[13px] font-medium text-gray-700 cursor-pointer"
            >
              {BUDGET_PRESETS.map((b) => (
                <option key={b.label} value={`${b.min}|${b.max}`}>
                  {b.label}
                </option>
              ))}
              {!BUDGET_PRESETS.some((b) => `${b.min}|${b.max}` === activeBudgetKey) && (
                <option value="custom">Custom Range</option>
              )}
            </select>
          </div>

          {/* Bedrooms dropdown */}
          <div className="flex items-center gap-2 flex-1 min-w-0 px-3 py-2">
            <BedDouble className="w-4 h-4 text-[#C68A1E] shrink-0" />
            <select
              value={bedrooms}
              onChange={(e) => {
                setBedrooms(e.target.value);
                setPage(1);
              }}
              aria-label="Bedrooms"
              className="w-full bg-transparent outline-none text-xs md:text-[13px] font-medium text-gray-700 cursor-pointer"
            >
              {BEDROOM_OPTIONS.map((opt) => (
                <option key={opt.label} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Search button */}
          <button
            type="submit"
            style={{
              background: "linear-gradient(135deg, #D99B26 0%, #B37712 100%)",
            }}
            className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-white text-xs md:text-[13px] font-bold shadow-sm hover:brightness-105 transition shrink-0 cursor-pointer"
          >
            <Search className="w-4 h-4" />
            <span>Search Properties</span>
          </button>
        </form>
      </div>

      {/* ─── Main 2-Column Content Area ─── */}
      <div className="max-w-[1380px] mx-auto px-4 md:px-6 pt-7 flex gap-6 items-start">
        {/* Left Sticky Sidebar Filters */}
        <aside className="hidden lg:block w-[252px] shrink-0 sticky top-[88px] self-start">
          {renderFilterPanel()}
        </aside>

        {/* Right Listings Column */}
        <div className="flex-1 min-w-0 space-y-5">
          {/* Breadcrumbs + Heading + Sort/View Controls */}
          <div className="space-y-2">
            <Breadcrumbs items={[{ label: "Properties in India" }]} />

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl md:text-2xl font-bold text-[#0F172A] flex items-center gap-2">
                  <Building2 className="w-6 h-6 text-[#C68A1E] shrink-0" />
                  <span>
                    Properties in {headingPlace}{" "}
                    <span className="tabular-nums">({totalItems.toLocaleString("en-IN")})</span>
                  </span>
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Verified apartments, villas, offices &amp; commercial spaces across India
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(true)}
                  className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-300 bg-white text-xs font-semibold text-gray-700 cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#C68A1E]" /> Filters
                </button>

                <div className="flex items-center gap-1.5 bg-white border border-gray-200 rounded-lg px-2.5 h-9 shadow-2xs">
                  <span className="text-[11px] text-gray-500 whitespace-nowrap">Sort by:</span>
                  <select
                    value={sortBy}
                    onChange={(e) => {
                      setSortBy(e.target.value);
                      setPage(1);
                    }}
                    aria-label="Sort properties"
                    className="bg-transparent text-xs font-semibold text-gray-800 outline-none cursor-pointer"
                  >
                    {SORT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="hidden sm:flex items-center bg-white border border-gray-200 rounded-lg p-0.5 shadow-2xs h-9">
                  <button
                    type="button"
                    onClick={() => setViewMode("grid")}
                    aria-label="Grid view"
                    style={
                      viewMode === "grid"
                        ? { background: "linear-gradient(135deg, #E2A832 0%, #B87B14 100%)" }
                        : undefined
                    }
                    className={`w-8 h-full rounded-md flex items-center justify-center transition cursor-pointer ${
                      viewMode === "grid" ? "text-white shadow-2xs" : "text-gray-500 hover:text-gray-800"
                    }`}
                  >
                    <LayoutGrid className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("list")}
                    aria-label="List view"
                    style={
                      viewMode === "list"
                        ? { background: "linear-gradient(135deg, #E2A832 0%, #B87B14 100%)" }
                        : undefined
                    }
                    className={`w-8 h-full rounded-md flex items-center justify-center transition cursor-pointer ${
                      viewMode === "list" ? "text-white shadow-2xs" : "text-gray-500 hover:text-gray-800"
                    }`}
                  >
                    <List className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Results */}
          {error ? (
            <div className="border border-red-200 bg-red-50 rounded-2xl p-8 text-center space-y-2">
              <p className="text-sm font-bold text-red-700">{error}</p>
              <button
                type="button"
                onClick={() => goToPage(page)}
                className="px-4 py-2 rounded-lg bg-[#C68A1E] text-white text-xs font-bold cursor-pointer"
              >
                Retry
              </button>
            </div>
          ) : loading ? (
            <div
              className={
                viewMode === "grid"
                  ? "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5"
                  : "space-y-4"
              }
            >
              {Array.from({ length: viewMode === "grid" ? 6 : 4 }).map((_, i) => (
                <div
                  key={i}
                  className={
                    viewMode === "grid"
                      ? "h-[340px] rounded-2xl bg-gray-200/70 animate-pulse"
                      : "h-[185px] rounded-2xl bg-gray-200/70 animate-pulse"
                  }
                />
              ))}
            </div>
          ) : items.length > 0 ? (
            <>
              {viewMode === "grid" ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                  {items.map((prop) => (
                    <PropertyCardDesktop
                      key={prop.id}
                      data={prop}
                      isSaved={savedIds.has(String(prop.id))}
                      onToggleSave={toggleSave}
                    />
                  ))}
                </div>
              ) : (
                <div className="space-y-4">
                  {items.map((prop) => (
                    <PropertyCardList
                      key={prop.id}
                      data={prop}
                      isSaved={savedIds.has(String(prop.id))}
                      onToggleSave={toggleSave}
                    />
                  ))}
                </div>
              )}

              {/* Harmonious Navy & Gold CTA Strip */}
              <div
                className="rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-white/10 shadow-sm"
                style={{
                  background: "linear-gradient(120deg, #0F172A 0%, #1B2A4A 100%)",
                }}
              >
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#E8C16D]">
                    Sell or Rent Fast
                  </span>
                  <h3 className="text-base md:text-lg font-bold text-white mt-0.5">
                    Looking For Genuine Buyers or Tenants?
                  </h3>
                  <p className="text-xs text-slate-300 mt-1">
                    List your apartment, office, villa, plot, or commercial shop free on AddressGuru India.
                  </p>
                </div>
                <Link
                  href="/dashboard/properties-listing"
                  style={{
                    background: "linear-gradient(135deg, #E2A832 0%, #B87B14 100%)",
                  }}
                  className="inline-block text-center shrink-0 py-2.5 px-6 rounded-xl text-white text-xs font-bold shadow-sm hover:brightness-105 transition"
                >
                  Post Property Free →
                </Link>
              </div>
            </>
          ) : (
            <div className="bg-white border border-dashed border-gray-300 rounded-2xl p-12 text-center space-y-3">
              <Building2 className="w-10 h-10 text-gray-300 mx-auto" />
              <p className="text-sm font-bold text-gray-800">No properties match your filters</p>
              <p className="text-xs text-gray-500">
                Try clearing a filter or broadening your city, budget, or bedroom search.
              </p>
              <button
                type="button"
                onClick={resetAll}
                style={{ background: "linear-gradient(135deg, #E2A832 0%, #B87B14 100%)" }}
                className="px-5 py-2.5 rounded-lg text-white text-xs font-bold cursor-pointer"
              >
                Clear All Filters
              </button>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-gray-200/80">
              <p className="text-xs text-gray-500 tabular-nums">
                Showing {(safePage - 1) * PER_PAGE + 1} to{" "}
                {Math.min(safePage * PER_PAGE, totalItems)} of {totalItems.toLocaleString("en-IN")} properties
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage === 1}
                  onClick={() => goToPage(Math.max(1, safePage - 1))}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-gray-300 bg-white disabled:opacity-40 cursor-pointer hover:border-[#C68A1E]"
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
                      style={
                        safePage === p
                          ? { background: "linear-gradient(135deg, #E2A832 0%, #B87B14 100%)" }
                          : undefined
                      }
                      className={`w-8 h-8 text-xs font-bold rounded-lg border cursor-pointer tabular-nums ${
                        safePage === p
                          ? "border-transparent text-white shadow-2xs"
                          : "border-gray-300 bg-white text-gray-700 hover:border-[#C68A1E]"
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                <button
                  type="button"
                  disabled={safePage === totalPages}
                  onClick={() => goToPage(Math.min(totalPages, safePage + 1))}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-gray-300 bg-white disabled:opacity-40 cursor-pointer hover:border-[#C68A1E]"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex justify-end lg:hidden"
          onClick={() => setMobileFiltersOpen(false)}
        >
          <div
            className="w-80 max-w-full bg-[#F7F8FA] h-full p-4 overflow-y-auto space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-gray-200 pb-2">
              <span className="text-sm font-bold text-[#0F172A]">Filter Properties</span>
              <button type="button" onClick={() => setMobileFiltersOpen(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            {renderFilterPanel()}
          </div>
        </div>
      )}
    </div>
  );
}
