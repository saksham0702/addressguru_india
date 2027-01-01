import React from "react";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import {
  fetchBusinessesByCategoryAndCity,
  fetchBusinessesList,
  fetchCategoryFeaturesAndFields,
  fetchJobsList,
  fetchMarketplaceList,
  fetchPropertiesList,
  resolveLegacySurl,
} from "@/lib/server/publicApi";
import { CategoryDirectoryView } from "@/components/website/CategoryDirectoryView";
import { SeoModuleDirectoryView } from "@/components/website/SeoModuleDirectoryView";
import { ENV } from "@/config/env";
import { buildDirectorySchemas } from "@/lib/seo/structuredData";

export const dynamic = "force-dynamic";

/**
 * Resolves ranked legacy AddressGuru India URLs (surls) and multi-segment SEO pages, e.g.:
 *   /Coaching-Institute/Dehradun/MQ==
 *   /Cafe-&-Restaurants/Pithoragarh/MTM=
 *   /Saloon/Almora/Ng==
 *   /Taxi-Service/near%20Shiv%20mandir/Dehradun/OA==
 *   /top/Boys/Hostel/Dehradun/Mg==
 *
 * Permanently deleted `/list-of*` URLs return 404.
 * Non-canonical duplicates and edited slugs redirect via middleware (HTTP 301).
 * Valid canonical pages render 200 OK with a self-canonical `<link rel="canonical">`.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ surl: string[] }>;
}): Promise<Metadata> {
  const { surl } = await params;
  const rawPath = "/" + (surl || []).join("/");
  const resolved = await resolveLegacySurl(rawPath);
  if (!resolved?.matched || resolved.redirectTo || !resolved.category) {
    return { title: "Page Not Found | AddressGuru India" };
  }
  const catName = resolved.category.name;
  const cityName = resolved.city?.name || "";
  const prefix = resolved.limitCount ? `Top ${resolved.limitCount} ` : "";
  const loc = resolved.locality ? `near ${resolved.locality}, ` : "";
  const defaultTitle = `${prefix}${catName}${cityName ? ` ${loc}in ${cityName}` : ""} | AddressGuru India`;
  const defaultDesc = `Browse verified ${catName} listings ${cityName ? `in ${cityName}` : "across India"} on AddressGuru India.`;
  return {
    title: resolved.metaTitle || defaultTitle,
    description: resolved.metaDescription || defaultDesc,
    alternates: { canonical: resolved.canonicalPath || resolved.url || rawPath },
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

  if (resolved?.redirectTo) {
    // SSR fallback (frontend/src/middleware.ts already emits true HTTP 301 before SSR runs)
    permanentRedirect(resolved.redirectTo);
  }

  if (!resolved?.matched || !resolved.category) {
    notFound();
  }

  const page = Math.max(1, Number(Array.isArray(sp.page) ? sp.page[0] : sp.page) || 1);
  const readSp = (k: string) => {
    const v = sp[k];
    return Array.isArray(v) ? v[0] || "" : v || "";
  };
  const catSlug = resolved.category.slug;
  const citySlug = resolved.city?.slug || "";
  const cityName = resolved.city?.name || "";
  const canonicalPath = resolved.canonicalPath || resolved.url || rawPath;
  const moduleKey = String(resolved.module || "business").toLowerCase();
  const base = ENV.SITE_URL.replace(/\/+$/, "");

  // Support multi-segment or custom-edited SEO pages for Property, Marketplace, and Job modules
  if (moduleKey === "property" || moduleKey === "marketplace" || moduleKey === "job") {
    const label =
      moduleKey === "property" ? "Properties" : moduleKey === "marketplace" ? "Marketplace" : "Jobs";
    const heading = `${resolved.category.name}${cityName ? ` in ${cityName}` : " in India"}`;
    const desc =
      resolved.metaDescription ||
      `Browse verified ${heading} ${label.toLowerCase()} listings on AddressGuru India.`;
    const limit = moduleKey === "job" ? 20 : 12;

    if (moduleKey === "property") {
      const { properties, pagination } = await fetchPropertiesList({
        category: catSlug,
        city: citySlug || undefined,
        page,
        limit,
      });
      return (
        <SeoModuleDirectoryView
          moduleKey="property"
          title={resolved.metaTitle || `Top ${heading}`}
          description={desc}
          canonicalPath={canonicalPath}
          categoryName={resolved.category.name}
          cityName={cityName || undefined}
          properties={properties}
          pagination={pagination}
        />
      );
    }
    if (moduleKey === "marketplace") {
      const { items, pagination } = await fetchMarketplaceList({
        category: catSlug,
        city: citySlug || undefined,
        page,
        limit,
      });
      return (
        <SeoModuleDirectoryView
          moduleKey="marketplace"
          title={resolved.metaTitle || `Top ${heading}`}
          description={desc}
          canonicalPath={canonicalPath}
          categoryName={resolved.category.name}
          cityName={cityName || undefined}
          marketplaceItems={items}
          pagination={pagination}
        />
      );
    }
    const { jobs, pagination } = await fetchJobsList({
      category: catSlug,
      city: citySlug || undefined,
      page,
      limit,
    });
    return (
      <SeoModuleDirectoryView
        moduleKey="job"
        title={resolved.metaTitle || `Top ${heading}`}
        description={desc}
        canonicalPath={canonicalPath}
        categoryName={resolved.category.name}
        cityName={cityName || undefined}
        jobs={jobs}
        pagination={pagination}
      />
    );
  }

  const limit = resolved.limitCount ? Math.min(20, Math.max(1, resolved.limitCount)) : 20;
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

  const schemas = buildDirectorySchemas({
    title: resolved.metaTitle || title,
    description:
      resolved.metaDescription || `Browse verified ${title} listings on AddressGuru India.`,
    path: canonicalPath,
    breadcrumbs: [
      { name: "Home", url: base },
      { name: resolved.category.name, url: `${base}/${catSlug}` },
      ...(cityObj?.slug ? [{ name: cityObj.name, url: `${base}${canonicalPath}` }] : []),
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
