import type { ReactNode } from "react";
import { ENV } from "@/config/env";
import { buildDirectorySchemas } from "@/lib/seo/structuredData";

export default function PropertiesIndexLayout({
  children,
}: {
  children: ReactNode;
}) {
  const base = ENV.SITE_URL.replace(/\/+$/, "");
  const schemas = buildDirectorySchemas({
    title: `Properties for Sale, Rent & Lease | ${ENV.APP_NAME}`,
    description: `Discover verified residential and commercial properties across India on ${ENV.APP_NAME}.`,
    path: "/properties",
    breadcrumbs: [
      { name: "Home", url: base },
      { name: "Properties", url: `${base}/properties` },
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
