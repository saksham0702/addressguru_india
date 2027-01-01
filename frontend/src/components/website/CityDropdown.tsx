"use client";

import React, { useState, useRef, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { MapPin, ChevronDown, Search, Check } from "lucide-react";
import { useAuth } from "@/providers/AuthProvider";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { catalogService } from "@/services/catalog.service";
import type { LocationCity } from "@/types";

interface CityDropdownProps {
  variant?: "banner" | "header" | "compact";
  onCitySelect?: (cityName: string) => void;
}

export function CityDropdown({ variant = "banner", onCitySelect }: CityDropdownProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { city, setCity } = useAuth();
  const { cities: contextCities, loading: catalogLoading } = useClassifieds();
  const [fallbackCities, setFallbackCities] = useState<LocationCity[]>([]);
  const [loadingFallback, setLoadingFallback] = useState(false);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [remoteCities, setRemoteCities] = useState<LocationCity[] | null>(null);
  const [searchingCities, setSearchingCities] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const cities = contextCities.length > 0 ? contextCities : fallbackCities;
  const isLoadingCities = (cities.length === 0 && (catalogLoading || loadingFallback)) || searchingCities;

  useEffect(() => {
    if (open && contextCities.length === 0 && fallbackCities.length === 0 && !loadingFallback) {
      setLoadingFallback(true);
      catalogService
        .searchCities("", 60)
        .then((list) => {
          if (Array.isArray(list)) setFallbackCities(list);
        })
        .catch(() => {})
        .finally(() => setLoadingFallback(false));
    }
  }, [open, contextCities.length, fallbackCities.length, loadingFallback]);

  // Query backend for full 11k-city search only when user types 2+ characters
  useEffect(() => {
    if (!open) return;
    const q = query.trim();
    if (q.length < 2) {
      setRemoteCities(null);
      setSearchingCities(false);
      return;
    }
    let active = true;
    const t = setTimeout(() => {
      setSearchingCities(true);
      catalogService
        .searchCities(q, 80)
        .then((list) => {
          if (active) setRemoteCities(list);
        })
        .catch(() => {
          if (active) setRemoteCities(null);
        })
        .finally(() => {
          if (active) setSearchingCities(false);
        });
    }, 250);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [open, query]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery("");
        setRemoteCities(null);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const filtered =
    remoteCities !== null
      ? remoteCities
      : cities.filter(
          (c) =>
            c.name.toLowerCase().includes(query.toLowerCase()) ||
            c.state.toLowerCase().includes(query.toLowerCase())
        );

  const popularCities = cities.filter((c) => c.isPopular);

  const handleSelect = async (name: string) => {
    setCity(name);
    setOpen(false);
    setQuery("");
    if (onCitySelect) onCitySelect(name);

    const newCitySlug = name.toLowerCase().trim().replace(/\s+/g, "-");
    const segments = (pathname || "/").split("/").filter(Boolean);
    const nonCityFirstSegments = new Set([
      "admin",
      "dashboard",
      "blogs",
      "jobs",
      "properties",
      "marketplace",
      "about-us",
      "advertise",
      "contact-us",
      "gmb-auditor",
      "infringement-policy",
      "login",
      "our-plans",
      "our-services",
      "posting-rules",
      "privacy-policy",
      "real-estate",
      "refund-policy",
      "register",
      "terms-and-conditions",
      "website-audit",
    ]);

    if (segments.length === 2 && !nonCityFirstSegments.has(segments[0]!)) {
      try {
        const res = await fetch(
          `${(process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1").replace(/\/+$/, "")}/surls/canonical?cat=${encodeURIComponent(segments[0]!)}&city=${encodeURIComponent(newCitySlug)}&module=business`
        );
        const json = await res.json().catch(() => null);
        const target = json?.data?.found && json?.data?.canonicalPath ? json.data.canonicalPath : `/${segments[0]}/${newCitySlug}`;
        router.push(target);
      } catch {
        router.push(`/${segments[0]}/${newCitySlug}`);
      }
    } else if (
      segments.length === 3 &&
      !nonCityFirstSegments.has(segments[0]!)
    ) {
      // Legacy /{Category}/{City}/{Base64} URL: switch directly to the new city's canonical URL
      const catSlugGuess = segments[0]!.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
      try {
        const res = await fetch(
          `${(process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1").replace(/\/+$/, "")}/surls/canonical?cat=${encodeURIComponent(catSlugGuess)}&city=${encodeURIComponent(newCitySlug)}&module=business`
        );
        const json = await res.json().catch(() => null);
        const target = json?.data?.found && json?.data?.canonicalPath ? json.data.canonicalPath : `/${catSlugGuess}/${newCitySlug}`;
        router.push(target);
      } catch {
        router.push(`/${catSlugGuess}/${newCitySlug}`);
      }
    } else if (
      segments.length === 1 &&
      /^top-.+-in-.+$/i.test(segments[0]!)
    ) {
      const m = /^top-(.+)-in-(.+)$/i.exec(segments[0]!);
      if (m && m[1]) {
        try {
          const res = await fetch(
            `${(process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1").replace(/\/+$/, "")}/surls/canonical?cat=${encodeURIComponent(m[1])}&city=${encodeURIComponent(newCitySlug)}&module=business`
          );
          const json = await res.json().catch(() => null);
          const target = json?.data?.found && json?.data?.canonicalPath ? json.data.canonicalPath : `/${m[1]}/${newCitySlug}`;
          router.push(target);
        } catch {
          router.push(`/${m[1]}/${newCitySlug}`);
        }
      }
    } else if (
      segments.length === 1 &&
      cities.some((c) => c.slug.toLowerCase() === segments[0]!.toLowerCase())
    ) {
      router.push(`/${newCitySlug}`);
    } else if (segments[0] === "search" && typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      params.set("city", newCitySlug);
      router.push(`/search?${params.toString()}`);
    }
  };

  const isBanner = variant === "banner";
  const isCompact = variant === "compact";

  return (
    <div ref={containerRef} className="relative h-full flex items-center">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`flex items-center gap-1.5 font-medium transition whitespace-nowrap ${
          isCompact
            ? "px-2 py-1 text-xs text-gray-800 bg-gray-100 rounded-lg border border-gray-200"
            : isBanner
              ? "h-full px-3.5 text-sm text-gray-800 border-r border-gray-200 hover:bg-gray-50 rounded-l-md"
              : "h-full px-3 text-xs text-gray-700 border-r border-gray-200 hover:text-[#FF6E04]"
        }`}
      >
        <MapPin className="w-3.5 h-3.5 text-[#FF6E04] shrink-0" />
        <span className={isCompact ? "max-w-[75px] truncate" : "max-w-[100px] truncate"}>
          {city || "Select City"}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-gray-400 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div
          className={`absolute left-0 top-[calc(100%+8px)] bg-white border border-gray-200 rounded-2xl shadow-2xl z-[90] p-3.5 animate-drop ${
            isCompact ? "w-[280px] right-0 left-auto" : "w-[340px] sm:w-[380px]"
          }`}
        >
          {/* Search input */}
          <div className="flex items-center gap-2 px-2.5 py-1.5 mb-2.5 border border-gray-200 rounded-lg focus-within:border-[#FF6E04]">
            <Search className="w-3.5 h-3.5 text-gray-400 shrink-0" />
            <input
              type="text"
              placeholder="Search Indian city or state..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full text-xs text-gray-800 outline-none bg-transparent"
              autoFocus
            />
          </div>

          {/* Popular Quick Pills */}
          {!query && popularCities.length > 0 && (
            <div className="mb-2.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1.5">
                Popular Cities
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {popularCities.slice(0, 9).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleSelect(c.name)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium border text-center truncate transition cursor-pointer ${
                      city === c.name
                        ? "bg-[#FFF3EC] border-[#FF6E04] text-[#FF6E04] font-semibold"
                        : "bg-gray-50 border-gray-200 text-gray-700 hover:border-orange-300 hover:bg-orange-50/40"
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Full List (capped at 120 rendered rows for instant responsiveness) */}
          <div className="max-h-52 overflow-y-auto space-y-0.5 orange-scrollbar">
            {isLoadingCities ? (
              <div className="flex items-center justify-center gap-2 py-6 text-xs text-gray-500">
                <span className="w-4 h-4 rounded-full border-2 border-[#FF6E04] border-t-transparent animate-spin" />
                <span>Loading cities...</span>
              </div>
            ) : (
              <>
                {filtered.slice(0, 120).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleSelect(c.name)}
                    className={`w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-center justify-between transition ${
                      c.name === city
                        ? "bg-orange-50 text-[#FF6E04] font-bold"
                        : "text-gray-700 hover:bg-gray-50"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <MapPin className="w-3 h-3 text-gray-400" />
                      <span>{c.name}</span>
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="text-[10px] text-gray-400">{c.state}</span>
                      {c.name === city && <Check className="w-3.5 h-3.5 text-[#FF6E04]" />}
                    </span>
                  </button>
                ))}
                {filtered.length > 120 && (
                  <p className="text-center text-[10px] text-gray-400 py-1.5">
                    Showing top 120 of {filtered.length} cities — type to narrow down
                  </p>
                )}
                {filtered.length === 0 && (
                  <p className="text-center text-xs text-gray-400 py-4">No matching cities</p>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
