import type { ReactNode } from "react";
import type { Metadata } from "next";
import { buildListingMetadata } from "@/lib/seo/listingMetadata";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  return buildListingMetadata("business", slug);
}

export default function BusinessSlugLayout({ children }: { children: ReactNode }) {
  return children;
}
