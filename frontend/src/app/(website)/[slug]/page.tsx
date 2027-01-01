import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import {
  fetchBusinessBySlug,
  fetchBusinessesByCategoryAndCity,
  fetchBusinessesList,
  fetchCategoryFeaturesAndFields,
  fetchJobsList,
  fetchMarketplaceList,
  fetchPropertiesList,
  fetchPublicCategories,
  fetchPublicCities,
  resolveLegacySurl,
} from "@/lib/server/publicApi";
import { BusinessDetailView } from "@/components/website/BusinessDetailView";
import { CategoryDirectoryView } from "@/components/website/CategoryDirectoryView";
import { SeoModuleDirectoryView } from "@/components/website/SeoModuleDirectoryView";
import { BusinessClientPreview } from "@/components/website/BusinessClientPreview";
import { ENV, resolveMediaUrl } from "@/config/env";
import { buildBusinessSchemas, buildDirectorySchemas } from "@/lib/seo/structuredData";

export const dynamic = "force-dynamic";

type SearchParamsShape = Record<string, string | string[] | undefined>;

function readParam(sp: SearchParamsShape, key: string): string {
  const val = sp[key];
  if (Array.isArray(val)) return val[0] || "";
  return val || "";
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  if (!slug || slug === "assets" || slug.startsWith("_next") || slug.includes(".")) {
    return { title: "Not Found | AddressGuru India" };
  }

  const bizRes = await fetchBusinessBySlug(slug);
  if (bizRes.listing) {
    const l = bizRes.listing;
    const title = l.seo?.title || `${l.businessName}${l.city ? ` in ${l.city}` : ""} | AddressGuru India`;
    const description =
      l.seo?.description || (l.description || "").slice(0, 160) || `Verified business listing for ${l.businessName}.`;
    const ogImg = resolveMediaUrl(l.logo || l.images?.[0], "/assets/bannerImg.png");
    return {
      title,
      description,
      openGraph: { title, description, images: [ogImg] },
      alternates: { canonical: `/${l.slug}` },
    };
  }

  // Check SEO pages (auto /top-<cat>-in-<city> or custom edited 1-segment slugs across all 4 modules)
  const resolvedSeo = await resolveLegacySurl(`/${slug}`);
  if (resolvedSeo?.matched && !resolvedSeo.redirectTo && resolvedSeo.category) {
    const catName = resolvedSeo.category.name;
    const cityName = resolvedSeo.city?.name || "";
    const defaultTitle = `Top ${catName}${cityName ? ` in ${cityName}` : " in India"} | AddressGuru India`;
    const defaultDesc = `Browse verified ${catName} listings${cityName ? ` in ${cityName}` : " across India"} on AddressGuru India.`;
    return {
      title: resolvedSeo.metaTitle || defaultTitle,
      description: resolvedSeo.metaDescription || defaultDesc,
      alternates: { canonical: resolvedSeo.canonicalPath || resolvedSeo.url || `/${slug}` },
    };
  }

  const [categories, cities] = await Promise.all([
    fetchPublicCategories(),
    fetchPublicCities(),
  ]);
  const norm = slug.toLowerCase();
  const cat = categories.find((c) => c.slug.toLowerCase() === norm);
  if (cat) {
    return {
      title: `${cat.name} in India | AddressGuru India`,
      description: cat.description || `Browse verified ${cat.name} businesses across India on AddressGuru.`,
      alternates: { canonical: `/${cat.slug}` },
    };
  }
  const city = cities.find((c) => c.slug.toLowerCase() === norm);
  if (city) {
    return {
      title: `Verified Businesses in ${city.name} | AddressGuru India`,
      description: `Discover top verified local businesses in ${city.name} on AddressGuru India.`,
      alternates: { canonical: `/${city.slug}` },
    };
  }
  return { title: "Listing or Category Not Found | AddressGuru India" };
}

export default async function RootDynamicSlugPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<SearchParamsShape>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const isPreview = readParam(sp, "preview") === "true";

  if (!slug || slug === "assets" || slug.startsWith("_next") || slug.includes(".")) {
    notFound();
  }

  const page = Math.max(1, Number(readParam(sp, "page")) || 1);
  const search = readParam(sp, "search");
  const verifiedOnly = readParam(sp, "ag_verified") === "true";
  const facilities = readParam(sp, "facilities");
  const services = readParam(sp, "services");
  const courses = readParam(sp, "courses");
  const paymentModes = readParam(sp, "paymentModes");
  const subCategory = readParam(sp, "subCategory");
  const onlyFor = readParam(sp, "onlyFor");
  const foodType = readParam(sp, "foodType");
  const minSeats = Number(readParam(sp, "minSeats")) || 0;
  const maxRoomPrice = Number(readParam(sp, "maxRoomPrice")) || 0;
  const roomSharing = readParam(sp, "roomSharing");
  const sort = readParam(sp, "sort_by") || readParam(sp, "sort");

  // 1. Check business listing slug first (or render client preview when ?preview=true so admin/owner JWT applies)
  if (isPreview) {
    return <BusinessClientPreview slug={slug} />;
  }

  const bizRes = await fetchBusinessBySlug(slug);
  if (bizRes.listing) {
    const isUnapproved =
      bizRes.listing.status !== "approved" || (bizRes.listing as any).isPublished === false;
    const schemas = buildBusinessSchemas(bizRes.listing);
    return (
      <>
        {schemas.map((schema, idx) => (
          <script
            key={idx}
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
          />
        ))}
        {isUnapproved && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 text-center text-xs font-semibold text-amber-900">
            Preview Mode — This listing is currently{" "}
            <span className="uppercase">{bizRes.listing.status}</span>
            {(bizRes.listing as any).isPublished === false ? " (Unpublished)" : ""} and only
            visible to you / admins until approved &amp; published.
          </div>
        )}
        <BusinessDetailView listing={bizRes.listing} />
      </>
    );
  }

  // 2. Check SEO pages table (auto-generated /top-<cat>-in-<city> or custom edited 1-segment slugs across all 4 modules)
  const resolvedSeo = await resolveLegacySurl(`/${slug}`);
  if (resolvedSeo?.redirectTo) {
    permanentRedirect(resolvedSeo.redirectTo);
  }
  // Fallback: if /top-<cat>-in-<city> was removed because a ranked legacy surl exists, redirect there directly
  if (!resolvedSeo?.matched) {
    const topMatch = /^top-(.+)-in-(.+)$/i.exec(slug);
    if (topMatch && topMatch[1] && topMatch[2]) {
      const { fetchCanonicalUrl } = await import("@/lib/server/publicApi");
      const canon = await fetchCanonicalUrl(topMatch[1], topMatch[2], "business");
      if (canon.found && canon.canonicalPath && canon.canonicalPath !== `/${slug}`) {
        permanentRedirect(canon.canonicalPath);
      }
    }
  }
  if (resolvedSeo?.matched && resolvedSeo.category) {
    const moduleKey = String(resolvedSeo.module || "business").toLowerCase();
    const catSlug = resolvedSeo.category.slug;
    const citySlug = resolvedSeo.city?.slug || "";
    const cityName = resolvedSeo.city?.name || "";
    const canonicalPath = resolvedSeo.canonicalPath || resolvedSeo.url || `/${slug}`;
    const base = ENV.SITE_URL.replace(/\/+$/, "");
    const heading = `Top ${resolvedSeo.category.name}${cityName ? ` in ${cityName}` : " in India"}`;
    const desc =
      resolvedSeo.metaDescription ||
      `Browse verified ${resolvedSeo.category.name} listings${cityName ? ` in ${cityName}` : " across India"} on AddressGuru India.`;

    if (moduleKey === "property") {
      const { properties, pagination } = await fetchPropertiesList({
        category: catSlug,
        city: citySlug || undefined,
        page,
        limit: 12,
      });
      const schemas = buildDirectorySchemas({
        title: resolvedSeo.metaTitle || heading,
        description: desc,
        path: canonicalPath,
        breadcrumbs: [
          { name: "Home", url: base },
          { name: "Properties", url: `${base}/properties` },
          { name: heading, url: `${base}${canonicalPath}` },
        ],
      });
      return (
        <>
          {schemas.map((schema, idx) => (
            <script key={idx} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
          ))}
          <SeoModuleDirectoryView
            moduleKey="property"
            title={heading}
            description={desc}
            canonicalPath={canonicalPath}
            categoryName={resolvedSeo.category.name}
            cityName={cityName || undefined}
            properties={properties}
            pagination={pagination}
          />
        </>
      );
    }

    if (moduleKey === "marketplace") {
      const { items, pagination } = await fetchMarketplaceList({
        category: catSlug,
        city: citySlug || undefined,
        page,
        limit: 12,
      });
      const schemas = buildDirectorySchemas({
        title: resolvedSeo.metaTitle || heading,
        description: desc,
        path: canonicalPath,
        breadcrumbs: [
          { name: "Home", url: base },
          { name: "Marketplace", url: `${base}/marketplace` },
          { name: heading, url: `${base}${canonicalPath}` },
        ],
      });
      return (
        <>
          {schemas.map((schema, idx) => (
            <script key={idx} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
          ))}
          <SeoModuleDirectoryView
            moduleKey="marketplace"
            title={heading}
            description={desc}
            canonicalPath={canonicalPath}
            categoryName={resolvedSeo.category.name}
            cityName={cityName || undefined}
            marketplaceItems={items}
            pagination={pagination}
          />
        </>
      );
    }

    if (moduleKey === "job") {
      const { jobs, pagination } = await fetchJobsList({
        category: catSlug,
        city: citySlug || undefined,
        page,
        limit: 20,
      });
      const schemas = buildDirectorySchemas({
        title: resolvedSeo.metaTitle || heading,
        description: desc,
        path: canonicalPath,
        breadcrumbs: [
          { name: "Home", url: base },
          { name: "Jobs", url: `${base}/jobs` },
          { name: heading, url: `${base}${canonicalPath}` },
        ],
      });
      return (
        <>
          {schemas.map((schema, idx) => (
            <script key={idx} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
          ))}
          <SeoModuleDirectoryView
            moduleKey="job"
            title={heading}
            description={desc}
            canonicalPath={canonicalPath}
            categoryName={resolvedSeo.category.name}
            cityName={cityName || undefined}
            jobs={jobs}
            pagination={pagination}
          />
        </>
      );
    }

    let bizListings: any[] = [];
    let bizPagination = { total: 0, page, limit: 20, totalPages: 1 };
    let bizCity = resolvedSeo.city || undefined;

    if (citySlug && resolvedSeo.city?.id) {
      const byCity = await fetchBusinessesByCategoryAndCity(catSlug, citySlug, {
        subCategory: subCategory || undefined,
        search: search || undefined,
        ag_verified: verifiedOnly || undefined,
        facilities: facilities || undefined,
        services: services || undefined,
        courses: courses || undefined,
        paymentModes: paymentModes || undefined,
        onlyFor: onlyFor || undefined,
        foodType: foodType || undefined,
        minSeats: minSeats > 0 ? minSeats : undefined,
        maxRoomPrice: maxRoomPrice > 0 ? maxRoomPrice : undefined,
        roomSharing: roomSharing || undefined,
        sort_by: sort || undefined,
        page,
        limit: 20,
      });
      if (byCity) {
        bizListings = byCity.listings;
        bizPagination = byCity.pagination;
        bizCity = byCity.city;
      }
    }
    if (bizListings.length === 0 && !subCategory && !onlyFor && !courses && !services && !facilities) {
      const fallback = await fetchBusinessesList({
        category: catSlug,
        city: citySlug || undefined,
        search: search || undefined,
        isVerified: verifiedOnly || undefined,
        sort: sort || undefined,
        page,
        limit: 20,
      });
      bizListings = fallback.listings;
      bizPagination = fallback.pagination;
    }

    const categoryFeatures = await fetchCategoryFeaturesAndFields(catSlug);
    const bizSchemas = buildDirectorySchemas({
      title: resolvedSeo.metaTitle || heading,
      description: desc,
      path: canonicalPath,
      breadcrumbs: [
        { name: "Home", url: base },
        { name: resolvedSeo.category.name, url: `${base}/${catSlug}` },
        ...(bizCity?.name ? [{ name: bizCity.name, url: `${base}${canonicalPath}` }] : []),
      ],
    });

    return (
      <>
        {bizSchemas.map((schema, idx) => (
          <script
            key={idx}
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
          />
        ))}
        <CategoryDirectoryView
          title={heading}
          category={resolvedSeo.category}
          city={bizCity?.id ? bizCity : undefined}
          listings={bizListings}
          pagination={bizPagination}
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
            sort,
          }}
        />
      </>
    );
  }

  // 3. Check category slug
  const [categories, cities] = await Promise.all([
    fetchPublicCategories(),
    fetchPublicCities(),
  ]);
  const normalized = slug.toLowerCase().trim();
  const matchedCategory = categories.find((c) => c.slug.toLowerCase() === normalized);

  if (matchedCategory) {
    const [{ listings, pagination }, categoryFeatures] = await Promise.all([
      fetchBusinessesList({
        category: matchedCategory.slug,
        subCategory: subCategory || undefined,
        search: search || undefined,
        isVerified: verifiedOnly || undefined,
        facilities: facilities || undefined,
        services: services || undefined,
        courses: courses || undefined,
        paymentModes: paymentModes || undefined,
        onlyFor: onlyFor || undefined,
        foodType: foodType || undefined,
        minSeats: minSeats > 0 ? minSeats : undefined,
        maxRoomPrice: maxRoomPrice > 0 ? maxRoomPrice : undefined,
        roomSharing: roomSharing || undefined,
        sort: sort || undefined,
        page,
        limit: 20,
      }),
      fetchCategoryFeaturesAndFields(matchedCategory.slug),
    ]);

    const base = ENV.SITE_URL.replace(/\/+$/, "");
    const dirSchemas = buildDirectorySchemas({
      title: `${matchedCategory.name} in India`,
      description:
        matchedCategory.description ||
        `Browse verified ${matchedCategory.name} businesses across India on AddressGuru.`,
      path: `/${matchedCategory.slug}`,
      breadcrumbs: [
        { name: "Home", url: base },
        { name: matchedCategory.name, url: `${base}/${matchedCategory.slug}` },
      ],
      faqs: Array.isArray((categoryFeatures as any)?.seoContent?.faqs)
        ? (categoryFeatures as any).seoContent.faqs
        : [],
    });

    return (
      <>
        {dirSchemas.map((schema, idx) => (
          <script
            key={idx}
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
          />
        ))}
        <CategoryDirectoryView
          title={`${matchedCategory.name} in India`}
          category={matchedCategory}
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
            sort,
          }}
        />
      </>
    );
  }

  // 3. Check city slug
  const matchedCity = cities.find((c) => c.slug.toLowerCase() === normalized);
  if (matchedCity) {
    const { listings, pagination } = await fetchBusinessesList({
      city: matchedCity.slug,
      search: search || undefined,
      isVerified: verifiedOnly || undefined,
      facilities: facilities || undefined,
      services: services || undefined,
      paymentModes: paymentModes || undefined,
      sort: sort || undefined,
      page,
      limit: 20,
    });

    const base = ENV.SITE_URL.replace(/\/+$/, "");
    const citySchemas = buildDirectorySchemas({
      title: `Verified Businesses in ${matchedCity.name}`,
      description: `Discover top verified local businesses in ${matchedCity.name} on AddressGuru India.`,
      path: `/${matchedCity.slug}`,
      breadcrumbs: [
        { name: "Home", url: base },
        { name: matchedCity.name, url: `${base}/${matchedCity.slug}` },
      ],
    });

    return (
      <>
        {citySchemas.map((schema, idx) => (
          <script
            key={idx}
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
          />
        ))}
        <CategoryDirectoryView
          title={`Verified Businesses in ${matchedCity.name}`}
          city={matchedCity}
          listings={listings}
          pagination={pagination}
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
            sort,
          }}
        />
      </>
    );
  }

  // 4. Owner/admin preview fallback if token lives only in localStorage/sessionStorage
  return <BusinessClientPreview slug={slug} requireAuthHint={!isPreview} />;
}
