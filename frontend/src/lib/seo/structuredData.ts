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

function getFieldStr(val: unknown): string {
  if (!val) return "";
  if (typeof val === "string") return val.trim();
  if (typeof val === "object" && val !== null && "name" in val) {
    return String((val as { name?: unknown }).name || "").trim();
  }
  return String(val).trim();
}

export function buildMarketplaceSchemas(
  item: Record<string, unknown>,
  siteUrl = ENV.SITE_URL
): Record<string, unknown>[] {
  const base = siteUrl.replace(/\/+$/, "");
  const slug = String(item.slug || "");
  const pageUrl = `${base}/marketplace/${slug}`;
  const title = String(item.title || "Marketplace Product");
  const catName = getFieldStr(item.category);
  const cityName = getFieldStr(item.city) || ENV.DEFAULT_CITY;
  const description = String(
    (item.seo as { description?: string } | undefined)?.description ||
      item.description ||
      `${title} available in ${cityName} on ${ENV.APP_NAME}.`
  ).slice(0, 160);

  const rawImages = Array.isArray(item.images) ? item.images : [];
  const images = rawImages
    .filter((img): img is string => typeof img === "string" && Boolean(img))
    .map((img) => resolveMediaUrl(img));

  const priceObj =
    typeof item.price === "object" && item.price !== null
      ? (item.price as { amount?: number; currency?: string; isNegotiable?: boolean; isFixed?: boolean })
      : null;
  const priceAmount =
    priceObj?.amount ?? (typeof item.price === "number" || typeof item.price === "string" ? item.price : item.amount);
  const priceCurrency = priceObj?.currency || String(item.currency || "INR");
  const condition = String(item.condition || "used").toLowerCase();
  const sellerName = String(item.contactPersonName || item.sellerName || "").trim();

  const breadcrumbs: SchemaBreadcrumbItem[] = [
    { name: "Home", url: base },
    { name: "Marketplace", url: `${base}/marketplace` },
    ...(catName
      ? [
          {
            name: catName,
            url: `${base}/marketplace?category=${encodeURIComponent(catName)}`,
          },
        ]
      : []),
    { name: title, url: pageUrl },
  ];

  const productSchema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${pageUrl}#product`,
    name: title,
    description,
    url: pageUrl,
    ...(images.length > 0 ? { image: images } : {}),
    ...(catName ? { category: catName } : {}),
    offers: {
      "@type": "Offer",
      price: priceAmount ?? "0",
      priceCurrency,
      availability: item.isSold
        ? "https://schema.org/OutOfStock"
        : "https://schema.org/InStock",
      itemCondition:
        condition === "new"
          ? "https://schema.org/NewCondition"
          : "https://schema.org/UsedCondition",
      ...(sellerName
        ? { seller: { "@type": "Person", name: sellerName } }
        : {}),
    },
  };

  const faqs: SchemaFaqItem[] = [
    {
      question: `What is the price of ${title}?`,
      answer: priceAmount
        ? `${title} is listed for ${priceCurrency} ${Number(priceAmount).toLocaleString("en-IN")}${priceObj?.isNegotiable ? " (negotiable)" : priceObj?.isFixed ? " (fixed price)" : ""}.`
        : `Contact the seller directly on ${ENV.APP_NAME} for the latest price of ${title}.`,
    },
    {
      question: `What is the condition of ${title}?`,
      answer: `This item is listed in ${condition === "new" ? "new" : "used"} condition in ${cityName}.`,
    },
    {
      question: `How can I contact the seller for ${title}?`,
      answer: `You can call, message on WhatsApp, or submit an enquiry directly on this ${ENV.APP_NAME} listing page.`,
    },
  ];

  const schemas: Record<string, unknown>[] = [
    buildOrganizationSchema(base),
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "@id": `${pageUrl}#webpage`,
      url: pageUrl,
      name: `${title} - ${cityName}`,
      description,
      isPartOf: { "@id": `${base}/#organization` },
    },
    buildBreadcrumbSchema(breadcrumbs),
    productSchema,
  ];
  const faqSchema = buildFaqSchema(faqs);
  if (faqSchema) schemas.push(faqSchema);
  return schemas;
}

function mapIndiaEmploymentType(type?: string): string {
  const normalized = String(type || "").toLowerCase();
  if (normalized.includes("part")) return "PART_TIME";
  if (normalized.includes("contract")) return "CONTRACTOR";
  if (normalized.includes("temp")) return "TEMPORARY";
  if (normalized.includes("intern")) return "INTERN";
  if (normalized.includes("volunteer")) return "VOLUNTEER";
  if (normalized.includes("freelance")) return "OTHER";
  return "FULL_TIME";
}

export function buildJobSchemas(
  job: Record<string, unknown>,
  siteUrl = ENV.SITE_URL
): Record<string, unknown>[] {
  const base = siteUrl.replace(/\/+$/, "");
  const slug = String(job.slug || "");
  const pageUrl = `${base}/jobs/${slug}`;
  const title = String(job.title || "Job Vacancy");
  const companyObj =
    typeof job.company === "object" && job.company !== null
      ? (job.company as { name?: string; address?: string; logo?: string })
      : null;
  const companyName = String(companyObj?.name || job.companyName || ENV.APP_NAME);
  const cityName = getFieldStr(job.city) || ENV.DEFAULT_CITY;
  const workMode = String(job.workMode || "").toLowerCase();
  const jobType = String(job.jobType || "Full Time");
  const description = String(
    job.description || `${title} opening at ${companyName} in ${cityName}.`
  ).slice(0, 500);

  const salaryObj =
    typeof job.salary === "object" && job.salary !== null
      ? (job.salary as { from?: number; to?: number })
      : null;
  const minSalary = Number(job.salaryMin ?? salaryObj?.from ?? 0);
  const maxSalary = Number(job.salaryMax ?? salaryObj?.to ?? 0);

  const createdRaw = String(job.createdAt || "");
  const datePosted = createdRaw ? createdRaw.split("T")[0] : undefined;
  const validThrough =
    createdRaw && !Number.isNaN(new Date(createdRaw).getTime())
      ? new Date(new Date(createdRaw).getTime() + 90 * 24 * 60 * 60 * 1000)
          .toISOString()
          .split("T")[0]
      : undefined;

  const breadcrumbs: SchemaBreadcrumbItem[] = [
    { name: "Home", url: base },
    { name: "Jobs", url: `${base}/jobs` },
    { name: title, url: pageUrl },
  ];

  const jobPostingSchema: Record<string, unknown> = {
    "@context": "https://schema.org/",
    "@type": "JobPosting",
    "@id": `${pageUrl}#jobposting`,
    title,
    description,
    identifier: {
      "@type": "PropertyValue",
      name: companyName,
      value: String(job.id || slug),
    },
    ...(datePosted ? { datePosted } : {}),
    ...(validThrough ? { validThrough } : {}),
    employmentType: mapIndiaEmploymentType(jobType),
    hiringOrganization: {
      "@type": "Organization",
      name: companyName,
      sameAs: base,
      ...(companyObj?.logo || job.companyLogo
        ? { logo: resolveMediaUrl(String(companyObj?.logo || job.companyLogo)) }
        : {}),
    },
    ...(workMode === "remote"
      ? {
          jobLocationType: "TELECOMMUTE",
          applicantLocationRequirements: { "@type": "Country", name: "IN" },
        }
      : {
          jobLocation: {
            "@type": "Place",
            address: {
              "@type": "PostalAddress",
              streetAddress: String(companyObj?.address || job.address || cityName),
              addressLocality: cityName,
              addressRegion: cityName,
              addressCountry: "IN",
            },
          },
        }),
    ...(minSalary > 0 && maxSalary > 0
      ? {
          baseSalary: {
            "@type": "MonetaryAmount",
            currency: "INR",
            value: {
              "@type": "QuantitativeValue",
              minValue: minSalary,
              maxValue: maxSalary,
              unitText: "MONTH",
            },
          },
        }
      : {}),
    directApply: true,
  };

  const faqs: SchemaFaqItem[] = [
    {
      question: `How can I apply for the ${title} role at ${companyName}?`,
      answer: `Click the "Apply Now" button on this ${ENV.APP_NAME} job page and submit your details and CV directly to ${companyName}.`,
    },
    ...(minSalary > 0 && maxSalary > 0
      ? [
          {
            question: `What is the salary for ${title} at ${companyName}?`,
            answer: `The offered salary range is INR ${minSalary.toLocaleString("en-IN")} to INR ${maxSalary.toLocaleString("en-IN")} per month.`,
          },
        ]
      : []),
    {
      question: `Where is this ${title} job located?`,
      answer:
        workMode === "remote"
          ? `This is a remote position open to candidates in India.`
          : `This role is located in ${cityName}, India (${jobType}).`,
    },
  ];

  const schemas: Record<string, unknown>[] = [
    buildOrganizationSchema(base),
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "@id": `${pageUrl}#webpage`,
      url: pageUrl,
      name: `${title} | ${companyName}`,
      description: description.slice(0, 160),
      isPartOf: { "@id": `${base}/#organization` },
    },
    buildBreadcrumbSchema(breadcrumbs),
    jobPostingSchema,
  ];
  const faqSchema = buildFaqSchema(faqs);
  if (faqSchema) schemas.push(faqSchema);
  return schemas;
}

export function buildPropertySchemas(
  property: Record<string, unknown>,
  siteUrl = ENV.SITE_URL
): Record<string, unknown>[] {
  const base = siteUrl.replace(/\/+$/, "");
  const slug = String(property.slug || "");
  const pageUrl = `${base}/properties/${slug}`;
  const title = String(property.title || "Property Listing");
  const catName = getFieldStr(property.category);
  const cityName = getFieldStr(property.city) || ENV.DEFAULT_CITY;
  const locality = String(property.locality || cityName);
  const purpose = String(property.purpose || "sale").toLowerCase();
  const description = String(
    (property.seo as { description?: string } | undefined)?.description ||
      property.description ||
      `${title} for ${purpose} in ${locality}, ${cityName}.`
  ).slice(0, 160);

  const rawImages = Array.isArray(property.images) ? property.images : [];
  const images = rawImages
    .filter((img): img is string => typeof img === "string" && Boolean(img))
    .map((img) => resolveMediaUrl(img));

  const priceAmount = Number(property.amount ?? property.price ?? property.rentAmount ?? 0);

  const breadcrumbs: SchemaBreadcrumbItem[] = [
    { name: "Home", url: base },
    { name: "Properties", url: `${base}/properties` },
    ...(catName
      ? [
          {
            name: catName,
            url: `${base}/properties?category=${encodeURIComponent(catName)}`,
          },
        ]
      : []),
    { name: title, url: pageUrl },
  ];

  const realEstateSchema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    "@id": `${pageUrl}#realestatelisting`,
    name: title,
    description,
    url: pageUrl,
    ...(images.length > 0 ? { image: images } : {}),
    ...(property.createdAt ? { datePosted: String(property.createdAt) } : {}),
    ...(priceAmount > 0
      ? {
          offers: {
            "@type": "Offer",
            price: priceAmount,
            priceCurrency: "INR",
            availability: property.isSold
              ? "https://schema.org/OutOfStock"
              : "https://schema.org/InStock",
            businessFunction:
              purpose === "rent"
                ? "http://purl.org/goodrelations/v1#LeaseOut"
                : "http://purl.org/goodrelations/v1#Sell",
          },
        }
      : {}),
    address: {
      "@type": "PostalAddress",
      streetAddress: String(property.address || ""),
      addressLocality: locality,
      addressRegion: cityName,
      addressCountry: "IN",
    },
  };

  const propertyTypeSchema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type":
      catName.toLowerCase().includes("office") ||
      catName.toLowerCase().includes("commercial")
        ? "CommercialBuilding"
        : "SingleFamilyResidence",
    name: title,
    description,
    url: pageUrl,
    ...(property.bedrooms ? { numberOfBedrooms: Number(property.bedrooms) } : {}),
    ...(property.bathrooms ? { numberOfBathroomsTotal: Number(property.bathrooms) } : {}),
    address: {
      "@type": "PostalAddress",
      streetAddress: String(property.address || ""),
      addressLocality: locality,
      addressRegion: cityName,
      addressCountry: "IN",
    },
  };

  const faqs: SchemaFaqItem[] = [
    {
      question: `Is ${title} available for sale or rent?`,
      answer: `${title} is listed for ${purpose} in ${locality}, ${cityName}.`,
    },
    ...(priceAmount > 0
      ? [
          {
            question: `What is the listed price for ${title}?`,
            answer: `The listed price is INR ${priceAmount.toLocaleString("en-IN")}.`,
          },
        ]
      : []),
    {
      question: `How can I schedule a viewing for ${title}?`,
      answer: `Submit an enquiry or contact the owner/agent directly using the contact options on this ${ENV.APP_NAME} property page.`,
    },
  ];

  const schemas: Record<string, unknown>[] = [
    buildOrganizationSchema(base),
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "@id": `${pageUrl}#webpage`,
      url: pageUrl,
      name: `${title} - ${cityName}`,
      description,
      isPartOf: { "@id": `${base}/#organization` },
    },
    buildBreadcrumbSchema(breadcrumbs),
    realEstateSchema,
    propertyTypeSchema,
  ];
  const faqSchema = buildFaqSchema(faqs);
  if (faqSchema) schemas.push(faqSchema);
  return schemas;
}
