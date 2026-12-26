import { ENV, resolveMediaUrl } from "@/config/env";
import { BusinessListing } from "@/types";

export interface SchemaBreadcrumbItem {
  name: string;
  url: string;
}

export interface SchemaFaqItem {
  question: string;
  answer: string;
}

const EDUCATIONAL_KEYWORDS = [
  "education",
  "institute",
  "academy",
  "school",
  "college",
  "coaching",
  "training",
  "tuition",
  "university",
  "classes",
  "course",
  "learning",
];

function formatTimeHHMM(timeStr?: string): string | undefined {
  if (!timeStr) return undefined;
  const trimmed = String(timeStr).trim();
  const match12 = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (match12) {
    let hr = parseInt(match12[1], 10);
    const min = match12[2];
    const ampm = match12[3].toUpperCase();
    if (ampm === "PM" && hr < 12) hr += 12;
    if (ampm === "AM" && hr === 12) hr = 0;
    return `${String(hr).padStart(2, "0")}:${min}`;
  }
  const match24 = trimmed.match(/^(\d{1,2}):(\d{2})$/);
  if (match24) {
    return `${String(parseInt(match24[1], 10)).padStart(2, "0")}:${match24[2]}`;
  }
  return trimmed;
}

function buildOpeningHoursSpecification(workingHours: BusinessListing["workingHours"]) {
  if (!workingHours || typeof workingHours !== "object") return undefined;
  const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const specs: Array<Record<string, unknown>> = [];

  for (const day of days) {
    const key = Object.keys(workingHours).find((k) => k.toLowerCase() === day.toLowerCase());
    if (!key) continue;
    const entry = workingHours[key];
    if (!entry) continue;
    const rawOpen = entry.is_open as unknown;
    const isOpen = rawOpen === "1" || rawOpen === 1 || rawOpen === true || rawOpen === "true";
    if (!isOpen) continue;
    if (entry.is24Hours) {
      specs.push({
        "@type": "OpeningHoursSpecification",
        dayOfWeek: day,
        opens: "00:00",
        closes: "23:59",
      });
    } else {
      const opens = formatTimeHHMM(entry.open_time);
      const closes = formatTimeHHMM(entry.close_time);
      if (opens && closes) {
        specs.push({
          "@type": "OpeningHoursSpecification",
          dayOfWeek: day,
          opens,
          closes,
        });
      }
    }
  }
  return specs.length > 0 ? specs : undefined;
}

export function buildOrganizationSchema(siteUrl = ENV.SITE_URL) {
  const base = siteUrl.replace(/\/+$/, "");
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${base}/#organization`,
    name: ENV.APP_NAME,
    url: base,
    logo: `${base}/assets/navLogo.png`,
  };
}

export function buildBreadcrumbSchema(items: SchemaBreadcrumbItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function buildFaqSchema(faqs: SchemaFaqItem[]) {
  if (!faqs || faqs.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}

export function buildBusinessSchemas(
  listing: BusinessListing,
  siteUrl = ENV.SITE_URL
): Record<string, unknown>[] {
  const base = siteUrl.replace(/\/+$/, "");
  const pageUrl = `${base}/${listing.slug}`;
  const catName =
    typeof listing.category === "object" && listing.category !== null
      ? (listing.category as { name?: string }).name || "Business"
      : String(listing.category || "Business");
  const catSlug =
    typeof listing.category === "object" && listing.category !== null
      ? (listing.category as { slug?: string }).slug || "business"
      : catName.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const cityName = listing.city || ENV.DEFAULT_CITY;
  const citySlug = cityName.toLowerCase().replace(/[^a-z0-9]+/g, "-");

  const breadcrumbItems: SchemaBreadcrumbItem[] = [
    { name: "Home", url: base },
    { name: cityName, url: `${base}/${citySlug}` },
    { name: catName, url: `${base}/${catSlug}/${citySlug}` },
    { name: listing.businessName, url: pageUrl },
  ];

  const ext = listing as BusinessListing & {
    reviews?: Array<{ rating?: number; authorName?: string; comment?: string }>;
    ratings?: Array<{ rating?: number; name?: string; authorName?: string; comment?: string }>;
  };
  const reviews = Array.isArray(ext.reviews)
    ? ext.reviews
    : Array.isArray(ext.ratings)
      ? ext.ratings
      : [];
  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((acc: number, r) => acc + (Number(r.rating) || 0), 0) / reviews.length).toFixed(1)
      : listing.rating
        ? String(listing.rating)
        : undefined;

  const images = Array.isArray(listing.images)
    ? listing.images.map((img) => resolveMediaUrl(img))
    : [];

  const telephone = listing.mobileNumber
    ? `${listing.countryCode || ""}${listing.mobileNumber}`.trim()
    : undefined;

  const address = {
    "@type": "PostalAddress",
    streetAddress: listing.businessAddress || undefined,
    addressLocality: listing.locality || cityName,
    addressRegion: cityName,
    addressCountry: "IN",
  };

  const openingHoursSpecification = buildOpeningHoursSpecification(listing.workingHours);

  const isEducational =
    (Array.isArray(listing.courses) && listing.courses.length > 0) ||
    EDUCATIONAL_KEYWORDS.some(
      (kw) =>
        catName.toLowerCase().includes(kw) ||
        listing.businessName.toLowerCase().includes(kw)
    );

  const localBusinessSchema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": `${pageUrl}#localbusiness`,
    name: listing.businessName,
    description: listing.description,
    url: pageUrl,
    image: images.length > 0 ? images : undefined,
    logo: listing.logo ? resolveMediaUrl(listing.logo) : undefined,
    telephone,
    email: listing.email || undefined,
    sameAs: listing.websiteLink ? [listing.websiteLink] : undefined,
    address,
    openingHoursSpecification,
    priceRange: "₹₹",
    ...(avgRating
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: avgRating,
            reviewCount: reviews.length || listing.reviewCount || 1,
            bestRating: "5",
            worstRating: "1",
          },
        }
      : {}),
    ...(reviews.length > 0
      ? {
          review: reviews.slice(0, 5).map((r) => ({
            "@type": "Review",
            author: { "@type": "Person", name: r.authorName || "Customer" },
            reviewRating: {
              "@type": "Rating",
              ratingValue: r.rating,
              bestRating: "5",
            },
            reviewBody: r.comment || undefined,
          })),
        }
      : {}),
  };

  const webPageSchema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${pageUrl}#webpage`,
    url: pageUrl,
    name: listing.seo?.title || `${listing.businessName} in ${cityName}`,
    description: listing.seo?.description || (listing.description || "").slice(0, 160),
    isPartOf: { "@id": `${base}/#organization` },
  };

  const schemas: Record<string, unknown>[] = [
    buildOrganizationSchema(base),
    webPageSchema,
    buildBreadcrumbSchema(breadcrumbItems),
    localBusinessSchema,
  ];

  if (isEducational) {
    schemas.push({
      "@context": "https://schema.org",
      "@type": "EducationalOrganization",
      "@id": `${pageUrl}#educationalorganization`,
      name: listing.businessName,
      description: listing.description,
      url: pageUrl,
      address,
      telephone,
      email: listing.email || undefined,
    });
  }

  if (Array.isArray(listing.courses) && listing.courses.length > 0) {
    listing.courses.slice(0, 10).forEach((courseName) => {
      schemas.push({
        "@context": "https://schema.org",
        "@type": "Course",
        name: courseName,
        description: `${courseName} offered by ${listing.businessName} in ${cityName}.`,
        provider: {
          "@type": isEducational ? "EducationalOrganization" : "Organization",
          name: listing.businessName,
          sameAs: pageUrl,
        },
      });
    });
  }

  if (listing.contactPersonName && listing.contactPersonName.trim()) {
    schemas.push({
      "@context": "https://schema.org",
      "@type": "Person",
      name: listing.contactPersonName.trim(),
      worksFor: {
        "@type": isEducational ? "EducationalOrganization" : "LocalBusiness",
        name: listing.businessName,
      },
    });
  }

  const autoFaqs: SchemaFaqItem[] = [
    {
      question: `Where is ${listing.businessName} located?`,
      answer: `${listing.businessName} is located at ${listing.businessAddress || listing.locality || cityName}, ${cityName}.`,
    },
    ...(telephone
      ? [
          {
            question: `How can I contact ${listing.businessName}?`,
            answer: `You can contact ${listing.businessName} by calling ${telephone}${listing.email ? ` or emailing ${listing.email}` : ""}.`,
          },
        ]
      : []),
    ...(Array.isArray(listing.services) && listing.services.length > 0
      ? [
          {
            question: `What services does ${listing.businessName} offer?`,
            answer: `${listing.businessName} offers ${listing.services.join(", ")}.`,
          },
        ]
      : []),
  ];

  const faqSchema = buildFaqSchema(autoFaqs);
  if (faqSchema) schemas.push(faqSchema);

  return schemas;
}

export function buildDirectorySchemas({
  title,
  description,
  path,
  breadcrumbs,
  faqs = [],
  siteUrl = ENV.SITE_URL,
}: {
  title: string;
  description: string;
  path: string;
  breadcrumbs: SchemaBreadcrumbItem[];
  faqs?: SchemaFaqItem[];
  siteUrl?: string;
}): Record<string, unknown>[] {
  const base = siteUrl.replace(/\/+$/, "");
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const pageUrl = `${base}${cleanPath}`;

  const schemas: Record<string, unknown>[] = [
    buildOrganizationSchema(base),
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "@id": `${pageUrl}#webpage`,
      url: pageUrl,
      name: title,
      description,
      isPartOf: { "@id": `${base}/#organization` },
    },
    buildBreadcrumbSchema(breadcrumbs),
  ];

  const faqSchema = buildFaqSchema(faqs);
  if (faqSchema) schemas.push(faqSchema);

  return schemas;
}
