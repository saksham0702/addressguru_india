import React from "react";
import { fetchPropertiesList, fetchPublicCategories } from "@/lib/server/publicApi";
import { PropertiesDirectoryClient } from "@/components/website/PropertiesDirectoryClient";

export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const read = (sp: SP, key: string) => {
  const v = sp[key];
  return Array.isArray(v) ? v[0] || "" : v || "";
};

const readNum = (sp: SP, key: string): number | undefined => {
  const raw = read(sp, key).trim();
  if (!raw) return undefined;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
};

export default async function PropertiesPage({
  searchParams,
}: {
  searchParams: Promise<SP>;
}) {
  const sp = await searchParams;
  const page = Math.max(1, Number(read(sp, "page")) || 1);
  const category = read(sp, "category");
  const purpose = read(sp, "purpose");
  const search = read(sp, "search") || read(sp, "city");
  const priceMin = readNum(sp, "priceMin");
  const priceMax = readNum(sp, "priceMax");
  const areaMin = readNum(sp, "areaMin");
  const areaMax = readNum(sp, "areaMax");
  const bedrooms = read(sp, "bedrooms");
  const sortBy = read(sp, "sortBy") || "latest";

  const [{ properties, pagination, categoryCounts }, categories] = await Promise.all([
    fetchPropertiesList({
      category: category || undefined,
      purpose: purpose || undefined,
      search: search && !["all", "india", "uae"].includes(search.toLowerCase()) ? search : undefined,
      priceMin,
      priceMax,
      areaMin,
      areaMax,
      bedrooms: bedrooms || undefined,
      sortBy,
      includeCategoryCounts: true,
      page,
      limit: 12,
    }),
    fetchPublicCategories("PROPERTY"),
  ]);

  const leanProperties = properties.map((p: any) => {
    const rawPurpose = String(p.purpose || p.listingType || "sale").toLowerCase();
    const listingType = rawPurpose.includes("rent")
      ? "For Rent"
      : rawPurpose.includes("lease")
        ? "For Lease"
        : "For Sale";
    return {
      id: p.id,
      title: p.title,
      slug: p.slug,
      listingType,
      category: p.category,
      categorySlug: p.categorySlug || "",
      price: p.price,
      pricePeriod: p.pricePeriod,
      areaSqFt: Number(p.areaSqFt ?? p.areaSize ?? 0) || 0,
      areaUnit: p.areaUnit || "sq.ft",
      bedrooms: p.bedrooms ?? undefined,
      bathrooms: p.bathrooms ?? undefined,
      city: p.city,
      stateName: p.stateName || "",
      locality: p.locality || "",
      address: p.address || "",
      countryCode: p.countryCode || "+91",
      phone: p.phone || p.mobileNumber || "",
      images: Array.isArray(p.images) ? p.images.slice(0, 5) : [],
      isVerified: Boolean(p.isVerified),
      paid: Boolean(p.paid),
      isFeatured: Boolean(p.isFeatured),
    };
  }) as any;

  const leanCategories = categories
    .filter((c) => !(c as any).parentId)
    .map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      type: c.type,
      parentId: null,
    })) as any;

  return (
    <PropertiesDirectoryClient
      initialProperties={leanProperties}
      initialPagination={pagination}
      initialCategoryCounts={categoryCounts}
      categories={leanCategories}
      initialCategorySlug={category}
      initialPurpose={purpose}
      initialSearch={search && !["all", "india", "uae"].includes(search.toLowerCase()) ? search : ""}
      initialPriceMin={priceMin !== undefined ? String(priceMin) : ""}
      initialPriceMax={priceMax !== undefined ? String(priceMax) : ""}
      initialAreaMin={areaMin !== undefined ? String(areaMin) : ""}
      initialAreaMax={areaMax !== undefined ? String(areaMax) : ""}
      initialBedrooms={bedrooms}
      initialSortBy={sortBy}
    />
  );
}
