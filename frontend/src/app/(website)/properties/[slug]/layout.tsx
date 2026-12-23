import type { ReactNode } from "react";
import type { Metadata } from "next";
import { buildListingMetadata } from "@/lib/seo/listingMetadata";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  return buildListingMetadata("property", slug);
}

export default function PropertySlugLayout({ children }: { children: ReactNode }) {
  return children;
}
