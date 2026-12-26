import type { ReactNode } from "react";
import type { Metadata } from "next";
import { buildListingMetadata, fetchApprovedListingForSeo } from "@/lib/seo/listingMetadata";
import { buildJobSchemas } from "@/lib/seo/structuredData";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  return buildListingMetadata("job", slug);
}

export default async function JobSlugLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const item = await fetchApprovedListingForSeo("job", slug);
  const schemas = item ? buildJobSchemas(item) : [];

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
