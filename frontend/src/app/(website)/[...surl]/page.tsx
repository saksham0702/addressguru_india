import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  fetchBusinessesByCategoryAndCity,
  fetchBusinessesList,
  fetchCategoryFeaturesAndFields,
  resolveLegacySurl,
} from "@/lib/server/publicApi";
import { CategoryDirectoryView } from "@/components/website/CategoryDirectoryView";
import { ENV } from "@/config/env";
import { buildDirectorySchemas } from "@/lib/seo/structuredData";

export const dynamic = "force-dynamic";

/**
 * Preserves ALL 5,267 legacy indexed AddressGuru India URLs (surls), e.g.:
 *   /Coaching-Institute/Dehradun/MQ==
 *   /Taxi-Service/near%20Shiv%20mandir/Dehradun/OA==
 *   /list-of-/5/Colleges/Dehradun/NTE=
 *   /top-of-/15/Colleges/Dehradun/NTE=
 *
 * Serves 200 OK with the exact matching directory listings and a canonical tag
 * pointing to the clean `/{category}/{city}` URL for SEO equity preservation.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ surl: string[] }>;
}): Promise<Metadata> {
  const { surl } = await params;
  const rawPath = "/" + (surl || []).join("/");
  const resolved = await resolveLegacySurl(rawPath);
  if (!resolved?.matched || !resolved.category) {
    return { title: "Page Not Found | AddressGuru India" };
  }
  const catName = resolved.category.name;
  const cityName = resolved.city?.name || "";
  const prefix = resolved.limitCount ? `Top ${resolved.limitCount} ` : "";
  const loc = resolved.locality ? `near ${resolved.locality}, ` : "";
  return {
    title: `${prefix}${catName}${cityName ? ` ${loc}in ${cityName}` : ""} | AddressGuru India`,
    description: `Browse verified ${catName} listings ${cityName ? `in ${cityName}` : "across India"} on AddressGuru India.`,
    alternates: { canonical: resolved.canonicalPath || `/${resolved.category.slug}` },
  };
}

export default async function LegacySurlCatchAllPage({
  params,
  searchParams,
}: {
  params: Promise<{ surl: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { surl } = await params;
  const sp = await searchParams;
  const rawPath = "/" + (surl || []).join("/");
  const resolved = await resolveLegacySurl(rawPath);
  if (!resolved?.matched || !resolved.category) {
    notFound();
  }

  const page = Math.max(1, Number(Array.isArray(sp.page) ? sp.page[0] : sp.page) || 1);
  const readSp = (k: string) => {
    const v = sp[k];
    return Array.isArray(v) ? v[0] || "" : v || "";
  };
  const limit = resolved.limitCount ? Math.min(20, Math.max(1, resolved.limitCount)) : 20;
  const catSlug = resolved.category.slug;
  const citySlug = resolved.city?.slug || "";
  const locality = resolved.locality || "";

  const surlFilters = resolved.filters || {};
  const subCategory = readSp("subCategory") || surlFilters.subCategory || "";
  const onlyFor = readSp("onlyFor") || surlFilters.onlyFor || "";
  const courses =
    readSp("courses") ||
    (Array.isArray(surlFilters.courses) ? surlFilters.courses.join(",") : "");
  const services =
    readSp("services") ||
    (Array.isArray(surlFilters.services) ? surlFilters.services.join(",") : "");
  const facilities =
    readSp("facilities") ||
    (Array.isArray(surlFilters.facilities) ? surlFilters.facilities.join(",") : "");
  const paymentModes = readSp("paymentModes");
  const foodType = readSp("foodType");
  const minSeats = Number(readSp("minSeats")) || 0;
  const maxRoomPrice = Number(readSp("maxRoomPrice")) || 0;
  const roomSharing = readSp("roomSharing");
  const verifiedOnly = readSp("ag_verified") === "true";
  const search = readSp("search") || surlFilters.search || locality || "";

  let listings: any[] = [];
  let pagination = { total: 0, page, limit, totalPages: 1 };
  let cityObj = resolved.city || undefined;

  if (citySlug && resolved.city?.id) {
    const byCity = await fetchBusinessesByCategoryAndCity(catSlug, citySlug, {
      page,
      limit,
      subCategory: subCategory || undefined,
      onlyFor: onlyFor || undefined,
      courses: courses || undefined,
      services: services || undefined,
      facilities: facilities || undefined,
      paymentModes: paymentModes || undefined,
      foodType: foodType || undefined,
      minSeats: minSeats > 0 ? minSeats : undefined,
      maxRoomPrice: maxRoomPrice > 0 ? maxRoomPrice : undefined,
      roomSharing: roomSharing || undefined,
      ag_verified: verifiedOnly || undefined,
      search: search || undefined,
    });
    if (byCity) {
      listings = byCity.listings;
      pagination = byCity.pagination;
      cityObj = byCity.city;
    }
  }
  if (listings.length === 0 && !subCategory && !onlyFor && !courses && !services && !facilities) {
    const fallback = await fetchBusinessesList({
      category: catSlug,
      city: citySlug || undefined,
      search: search || undefined,
      page,
      limit,
    });
    listings = fallback.listings;
    pagination = fallback.pagination;
  }

  const categoryFeatures = await fetchCategoryFeaturesAndFields(catSlug);
  const prefix = resolved.limitCount ? `Top ${resolved.limitCount} ` : "";
  const filterPrefix = resolved.filterToken ? `${resolved.filterToken} ` : "";
  const title = `${prefix}${filterPrefix}${resolved.category.name}${
    cityObj?.name ? ` in ${locality ? `${locality}, ` : ""}${cityObj.name}` : " in India"
  }`;

  const base = ENV.SITE_URL.replace(/\/+$/, "");
  const schemas = buildDirectorySchemas({
    title,
    description: `Browse verified ${title} listings on AddressGuru India.`,
    path: resolved.canonicalPath || `/${catSlug}`,
    breadcrumbs: [
      { name: "Home", url: base },
      { name: resolved.category.name, url: `${base}/${catSlug}` },
      ...(cityObj?.slug ? [{ name: cityObj.name, url: `${base}/${catSlug}/${cityObj.slug}` }] : []),
    ],
  });

  return (
    <>
      {schemas.map((schema, idx) => (
        <script
          key={idx}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ))}
      <CategoryDirectoryView
        title={title}
        category={resolved.category}
        city={cityObj?.id ? cityObj : undefined}
        listings={listings}
        pagination={pagination}
        categoryFeatures={categoryFeatures}
        initialFilters={{
          search,
          verifiedOnly,
          facilities: facilities ? facilities.split(",").filter(Boolean) : [],
          services: services ? services.split(",").filter(Boolean) : [],
          courses: courses ? courses.split(",").filter(Boolean) : [],
          paymentModes: paymentModes ? paymentModes.split(",").filter(Boolean) : [],
          subCategory,
          onlyFor,
          foodType,
          minSeats: minSeats > 0 ? minSeats : undefined,
          maxRoomPrice: maxRoomPrice > 0 ? maxRoomPrice : undefined,
          roomSharing,
          sort: resolved.limitCount ? "popular" : "",
        }}
      />
    </>
  );
}
