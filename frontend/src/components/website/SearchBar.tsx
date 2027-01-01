"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Typewriter from "typewriter-effect";
import {
  FiSearch,
  FiX,
  FiMapPin,
  FiGrid,
  FiBriefcase,
  FiHome,
  FiShoppingBag,
  FiArrowRight,
} from "react-icons/fi";
import { useAuth } from "@/providers/AuthProvider";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { searchController } from "@/controllers/search.controller";
import { useCanonicalCategoryMap } from "@/hooks/useCanonicalCategoryMap";
import { SearchSuggestion } from "@/types";
import { CityDropdown } from "./CityDropdown";

const TYPE_META: Record<
  SearchSuggestion["type"],
  { color: string; bg: string; icon: React.ComponentType<{ size?: number; style?: React.CSSProperties }> }
> = {
  category_city: { color: "#FF6E04", bg: "#FFF3EC", icon: FiMapPin },
  category: { color: "#7C3AED", bg: "#F3EEFF", icon: FiGrid },
  business: { color: "#0EA5E9", bg: "#E0F5FF", icon: FiBriefcase },
  service: { color: "#10B981", bg: "#E6FAF5", icon: FiArrowRight },
  job: { color: "#2563EB", bg: "#EFF6FF", icon: FiBriefcase },
  property: { color: "#059669", bg: "#ECFDF5", icon: FiHome },
  marketplace: { color: "#4F46E5", bg: "#EEF2FF", icon: FiShoppingBag },
};

const TYPEWRITER_STRINGS = [
  "Search Digital Marketing in Mumbai",
  "Search AC Repair in Delhi",
  "Search Hotels & Resorts in Jaipur",
  "Search Car Repair in Bengaluru",
  "Search Restaurants in Hyderabad",
];

export function SearchBar({ variant = "banner" }: { variant?: "banner" | "header" }) {
  const router = useRouter();
  const { city } = useAuth();
  const { categories, cities } = useClassifieds();
  const { canonicalMap, getCanonicalCategoryUrl } = useCanonicalCategoryMap(city, "business");

  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setSuggestions([]);
      setShowDropdown(false);
      return;
    }
    const timer = setTimeout(async () => {
      const res = await searchController.getSuggestions(q, city, categories, canonicalMap);
      setSuggestions(res);
      setShowDropdown(res.length > 0);
      setActiveIndex(-1);
    }, 250);
    return () => clearTimeout(timer);
  }, [query, city, categories, canonicalMap]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handler);
    function handler(e: MouseEvent) {
      handleOutside(e);
    }
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const executeSearch = async (raw?: string) => {
    const q = (raw ?? query).trim();
    setShowDropdown(false);
    if (!q) {
      router.push(getCanonicalCategoryUrl("digital-marketing-agency"));
      return;
    }
    const res = await searchController.resolveQuery(q, city, categories, cities, canonicalMap);
    if (res.redirectUrl) {
      router.push(res.redirectUrl);
    } else {
      router.push(`/search?q=${encodeURIComponent(q)}`);
    }
  };

  const handleSuggestionClick = (s: SearchSuggestion) => {
    setShowDropdown(false);
    setQuery(s.label);
    router.push(s.redirectUrl);
  };

  const isHeader = variant === "header";

  return (
    <div ref={containerRef} className="relative w-full">
      <div
        className={`flex items-center bg-white border border-gray-200 transition-all ${
          isHeader
            ? "h-[44px] rounded-full shadow-xs focus-within:border-[#FF6E04]"
            : "h-[54px] rounded-lg shadow-lg focus-within:border-[#FF6E04]"
        }`}
      >
        {/* City Dropdown on Left */}
        <CityDropdown variant={isHeader ? "header" : "banner"} />

        {/* Input with Typewriter Overlay when empty */}
        <div className="relative flex-1 flex items-center px-3 min-w-0 h-full">
          {!query && !focused && (
            <div className="pointer-events-none absolute inset-y-0 left-3 right-3 flex items-center text-gray-400 text-xs md:text-sm truncate">
              <Typewriter
                options={{
                  strings: TYPEWRITER_STRINGS,
                  autoStart: true,
                  loop: true,
                  delay: 45,
                  deleteSpeed: 25,
                }}
              />
            </div>
          )}
          <input
            type="text"
            value={query}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActiveIndex((i) => Math.min(i + 1, suggestions.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActiveIndex((i) => Math.max(i - 1, -1));
              } else if (e.key === "Enter") {
                e.preventDefault();
                if (activeIndex >= 0 && suggestions[activeIndex]) {
                  handleSuggestionClick(suggestions[activeIndex]);
                } else {
                  executeSearch();
                }
              } else if (e.key === "Escape") {
                setShowDropdown(false);
              }
            }}
            placeholder={focused ? "Search businesses, categories, jobs, properties..." : ""}
            className="w-full h-full bg-transparent outline-none text-xs md:text-sm text-gray-800 placeholder:text-gray-400 font-medium z-10"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSuggestions([]);
                setShowDropdown(false);
              }}
              className="p-1 text-gray-400 hover:text-gray-600 z-10"
            >
              <FiX size={14} />
            </button>
          )}
        </div>

        {/* Orange Search Button matching AE SearchBar */}
        <button
          type="button"
          onClick={() => executeSearch()}
          className={`bg-[#FF6E04] hover:bg-[#ea580c] text-white font-semibold flex items-center justify-center gap-1.5 transition shrink-0 cursor-pointer ${
            isHeader
              ? "h-[36px] w-[36px] mr-1 rounded-full text-xs"
              : "h-full px-5 rounded-r-lg text-sm"
          }`}
          aria-label="Search"
        >
          <FiSearch size={isHeader ? 16 : 18} />
          {!isHeader && <span className="hidden sm:inline">Search</span>}
        </button>
      </div>

      {/* Live Suggestions Dropdown */}
      {showDropdown && suggestions.length > 0 && (
        <div className="absolute left-0 right-0 top-[calc(100%+6px)] bg-white border border-gray-200 rounded-xl shadow-2xl z-[70] max-h-80 overflow-y-auto divide-y divide-gray-50 animate-drop">
          {suggestions.map((s, idx) => {
            const meta = TYPE_META[s.type] || TYPE_META.business;
            const Icon = meta.icon;
            return (
              <button
                key={`${s.redirectUrl}-${idx}`}
                type="button"
                onClick={() => handleSuggestionClick(s)}
                className={`w-full px-4 py-2.5 text-left flex items-center gap-3 transition ${
                  idx === activeIndex ? "bg-orange-50" : "hover:bg-orange-50/60"
                }`}
              >
                {s.type === "business" && s.logo ? (
                  <img
                    src={s.logo}
                    alt={s.label}
                    className="w-8 h-8 rounded-lg object-contain border border-gray-100 bg-white shrink-0"
                  />
                ) : (
                  <span
                    className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                    style={{ backgroundColor: meta.bg }}
                  >
                    <Icon size={15} style={{ color: meta.color }} />
                  </span>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-semibold text-gray-800 truncate">{s.label}</p>
                  {s.subLabel && (
                    <p className="text-[11px] text-gray-400 truncate mt-0.5">{s.subLabel}</p>
                  )}
                </div>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 shrink-0">
                  {s.type.replace("_", " ")}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
