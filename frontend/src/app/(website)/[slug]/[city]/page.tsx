import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { permanentRedirect } from "next/navigation";
import {
  fetchBusinessesByCategoryAndCity,
  fetchBusinessesList,
  fetchCanonicalUrl,
  fetchCategoryFeaturesAndFields,
  fetchPublicCategories,
} from "@/lib/server/publicApi";
import { CategoryDirectoryView } from "@/components/website/CategoryDirectoryView";
import { ENV } from "@/config/env";
import { buildDirectorySchemas } from "@/lib/seo/structuredData";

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
  params: Promise<{ slug: string; city: string }>;
}): Promise<Metadata> {
  const { slug, city } = await params;
  const catLabel = slug.replace(/-/g, " ");
  const cityLabel = city.toLowerCase() === "india" ? "India" : city.replace(/-/g, " ");
  const canonicalRes =
    city.toLowerCase() !== "india" ? await fetchCanonicalUrl(slug, city, "business") : null;
  const canonicalPath =
    canonicalRes?.found && canonicalRes.canonicalPath
      ? canonicalRes.canonicalPath
      : `/${slug}/${city}`;
  return {
    title: `Best ${catLabel} in ${cityLabel} | AddressGuru India`,
    description: `Browse verified ${catLabel} listings in ${cityLabel}. Compare ratings, services, facilities, and contact businesses directly on AddressGuru India.`,
    alternates: { canonical: canonicalPath },
  };
}

export default async function CategoryInCityPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; city: string }>;
  searchParams: Promise<SearchParamsShape>;
}) {
  const { slug, city } = await params;
  const sp = await searchParams;

  // SSR fallback redirect if request bypassed middleware (middleware emits true HTTP 301)
  if (city.toLowerCase() !== "india" && city.toLowerCase() !== "all") {
    const canon = await fetchCanonicalUrl(slug, city, "business");
    if (canon.found && canon.canonicalPath && canon.canonicalPath !== `/${slug}/${city}`) {
      const qs = new URLSearchParams();
      for (const [k, v] of Object.entries(sp)) {
        if (typeof v === "string" && v) qs.set(k, v);
        else if (Array.isArray(v) && v[0]) qs.set(k, v[0]);
      }
      const query = qs.toString();
      permanentRedirect(query ? `${canon.canonicalPath}?${query}` : canon.canonicalPath);
    }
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
  const sortBy = readParam(sp, "sort_by") || readParam(sp, "sort");

  const initialFilters = {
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
    sort: sortBy,
  };

  if (city.toLowerCase() === "india") {
    const categories = await fetchPublicCategories();
    const matchedCat = categories.find((c) => c.slug.toLowerCase() === slug.toLowerCase());
    if (!matchedCat) {
      return (
        <div className="max-w-3xl mx-auto px-4 py-24 text-center space-y-4">
          <h1 className="text-2xl font-black text-slate-900">Category Not Found</h1>
          <p className="text-sm text-slate-500">
            We couldn&apos;t find that category at{" "}
            <code className="bg-slate-100 px-2 py-0.5 rounded">/{slug}/{city}</code>.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link href="/" className="px-5 py-2.5 rounded-xl bg-[#FF6E04] text-white text-xs font-bold">
              Back to Homepage
            </Link>
          </div>
        </div>
      );
    }

    const [{ listings, pagination }, categoryFeatures] = await Promise.all([
      fetchBusinessesList({
        category: matchedCat.slug,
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
        sort: sortBy || undefined,
        page,
        limit: 20,
      }),
      fetchCategoryFeaturesAndFields(matchedCat.slug),
    ]);

    const base = ENV.SITE_URL.replace(/\/+$/, "");
    const indiaDirSchemas = buildDirectorySchemas({
      title: `Best ${matchedCat.name} in India`,
      description: `Browse verified ${matchedCat.name} listings in India on AddressGuru India.`,
      path: `/${matchedCat.slug}/india`,
      breadcrumbs: [
        { name: "Home", url: base },
        { name: matchedCat.name, url: `${base}/${matchedCat.slug}/india` },
      ],
      faqs: Array.isArray((categoryFeatures as any)?.seoContent?.faqs)
        ? (categoryFeatures as any).seoContent.faqs
        : [],
    });

    return (
      <>
        {indiaDirSchemas.map((schema, idx) => (
          <script
            key={idx}
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
          />
        ))}
        <CategoryDirectoryView
          title={`Best ${matchedCat.name} in India`}
          category={matchedCat}
          listings={listings}
          pagination={pagination}
          categoryFeatures={categoryFeatures}
          initialFilters={initialFilters}
        />
      </>
    );
  }

  const [result, categoryFeatures] = await Promise.all([
    fetchBusinessesByCategoryAndCity(slug, city, {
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
      sort_by: sortBy || undefined,
      page,
      limit: 20,
    }),
    fetchCategoryFeaturesAndFields(slug),
  ]);

  if (!result) {
    const catName = slug.replace(/-/g, " ");
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center space-y-4">
        <h1 className="text-2xl font-black text-slate-900">Category or City Not Found</h1>
        <p className="text-sm text-slate-500">
          We couldn&apos;t find that category or city at{" "}
          <code className="bg-slate-100 px-2 py-0.5 rounded">/{slug}/{city}</code>.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <Link href="/" className="px-5 py-2.5 rounded-xl bg-[#FF6E04] text-white text-xs font-bold">
            Back to Homepage
          </Link>
          <Link
            href={`/search?q=${encodeURIComponent(catName)}`}
            className="px-5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold"
          >
            Search &ldquo;{catName}&rdquo;
          </Link>
        </div>
      </div>
    );
  }

  const base = ENV.SITE_URL.replace(/\/+$/, "");
  const cityDirSchemas = buildDirectorySchemas({
    title: `Best ${result.category.name} in ${result.city.name}`,
    description: `Browse verified ${result.category.name} listings in ${result.city.name} on AddressGuru India.`,
    path: `/${result.category.slug}/${result.city.slug}`,
    breadcrumbs: [
      { name: "Home", url: base },
      { name: result.category.name, url: `${base}/${result.category.slug}/india` },
      { name: result.city.name, url: `${base}/${result.category.slug}/${result.city.slug}` },
    ],
    faqs: Array.isArray((categoryFeatures as any)?.seoContent?.faqs)
      ? (categoryFeatures as any).seoContent.faqs
      : [],
  });

  return (
    <>
      {cityDirSchemas.map((schema, idx) => (
        <script
          key={idx}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ))}
      <CategoryDirectoryView
        title={`Best ${result.category.name} in ${result.city.name}`}
        category={result.category}
        city={result.city}
        listings={result.listings}
        pagination={result.pagination}
        categoryFeatures={categoryFeatures}
        initialFilters={initialFilters}
      />
    </>
  );
}
