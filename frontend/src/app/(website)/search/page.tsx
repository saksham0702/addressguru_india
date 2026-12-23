"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { searchController, SearchResolutionResult } from "@/controllers/search.controller";
import { BusinessListingCard } from "@/components/website/BusinessListingCard";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";
import { useAuth } from "@/providers/AuthProvider";

function SearchContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { city } = useAuth();
  const q = searchParams.get("q") || "";

  const [result, setResult] = useState<SearchResolutionResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function run() {
      setLoading(true);
      const res = await searchController.resolveQuery(q, city);
      if (res.redirectUrl && (res.intent === "category_city" || res.intent === "exact_business")) {
        router.replace(res.redirectUrl);
        return;
      }
      if (active) {
        setResult(res);
        setLoading(false);
      }
    }
    run();
    return () => {
      active = false;
    };
  }, [q, city, router]);

  return (
    <div className="bg-[#F8F7F7] min-h-screen pb-14">
      <div className="w-full xl:w-[80%] mx-auto bg-white px-4 md:px-6 pt-5 pb-10 space-y-5 shadow-2xs">
        <Breadcrumbs items={[{ label: `Search: ${q || "All"}` }]} />

        <div className="bg-white p-5 rounded-xl border border-gray-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="p-2.5 rounded-xl bg-orange-50 text-[#FF6E04]">
              <Search size={18} />
            </span>
            <div>
              <h1 className="text-lg font-bold text-gray-900">
                Search Results for &ldquo;{q || "Directory"}&rdquo;
              </h1>
              <p className="text-xs text-gray-500">
                {result ? `${result.total} verified Indian businesses found` : "Searching..."}
              </p>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center text-xs text-gray-400 bg-white rounded-xl">Searching directory...</div>
        ) : !result || result.listings.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-xl border border-gray-200 space-y-3">
            <p className="text-sm font-semibold text-gray-700">No businesses matched &ldquo;{q}&rdquo;.</p>
            <Link href="/" className="inline-block px-5 py-2 rounded-lg bg-[#FF6E04] text-white text-xs font-bold">
              Explore All Categories
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {result.listings.map((item) => (
              <BusinessListingCard key={item.id} listing={item} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="p-20 text-center text-xs text-gray-400">Loading search...</div>}>
      <SearchContent />
    </Suspense>
  );
}
