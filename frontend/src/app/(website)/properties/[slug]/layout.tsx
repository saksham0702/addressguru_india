import type { ReactNode } from "react";
import type { Metadata } from "next";
import { buildListingMetadata, fetchApprovedListingForSeo } from "@/lib/seo/listingMetadata";
import { buildPropertySchemas } from "@/lib/seo/structuredData";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  return buildListingMetadata("property", slug);
}

export default async function PropertySlugLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const item = await fetchApprovedListingForSeo("property", slug);
  const schemas = item ? buildPropertySchemas(item) : [];

  return (
    <>
      {schemas.map((schema, idx) => (
        <script
          key={idx}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ))}
      {children}
    </>
  );
}
