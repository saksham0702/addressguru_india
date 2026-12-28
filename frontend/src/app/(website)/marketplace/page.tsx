import React from "react";
import { fetchMarketplaceList, fetchMarketplaceMeta } from "@/lib/server/publicApi";
import { MarketplaceDirectoryClient } from "@/components/website/MarketplaceDirectoryClient";

export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const read = (sp: SP, key: string) => {
  const v = sp[key];
  return Array.isArray(v) ? v[0] || "" : v || "";
};

export default async function MarketplacePage({
  searchParams,
}: {
  searchParams: Promise<SP>;
}) {
  const sp = await searchParams;
  const page = Math.max(1, Number(read(sp, "page")) || 1);
  const category = read(sp, "category");
  const condition = read(sp, "condition");
  const search = read(sp, "search");

  const [{ items, pagination }, meta] = await Promise.all([
    fetchMarketplaceList({
      category: category || undefined,
      condition: condition || undefined,
      search: search || undefined,
      page,
      limit: 12,
    }),
    fetchMarketplaceMeta(),
  ]);

  return (
    <MarketplaceDirectoryClient
      initialItems={items}
      initialPagination={pagination}
      categories={meta.categories}
      conditions={meta.dropdowns?.CONDITION || ["New", "Used"]}
      initialCategorySlug={category}
      initialCondition={condition}
      initialSearch={search}
    />
  );
}
