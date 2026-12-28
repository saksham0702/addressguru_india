import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";
import { AppProviders } from "@/providers/AppProviders";
import { fetchPublicCategoriesSlim, fetchPublicCitiesSlim } from "@/lib/server/publicApi";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800", "900"],
  display: "swap",
  variable: "--font-poppins",
});

export const metadata: Metadata = {
  title: "AddressGuru India - Search Just One Click Away",
  description:
    "India's premier local search engine and verified business directory. Find local services, properties, marketplace products, and jobs across Indian metro cities.",
  icons: {
    icon: "/favicon.ico",
  },
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [rawCities, rawCategories] = await Promise.all([
    fetchPublicCitiesSlim(80).catch(() => []),
    fetchPublicCategoriesSlim().catch(() => []),
  ]);

  // Keep RSC payload tiny (~18 KB instead of 3.4 MB!):
  // Backend already sorts popular cities first, and strips iconSvg/SEO HTML from slim categories.
  const initialCities = rawCities.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    state: c.state || "",
    isPopular: Boolean((c as any).isPopular),
  })) as any;

  const initialCategories = rawCategories.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    type: c.type,
    parentId: (c as any).parentId ?? null,
    isPopular: Boolean((c as any).isPopular),
    sortOrder: (c as any).sortOrder ?? 0,
    subCategories: Array.isArray(c.subCategories)
      ? c.subCategories.map((s: any) => ({
          id: s.id,
          name: s.name,
          slug: s.slug,
          parentId: s.parentId ?? null,
        }))
      : [],
  })) as any;

  return (
    <html lang="en" className={poppins.variable}>
      <body className={`${poppins.className} font-sans antialiased bg-[#F8F7F7] text-gray-900`}>
        <AppProviders initialCities={initialCities} initialCategories={initialCategories}>
          {children}
        </AppProviders>
      </body>
    </html>
  );
}
