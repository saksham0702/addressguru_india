"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { businessService } from "@/services/business.service";
import { BusinessDetailView } from "./BusinessDetailView";
import type { BusinessListing } from "@/types";

/**
 * Fallback used on `/{slug}?preview=true` (or when an owner/admin's JWT lives
 * only in localStorage and not in SSR cookies).
 */
export function BusinessClientPreview({ slug }: { slug: string }) {
  const [state, setState] = useState<"loading" | "ready" | "not_found">("loading");
  const [listing, setListing] = useState<BusinessListing | null>(null);

  useEffect(() => {
    let active = true;
    businessService
      .getListingBySlug(slug, true)
      .then((res) => {
        if (!active) return;
        if (res) {
          setListing(res);
          setState("ready");
        } else {
          setState("not_found");
        }
      })
      .catch(() => {
        if (active) setState("not_found");
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (state === "loading") {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center text-xs text-slate-400">
        Loading preview for {slug.replace(/-/g, " ")}...
      </div>
    );
  }

  if (state === "ready" && listing) {
    const isUnapproved = listing.status !== "approved";
    return (
      <>
        {isUnapproved && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 text-center text-xs font-semibold text-amber-900">
            Preview Mode — This listing is currently{" "}
            <span className="uppercase">{listing.status}</span> and only visible to you / admins
            until approved.
          </div>
        )}
        <BusinessDetailView listing={listing} />
      </>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-24 text-center space-y-4">
      <h1 className="text-2xl font-black text-slate-900">Listing or Category Not Found</h1>
      <p className="text-sm text-slate-500">
        We couldn&apos;t find a business profile or directory category at{" "}
        <code className="bg-slate-100 px-2 py-0.5 rounded">/{slug}</code>.
      </p>
      <div className="flex justify-center gap-3 pt-2">
        <Link href="/" className="px-5 py-2.5 rounded-xl bg-[#FF6E04] text-white text-xs font-bold">
          Back to Homepage
        </Link>
        <Link
          href={`/search?q=${encodeURIComponent(slug.replace(/-/g, " "))}`}
          className="px-5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold"
        >
          Search &ldquo;{slug.replace(/-/g, " ")}&rdquo;
        </Link>
      </div>
    </div>
  );
}
