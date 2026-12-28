import React from "react";
import { fetchPropertiesList, fetchPublicCategories } from "@/lib/server/publicApi";
import { PropertiesDirectoryClient } from "@/components/website/PropertiesDirectoryClient";

export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const read = (sp: SP, key: string) => {
  const v = sp[key];
  return Array.isArray(v) ? v[0] || "" : v || "";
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
  const search = read(sp, "search");

  const [{ properties, pagination }, categories] = await Promise.all([
    fetchPropertiesList({
      category: category || undefined,
      purpose: purpose || undefined,
      search: search || undefined,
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
      price: p.price,
      pricePeriod: p.pricePeriod,
      areaSqFt: Number(p.areaSqFt ?? p.areaSize ?? 0) || 0,
      city: p.city,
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
      categories={leanCategories}
      initialCategorySlug={category}
      initialPurpose={purpose}
      initialSearch={search}
    />
  );
}
