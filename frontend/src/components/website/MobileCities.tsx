"use client";

import React, { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { X, MapPin, Search, Check } from "lucide-react";
import { useAuth } from "@/providers/AuthProvider";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { catalogService } from "@/services/catalog.service";
import { LocationCity } from "@/types";

interface MobileCitiesProps {
  isOpen: boolean;
  onClose: () => void;
}

export function MobileCities({ isOpen, onClose }: MobileCitiesProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { city, setCity } = useAuth();
  const { cities: contextCities, loading: catalogLoading } = useClassifieds();
  const [fallbackCities, setFallbackCities] = useState<LocationCity[]>([]);
  const [loadingFallback, setLoadingFallback] = useState(false);
  const [search, setSearch] = useState("");
  const [remoteCities, setRemoteCities] = useState<LocationCity[] | null>(null);
  const [searchingCities, setSearchingCities] = useState(false);

  useEffect(() => {
    if (!isOpen || contextCities.length > 0 || fallbackCities.length > 0) return;
    let active = true;
    setLoadingFallback(true);
    catalogService
      .searchCities("", 60)
      .then((list) => {
        if (active && Array.isArray(list)) setFallbackCities(list);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingFallback(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen, contextCities.length, fallbackCities.length]);

  useEffect(() => {
    if (!isOpen) return;
    const q = search.trim();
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
  }, [isOpen, search]);

  const cities = contextCities.length > 0 ? contextCities : fallbackCities;
  const isLoadingCities = (cities.length === 0 && (catalogLoading || loadingFallback)) || searchingCities;

  if (!isOpen) return null;

  const filtered =
    remoteCities !== null
      ? remoteCities
      : cities.filter(
          (c) =>
            c.name.toLowerCase().includes(search.toLowerCase()) ||
            c.state.toLowerCase().includes(search.toLowerCase())
        );

  return (
    <div className="fixed inset-0 z-[80] flex flex-col justify-end md:hidden">
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <div className="relative bg-white rounded-t-2xl max-h-[75vh] flex flex-col shadow-2xl z-10">
        {/* Handle bar */}
        <div className="w-12 h-1.5 bg-gray-300 rounded-full mx-auto mt-3 mb-2" />

        {/* Header */}
        <div className="px-4 pb-3 flex items-center justify-between border-b border-gray-100">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#FF6E04]" />
            <h3 className="text-base font-bold text-gray-900">Select Your City</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-gray-600"
            aria-label="Close City Selector"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search */}
        <div className="p-3 border-b border-gray-100">
          <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg focus-within:border-[#FF6E04]">
            <Search className="w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search Delhi, Mumbai, Bengaluru..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full text-sm text-gray-800 outline-none bg-transparent"
            />
          </div>
        </div>

        {/* City Grid & List (capped at 120 rows for mobile performance) */}
        <div className="overflow-y-auto p-4 space-y-2 flex-1">
          {isLoadingCities ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-gray-500">
              <span className="w-5 h-5 rounded-full border-2 border-[#FF6E04] border-t-transparent animate-spin" />
              <span>Loading cities...</span>
            </div>
          ) : (
            <>
              {filtered.slice(0, 120).map((c) => {
            const active = c.name === city;
            return (
              <button
                key={c.id}
                type="button"
                onClick={async () => {
                  setCity(c.name);
                  onClose();
                  const newCitySlug = c.name.toLowerCase().trim().replace(/\s+/g, "-");
                  const segments = (pathname || "/").split("/").filter(Boolean);
                  const nonCityFirstSegments = new Set([
                    "admin", "dashboard", "blogs", "jobs", "properties", "marketplace",
                    "about-us", "advertise", "contact-us", "gmb-auditor", "infringement-policy",
                    "login", "our-plans", "our-services", "posting-rules", "privacy-policy",
                    "real-estate", "refund-policy", "register", "terms-and-conditions", "website-audit",
                  ]);
                  const apiBase = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1").replace(/\/+$/, "");
                  const goCatCity = async (catSeg: string) => {
                    try {
                      const res = await fetch(`${apiBase}/surls/canonical?cat=${encodeURIComponent(catSeg)}&city=${encodeURIComponent(newCitySlug)}&module=business`);
                      const json = await res.json().catch(() => null);
                      router.push(json?.data?.found && json?.data?.canonicalPath ? json.data.canonicalPath : `/${catSeg}/${newCitySlug}`);
                    } catch {
                      router.push(`/${catSeg}/${newCitySlug}`);
                    }
                  };
                  if (segments.length === 2 && !nonCityFirstSegments.has(segments[0]!)) {
                    await goCatCity(segments[0]!);
                  } else if (segments.length === 3 && !nonCityFirstSegments.has(segments[0]!)) {
                    const catGuess = segments[0]!.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
                    await goCatCity(catGuess);
                  } else if (segments.length === 1 && /^top-(.+)-in-(.+)$/i.test(segments[0]!)) {
                    const m = /^top-(.+)-in-(.+)$/i.exec(segments[0]!);
                    if (m && m[1]) await goCatCity(m[1]);
                  } else if (
                    segments.length === 1 &&
                    cities.some((item) => item.slug.toLowerCase() === segments[0]!.toLowerCase())
                  ) {
                    router.push(`/${newCitySlug}`);
                  } else if (segments[0] === "search" && typeof window !== "undefined") {
                    const params = new URLSearchParams(window.location.search);
                    params.set("city", newCitySlug);
                    router.push(`/search?${params.toString()}`);
                  }
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-left transition ${
                  active
                    ? "bg-[#FFF3EC] border-[#FF6E04] text-[#FF6E04] font-bold"
                    : "bg-white border-gray-200 text-gray-800 hover:bg-gray-50"
                }`}
              >
                <div>
                  <p className="text-sm font-semibold">{c.name}</p>
                  <p className="text-[11px] text-gray-500">{c.state}</p>
                </div>
                {active && <Check className="w-4 h-4 text-[#FF6E04]" />}
              </button>
            );
              })}
              {filtered.length > 120 && (
                <p className="text-center text-xs text-gray-400 py-2">
                  Showing top 120 of {filtered.length} cities — type to search
                </p>
              )}
              {filtered.length === 0 && (
                <p className="text-center text-sm text-gray-500 py-8">No matching cities found</p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
