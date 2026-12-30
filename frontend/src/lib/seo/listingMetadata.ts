import type { Metadata } from "next";
import { cookies } from "next/headers";
import { ENV } from "@/config/env";

export type ListingKind = "business" | "property" | "marketplace" | "job";

const ENDPOINT_MAP: Record<ListingKind, string> = {
  business: "/businesses",
  property: "/properties",
  marketplace: "/marketplace",
  job: "/jobs",
};

const ROUTE_PREFIX_MAP: Record<ListingKind, string> = {
  business: "",
  property: "/properties",
  marketplace: "/marketplace",
  job: "/jobs",
};

async function getServerAuthHeaders(): Promise<Record<string, string>> {
  try {
    const store = await cookies();
    const token =
      store.get("accessToken")?.value ||
      store.get("authToken")?.value ||
      store.get("ag_token")?.value ||
      store.get("token")?.value;
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}

export async function fetchApprovedListingForSeo(
  kind: ListingKind,
  slug: string
): Promise<Record<string, unknown> | null> {
  if (ENV.USE_MOCK_DATA) return null;
  const cleanSlug = decodeURIComponent(slug || "").trim();
  if (!cleanSlug) return null;
  try {
    const res = await fetch(
      `${ENV.API_URL.replace(/\/+$/, "")}${ENDPOINT_MAP[kind]}/${encodeURIComponent(cleanSlug)}`,
      { cache: "no-store" }
    );
    if (!res.ok) return null;
    const json = await res.json();
    const item = json?.data ?? json;
    if (!item || (item.status && String(item.status).toUpperCase() !== "APPROVED")) {
      return null;
    }
    return item as Record<string, unknown>;
  } catch {
    return null;
  }
}

export async function buildListingMetadata(
  kind: ListingKind,
  slug: string
): Promise<Metadata> {
  const cleanSlug = decodeURIComponent(slug || "").trim();
  const canonical = `${ENV.SITE_URL}${ROUTE_PREFIX_MAP[kind]}/${cleanSlug}`;
  const fallbackTitle = cleanSlug
    .split("-")
    .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1) : ""))
    .join(" ");

  if (ENV.USE_MOCK_DATA) {
    return {
      title: `${fallbackTitle} | ${ENV.APP_NAME}`,
      description: `Explore ${fallbackTitle} on ${ENV.APP_NAME}. Verified details, contact info, and reviews.`,
      alternates: { canonical },
    };
  }

  try {
    const headers = await getServerAuthHeaders();
    const res = await fetch(
      `${ENV.API_URL.replace(/\/+$/, "")}${ENDPOINT_MAP[kind]}/${encodeURIComponent(cleanSlug)}`,
      { headers, cache: "no-store" }
    );

    if (res.status === 404) {
      if (kind === "business") {
        // [slug]/layout.tsx also wraps /[slug] and /[slug]/[city] category/city routes — check category and city before falling back
        const [catRes, cityRes] = await Promise.all([
          fetch(
            `${ENV.API_URL.replace(/\/+$/, "")}/categories/${encodeURIComponent(cleanSlug)}`,
            { cache: "no-store" }
          ).catch(() => null),
          fetch(
            `${ENV.API_URL.replace(/\/+$/, "")}/locations/${encodeURIComponent(cleanSlug)}`,
            { cache: "no-store" }
          ).catch(() => null),
        ]);
        if (catRes?.ok) {
          return {
            title: `Best ${fallbackTitle} in ${ENV.DEFAULT_CITY} | ${ENV.APP_NAME}`,
            description: `Find top rated ${fallbackTitle} providers on ${ENV.APP_NAME}.`,
            alternates: { canonical },
          };
        }
        if (cityRes?.ok) {
          return {
            title: `Verified Businesses in ${fallbackTitle} | ${ENV.APP_NAME}`,
            description: `Explore verified local businesses and services in ${fallbackTitle} on ${ENV.APP_NAME}.`,
            alternates: { canonical },
          };
        }
      }
      // Do NOT call notFound() here — layout metadata runs before client/owner/admin preview
      // (including ?preview=true and localStorage/sessionStorage tokens). Let the page render preview or 404.
      return {
        title: `${fallbackTitle} | ${ENV.APP_NAME}`,
        robots: { index: false, follow: false },
      };
    }

    if (!res.ok) {
      return {
        title: `${fallbackTitle} | ${ENV.APP_NAME}`,
        alternates: { canonical },
      };
    }

    const json = await res.json();
    const item = json?.data ?? json;

    if (!item) {
      return {
        title: `${fallbackTitle} | ${ENV.APP_NAME}`,
        robots: { index: false, follow: false },
      };
    }

    const isUnapproved = item.status && String(item.status).toUpperCase() !== "APPROVED";

    const title =
      item?.seo?.title ||
      item?.businessName ||
      item?.title ||
      fallbackTitle;
    const cityName = item?.city?.name || item?.city || ENV.DEFAULT_CITY;
    const rawDesc =
      item?.seo?.description ||
      item?.description ||
      `${title} in ${cityName} on ${ENV.APP_NAME}.`;
    const description = String(rawDesc).slice(0, 160);
    const firstImage = Array.isArray(item?.images) && item.images[0] ? item.images[0] : null;

    return {
      title: `${title} - ${cityName} | ${ENV.APP_NAME}`,
      description,
      ...(isUnapproved ? { robots: { index: false, follow: false } } : { alternates: { canonical } }),
      openGraph: {
        title: `${title} - ${cityName}`,
        description,
        url: canonical,
        type: "website",
        ...(firstImage ? { images: [{ url: firstImage }] } : {}),
      },
    };
  } catch (err) {
    // Re-throw Next.js notFound() digest error if ever thrown upstream
    if (err && typeof err === "object" && "digest" in err) {
      throw err;
    }
    return {
      title: `${fallbackTitle} | ${ENV.APP_NAME}`,
      alternates: { canonical },
    };
  }
}
