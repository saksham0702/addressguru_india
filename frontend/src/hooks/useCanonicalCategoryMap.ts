"use client";

import { useCallback, useEffect, useState } from "react";
import { apiClient } from "@/lib/http/apiClient";
import { slugController } from "@/controllers/slug.controller";

interface CacheEntry {
  expiresAt: number;
  map: Record<string, string>;
}

const TTL_MS = 5 * 60 * 1000;
const cityMapCache = new Map<string, CacheEntry>();
const inflightRequests = new Map<string, Promise<Record<string, string>>>();

function normalizeCitySlug(city?: string): string {
  return String(city || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-");
}

async function loadCanonicalMap(
  citySlug: string,
  moduleKey: string
): Promise<Record<string, string>> {
  const key = `${moduleKey}::${citySlug}`;
  const now = Date.now();
  const cached = cityMapCache.get(key);
  if (cached && now < cached.expiresAt) return cached.map;

  const existingPromise = inflightRequests.get(key);
  if (existingPromise) return existingPromise;

  const req = apiClient
    .get<{ map?: Record<string, string> }>("/surls/canonical-map", {
      city: citySlug,
      module: moduleKey,
    })
    .then((res) => {
      const map = res?.map && typeof res.map === "object" ? res.map : {};
      cityMapCache.set(key, { expiresAt: Date.now() + TTL_MS, map });
      return map;
    })
    .catch(() => ({}))
    .finally(() => {
      inflightRequests.delete(key);
    });

  inflightRequests.set(key, req);
  return req;
}

/**
 * Fetches & caches the city-wide `{ [categorySlug]: canonicalUrl }` map once per city
 * so clicking any category links directly to its ranked legacy surl (e.g. `/Coaching-Institute/Dehradun/MQ==`)
 * or its auto-generated `/top-<cat>-in-<city>` page with zero redirect hop.
 */
export function useCanonicalCategoryMap(city?: string, moduleKey = "business") {
  const citySlug = normalizeCitySlug(city);
  const [map, setMap] = useState<Record<string, string>>(() => {
    if (!citySlug || citySlug === "india" || citySlug === "all") return {};
    return cityMapCache.get(`${moduleKey}::${citySlug}`)?.map || {};
  });

  useEffect(() => {
    if (!citySlug || citySlug === "india" || citySlug === "all") {
      setMap({});
      return;
    }
    const cached = cityMapCache.get(`${moduleKey}::${citySlug}`);
    if (cached && Date.now() < cached.expiresAt) {
      setMap(cached.map);
      return;
    }
    let active = true;
    loadCanonicalMap(citySlug, moduleKey).then((next) => {
      if (active) setMap(next);
    });
    return () => {
      active = false;
    };
  }, [citySlug, moduleKey]);

  const getCanonicalCategoryUrl = useCallback(
    (categorySlug: string, explicitCitySlug?: string) => {
      const cleanCat = String(categorySlug || "").toLowerCase().replace(/\s+/g, "-");
      const targetCity = explicitCitySlug ? normalizeCitySlug(explicitCitySlug) : citySlug;
      if (targetCity && targetCity !== "india" && targetCity !== "all") {
        const mapped = map[cleanCat];
        if (mapped) return mapped;
      }
      return slugController.getCategoryUrl(categorySlug, targetCity || undefined);
    },
    [map, citySlug]
  );

  return { canonicalMap: map, getCanonicalCategoryUrl };
}
