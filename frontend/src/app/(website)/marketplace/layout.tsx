import type { ReactNode } from "react";
import { ENV } from "@/config/env";
import { buildDirectorySchemas } from "@/lib/seo/structuredData";

export default function MarketplaceIndexLayout({
  children,
}: {
  children: ReactNode;
}) {
  const base = ENV.SITE_URL.replace(/\/+$/, "");
  const schemas = buildDirectorySchemas({
    title: `Marketplace Listings | ${ENV.APP_NAME}`,
    description: `Browse verified new and used products for sale on ${ENV.APP_NAME}.`,
    path: "/marketplace",
    breadcrumbs: [
      { name: "Home", url: base },
      { name: "Marketplace", url: `${base}/marketplace` },
    ],
  });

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
