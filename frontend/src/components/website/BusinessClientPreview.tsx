"use client";

import React, { useEffect, useState } from "react";
import { businessService } from "@/services/business.service";
import { apiClient } from "@/lib/http/apiClient";
import { useAuth } from "@/providers/AuthProvider";
import { SimpleNotFoundContent } from "@/components/common/SimpleNotFoundContent";
import { BusinessDetailView } from "./BusinessDetailView";
import { LandingPageSkeleton } from "./ListingSkeletons";
import type { BusinessListing } from "@/types";

/**
 * Client-side preview fallback for `/{slug}?preview=true` (or when an owner/admin's
 * JWT lives in localStorage/sessionStorage instead of SSR cookies).
 */
export function BusinessClientPreview({
  slug,
  requireAuthHint = false,
}: {
  slug: string;
  requireAuthHint?: boolean;
}) {
  const { authReady, user } = useAuth();
  const [state, setState] = useState<"loading" | "ready" | "not_found">("loading");
  const [listing, setListing] = useState<BusinessListing | null>(null);

  useEffect(() => {
    if (!authReady) return;
    if (requireAuthHint && !apiClient.hasAuthToken()) {
      setState("not_found");
      return;
    }
    let active = true;
    setState("loading");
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
  }, [slug, authReady, user?.id, requireAuthHint]);

  if (state === "loading") {
    return <LandingPageSkeleton />;
  }

  if (state === "ready" && listing) {
    const isUnapproved =
      listing.status !== "approved" || (listing as any).isPublished === false;
    return (
      <>
        {isUnapproved && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 text-center text-xs font-semibold text-amber-900">
            Preview Mode — This listing is currently{" "}
            <span className="uppercase">{listing.status}</span>
            {(listing as any).isPublished === false ? " (Unpublished)" : ""} and only visible to
            you / admins until approved &amp; published.
          </div>
        )}
        <BusinessDetailView listing={listing} />
      </>
    );
  }

  return (
    <div className="py-16 px-4">
      <SimpleNotFoundContent
        title="Listing Not Found"
        description="This listing does not exist, is awaiting approval, or you do not have permission to preview it."
      />
    </div>
  );
}
