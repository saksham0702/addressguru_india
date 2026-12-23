import type { BusinessListing } from "@/types";

type ListingWithPlanMeta = BusinessListing & {
  paid?: boolean;
  planStatus?: string;
};

export function isTrustedListing(listing?: ListingWithPlanMeta | null): boolean {
  if (!listing) return false;
  if (listing.planStatus?.toLowerCase() === "expired") return false;

  return Boolean(
    listing.isTrusted ||
      listing.paid ||
      listing.planStatus?.toLowerCase() === "active" ||
      Number(listing.plan?.price) > 0 ||
      listing.plan?.theme === "gold" ||
      listing.plan?.theme === "platinum" ||
      listing.plan?.slug === "featured" ||
      listing.plan?.slug === "premium-plan",
  );
}
