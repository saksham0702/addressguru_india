import React from "react";
import Link from "next/link";
import { Building2, ShoppingBag, Briefcase, ChevronLeft, ChevronRight } from "lucide-react";
import type { JobListing, MarketplaceListing, PropertyListing } from "@/types";
import type { PaginationMeta } from "@/lib/server/publicApi";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";
import { PropertyCardDesktop } from "@/components/website/PropertyCardDesktop";
import { RecentListingCard } from "@/components/website/RecentListingCard";
import { AEJobCard } from "@/components/website/JobsPortalComponents";

interface SeoModuleDirectoryViewProps {
  moduleKey: "property" | "marketplace" | "job";
  title: string;
  description: string;
  canonicalPath: string;
  categoryName: string;
  cityName?: string;
  properties?: PropertyListing[];
  marketplaceItems?: MarketplaceListing[];
  jobs?: JobListing[];
  pagination: PaginationMeta;
}

export function SeoModuleDirectoryView({
  moduleKey,
  title,
  description,
  canonicalPath,
  categoryName,
  cityName,
  properties = [],
  marketplaceItems = [],
  jobs = [],
  pagination,
}: SeoModuleDirectoryViewProps) {
  const Icon =
    moduleKey === "property" ? Building2 : moduleKey === "marketplace" ? ShoppingBag : Briefcase;
  const moduleHref =
    moduleKey === "property" ? "/properties" : moduleKey === "marketplace" ? "/marketplace" : "/jobs";
  const moduleLabel =
    moduleKey === "property" ? "Properties" : moduleKey === "marketplace" ? "Marketplace" : "Jobs";
  const postHref =
    moduleKey === "property"
      ? "/dashboard/properties-listing"
      : moduleKey === "marketplace"
        ? "/dashboard/marketplace-listing"
        : "/dashboard/jobs-listing";
  const postLabel =
    moduleKey === "property"
      ? "Post Property Free"
      : moduleKey === "marketplace"
        ? "Post Item Free"
        : "Post Job Free";

  const count =
    moduleKey === "property"
      ? properties.length
      : moduleKey === "marketplace"
        ? marketplaceItems.length
        : jobs.length;

  const pageHref = (p: number) => (p <= 1 ? canonicalPath : `${canonicalPath}?page=${p}`);

  return (
    <div className="bg-white min-h-screen pb-14">
      <div className="w-full max-w-[1440px] mx-auto px-4 md:px-6 pt-4 space-y-5">
        <Breadcrumbs
          items={[
            { label: moduleLabel, href: moduleHref },
            ...(cityName
              ? [{ label: categoryName, href: `${moduleHref}?search=${encodeURIComponent(categoryName)}` }, { label: cityName }]
              : [{ label: categoryName }]),
          ]}
        />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-4">
          <div>
            <h1 className="text-xl md:text-2xl font-bold text-[#1A1A1A] flex items-center gap-2">
              <Icon className="w-5 h-5 text-[#FF6E04] shrink-0" />
              <span>{title}</span>
              <span className="text-xs md:text-sm font-medium text-gray-500">
                ({pagination.total.toLocaleString("en-IN")} {pagination.total === 1 ? "listing" : "listings"})
              </span>
            </h1>
            <p className="text-xs md:text-sm text-gray-500 mt-1 max-w-3xl">{description}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href={moduleHref}
              className="px-3.5 py-2 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50"
            >
              Browse All {moduleLabel}
            </Link>
            <Link
              href={postHref}
              className="px-4 py-2 rounded-lg bg-[#FF6E04] hover:bg-orange-600 text-white text-xs font-bold shadow-xs"
            >
              + {postLabel}
            </Link>
          </div>
        </div>

        {count === 0 ? (
          <div className="border border-dashed border-orange-200 bg-orange-50/30 rounded-2xl p-12 text-center space-y-3">
            <h2 className="text-lg font-bold text-gray-800">
              Be the first to list here!
            </h2>
            <p className="text-xs md:text-sm text-gray-500 max-w-md mx-auto">
              No {moduleLabel.toLowerCase()} listings found yet
              {cityName ? <> in <span className="font-semibold text-gray-700">{cityName}</span></> : null}{" "}
              under <span className="font-semibold text-gray-700">{categoryName}</span>.
            </p>
            <div className="flex justify-center gap-2 pt-2">
              <Link
                href={postHref}
                className="px-5 py-2.5 rounded-lg bg-[#FF6E04] hover:bg-orange-600 text-white text-xs font-bold shadow-xs"
              >
                + {postLabel}
              </Link>
              <Link
                href={moduleHref}
                className="px-4 py-2.5 rounded-lg border border-gray-300 bg-white text-xs font-semibold text-gray-700 hover:bg-gray-50"
              >
                Explore All {moduleLabel}
              </Link>
            </div>
          </div>
        ) : moduleKey === "property" ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {properties.map((p) => (
              <PropertyCardDesktop key={p.id} data={p} />
            ))}
          </div>
        ) : moduleKey === "marketplace" ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {marketplaceItems.map((m) => (
              <RecentListingCard key={m.id} data={m} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-3 max-w-5xl">
            {jobs.map((j) => (
              <AEJobCard key={j.id} data={j} />
            ))}
          </div>
        )}

        {pagination.totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-center gap-2 pt-4 border-t border-gray-100">
            {pagination.page > 1 && (
              <Link
                href={pageHref(pagination.page - 1)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-semibold text-gray-700 hover:bg-gray-50"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Previous
              </Link>
            )}
            <span className="text-xs font-semibold text-gray-600 px-2">
              Page {pagination.page} of {pagination.totalPages}
            </span>
            {pagination.page < pagination.totalPages && (
              <Link
                href={pageHref(pagination.page + 1)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-semibold text-gray-700 hover:bg-gray-50"
              >
                Next <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
