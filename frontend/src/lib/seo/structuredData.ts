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

  const faqSchema = buildFaqSchema(
    listing.faqs && listing.faqs.length > 0
      ? listing.faqs
      : generateBusinessFAQs(listing)
  );
  if (faqSchema) schemas.push(faqSchema);

  return schemas;
}

/**
 * Generates up to 11 rich FAQs matching AE's `generateFAQs.js`
 * for both the visible <FAQSection /> and the FAQPage JSON-LD schema.
 */
export function generateBusinessFAQs(listing: BusinessListing): SchemaFaqItem[] {
  const faqs: SchemaFaqItem[] = [];
  const businessName = listing.businessName || "this business";
  const cityName = listing.city || ENV.DEFAULT_CITY || "India";
  const address = listing.businessAddress || "";
  const catName =
    typeof listing.category === "object" && listing.category !== null
      ? (listing.category as { name?: string }).name || ""
      : String(listing.category || "");

  // 1. Business Address FAQ
  if (address) {
    faqs.push({
      question: `Where is ${businessName} located?`,
      answer: `${businessName} is located at ${address}, ${cityName}. You can easily find it at this address or view the location on the map above.`,
    });
  }

  // 2. Working Hours FAQ
  if (listing.workingHours && typeof listing.workingHours === "object") {
    const hasHours = Object.values(listing.workingHours).some((day) => {
      const rawOpen = day?.is_open as unknown;
      return (
        (rawOpen === "1" || rawOpen === 1 || rawOpen === true || rawOpen === "true") &&
        (day?.is24Hours || (day?.open_time && day?.close_time))
      );
    });
    if (hasHours) {
      faqs.push({
        question: `What are the working hours of ${businessName}?`,
        answer: `${businessName} operates during the listed business hours. Please check the 'Quick Information' section for detailed timings for each day of the week.`,
      });
    }
  }

  // 3. Services FAQ
  if (Array.isArray(listing.services) && listing.services.length > 0) {
    const list = listing.services.slice(0, 8).join(", ");
    faqs.push({
      question: `What services does ${businessName} offer?`,
      answer: `${businessName} offers a wide range of services including: ${list}${listing.services.length > 8 ? ", and more" : ""}. For complete details, check the Services section above or contact them directly.`,
    });
  }

  // 4. Facilities FAQ
  if (Array.isArray(listing.facilities) && listing.facilities.length > 0) {
    const list = listing.facilities.slice(0, 8).join(", ");
    faqs.push({
      question: `What facilities are available at ${businessName}?`,
      answer: `${businessName} provides facilities such as: ${list}${listing.facilities.length > 8 ? ", among others" : ""}.`,
    });
  }

  // 5. Payment Methods FAQ
  if (Array.isArray(listing.paymentModes) && listing.paymentModes.length > 0) {
    faqs.push({
      question: `What payment methods does ${businessName} accept?`,
      answer: `${businessName} accepts the following payment methods: ${listing.paymentModes.join(", ")}.`,
    });
  }

  // 6. Courses FAQ
  if (Array.isArray(listing.courses) && listing.courses.length > 0) {
    const list = listing.courses.slice(0, 6).join(", ");
    faqs.push({
      question: `What courses are offered at ${businessName}?`,
      answer: `${businessName} offers courses including: ${list}${listing.courses.length > 6 ? ", and more" : ""}. Contact them for detailed course schedules and enrollment.`,
    });
  }

  // 7. Contact FAQ
  const phoneStr = listing.mobileNumber
    ? `${listing.countryCode || ""}${listing.mobileNumber}`.trim()
    : "";
  if (phoneStr || listing.email) {
    const parts: string[] = [];
    if (phoneStr) parts.push(`phone at ${phoneStr}`);
    if (listing.email) parts.push(`email at ${listing.email}`);
    faqs.push({
      question: `How can I contact ${businessName}?`,
      answer: `You can reach ${businessName} via ${parts.join(" or ")}. Their team will be happy to assist you with any inquiries.`,
    });
  }

  // 8. Category-specific FAQ
  if (catName) {
    faqs.push({
      question: `What type of business is ${businessName}?`,
      answer: `${businessName} is a ${catName} located in ${cityName}, providing quality ${catName.toLowerCase()} services to customers.`,
    });
  }

  // 9. Booking/Enquiry FAQ
  faqs.push({
    question: `How do I book or make an enquiry at ${businessName}?`,
    answer: `You can make an enquiry by clicking the "Get More Info" or "Enquire Now" button on this page. Fill in your details and requirements, and the ${businessName} team will get back to you promptly.`,
  });

  // 10. Ratings FAQ
  const ext = listing as BusinessListing & { reviews?: Array<{ rating?: number }> };
  const reviewCount = Number(listing.reviewCount ?? ext.reviews?.length ?? 0);
  const avgRating = Number(listing.rating ?? 0);
  if (reviewCount > 0 && avgRating > 0) {
    faqs.push({
      question: `What do customers say about ${businessName}?`,
      answer: `${businessName} has received ${reviewCount} customer review${reviewCount > 1 ? "s" : ""} with an average rating of ${avgRating.toFixed(1)} out of 5 stars. Check the Customer Reviews section to read what customers are saying.`,
    });
  }

  // 11. Website FAQ
  if (listing.websiteLink) {
    faqs.push({
      question: `Does ${businessName} have a website?`,
      answer: `Yes, you can visit the official website of ${businessName} using the Website link in the Quick Information section on this page.`,
    });
  }

  return faqs;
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
