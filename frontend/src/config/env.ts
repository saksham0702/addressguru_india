/**
 * Centralized Runtime Configuration & Environment Accessor
 * All `process.env.NEXT_PUBLIC_*` variables MUST be read through this module.
 */

export const ENV = {
  APP_NAME: process.env.NEXT_PUBLIC_APP_NAME || "AddressGuru India",
  APP_TAGLINE:
    process.env.NEXT_PUBLIC_APP_TAGLINE ||
    "Search Just One Click Away - India's Trusted Local Search Engine",
  SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || "https://addressguru.in",
  DEFAULT_CITY: process.env.NEXT_PUBLIC_DEFAULT_CITY || "Delhi",
  COUNTRY: process.env.NEXT_PUBLIC_COUNTRY || "India",
  COUNTRY_CODE: process.env.NEXT_PUBLIC_COUNTRY_CODE || "+91",
  DEFAULT_CURRENCY: process.env.NEXT_PUBLIC_DEFAULT_CURRENCY || "INR",
  CURRENCY_SYMBOL: process.env.NEXT_PUBLIC_CURRENCY_SYMBOL || "₹",

  API_URL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1",
  MEDIA_URL: process.env.NEXT_PUBLIC_MEDIA_URL || "http://localhost:4000",

  /** When true, Services serve typed in-memory mock datasets without calling the network */
  USE_MOCK_DATA: (process.env.NEXT_PUBLIC_USE_MOCK_DATA ?? "true") === "true",

  GOOGLE_CLIENT_ID: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "",
  GA_MEASUREMENT_ID: process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "",
} as const;

/**
 * Resolves relative upload paths or full remote URLs into a safe `<img src>` / `<Image src>` string.
 */
export function resolveMediaUrl(src?: string | null, fallback = "/assets/bannerImg.png"): string {
  if (!src || typeof src !== "string") return fallback;
  const trimmed = src.trim().replace(/\\/g, "/");
  if (!trimmed) return fallback;

  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("data:image/") ||
    trimmed.startsWith("blob:")
  ) {
    return trimmed;
  }

  // Local frontend `/assets/...` static paths stay untouched
  if (trimmed.startsWith("/assets/") || trimmed.startsWith("assets/")) {
    return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  }

  const cleanPath = trimmed.startsWith("/") ? trimmed.slice(1) : trimmed;

  // Legacy subdirectory paths (e.g. "business/uttarakhand/2023/05/foo.jpeg",
  // "marketplace/...", "job_images/...", "property/...") live under Laravel's public /storage/ disk.
  if (/^(business|marketplace|job_images|property|properties)\//i.test(cleanPath)) {
    const legacySiteBase = (
      process.env.NEXT_PUBLIC_LEGACY_STORAGE_URL || "https://www.addressguru.in/storage"
    ).replace(/\/+$/, "");
    return `${legacySiteBase}/${cleanPath}`;
  }

  // Bare legacy image filenames (e.g. "1618904485.png") live on addressguru.in/images/
  if (!cleanPath.includes("/") && /\.(png|jpe?g|webp|gif|svg|avif)$/i.test(cleanPath)) {
    const legacyBase = (
      process.env.NEXT_PUBLIC_LEGACY_MEDIA_URL || "https://www.addressguru.in/images"
    ).replace(/\/+$/, "");
    return `${legacyBase}/${cleanPath}`;
  }

  const base = ENV.MEDIA_URL.replace(/\/+$/, "");
  return `${base}/${cleanPath}`;
}
