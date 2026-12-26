import type { ReactNode } from "react";
import { ENV } from "@/config/env";
import { buildDirectorySchemas } from "@/lib/seo/structuredData";

export default function JobsIndexLayout({
  children,
}: {
  children: ReactNode;
}) {
  const base = ENV.SITE_URL.replace(/\/+$/, "");
  const schemas = buildDirectorySchemas({
    title: `Jobs & Vacancies | ${ENV.APP_NAME}`,
    description: `Explore verified job openings and vacancies across India on ${ENV.APP_NAME}.`,
    path: "/jobs",
    breadcrumbs: [
      { name: "Home", url: base },
      { name: "Jobs", url: `${base}/jobs` },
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
