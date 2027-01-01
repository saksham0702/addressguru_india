"use client";

import React, { useState, useMemo, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { User, ChevronDown } from "lucide-react";
import { BusinessListing, Category, LocationCity } from "@/types";
import { BusinessListingCard } from "./BusinessListingCard";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { useToast } from "@/providers/ToastProvider";
import { useAuth } from "@/providers/AuthProvider";
import CountryCodePhoneInput from "@/components/common/CountryCodePhoneInput";
import { DEFAULT_COUNTRY_CODE, validatePhoneDigits } from "@/utils/phone";
import { apiClient } from "@/lib/http/apiClient";
import { useCanonicalCategoryMap } from "@/hooks/useCanonicalCategoryMap";
import { ENV } from "@/config/env";

/* ─── Inline Lead Card matching AE InlineLeadCard.js 1:1 ─── */
function InlineLeadCard({
  categoryName,
  cityName,
}: {
  categoryName: string;
  cityName: string;
}) {
  const { showToast } = useToast();
  const [name, setName] = useState("");
  const [countryCode, setCountryCode] = useState(DEFAULT_COUNTRY_CODE);
  const [mobile, setMobile] = useState("");
  const [consent, setConsent] = useState(true);
  const [status, setStatus] = useState<"idle" | "sent">("idle");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const phoneErr = validatePhoneDigits(mobile, countryCode, "Mobile number");
    if (!name.trim() || !consent) {
      showToast("Please enter your name and accept terms.", "error");
      return;
    }
    if (phoneErr) {
      showToast(phoneErr, "error");
      return;
    }
    setStatus("sent");
    showToast(`Top ${categoryName} list in ${cityName} sent to ${countryCode} ${mobile}!`);
  };

  return (
    <div className="w-full bg-orange-50 border border-orange-50 rounded-xl p-4 md:p-5 flex flex-col md:flex-row items-center justify-between gap-4">
      <div className="flex-1 flex items-start gap-3">
        <div>
          <h3 className="text-lg md:text-xl font-semibold text-gray-800">
            Get the List of Top 10{" "}
            <span className="text-[#FF6E04] capitalize">{categoryName}</span>
          </h3>
          <p className="text-sm text-gray-600 mt-1">
            We&apos;ll send you contact details instantly, 100% free
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border-gray-50 border rounded-lg p-3 md:p-4 flex flex-col gap-2 w-full md:w-auto min-h-[110px]"
      >
        <div className="flex flex-col md:flex-row gap-2 items-start">
          <div className="relative w-full md:w-[160px]">
            <User className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="border border-gray-300 pl-8 pr-3 py-2 rounded-md text-sm w-full outline-none focus:border-[#FF6E04]"
            />
          </div>

          <div className="w-full md:w-[210px]">
            <CountryCodePhoneInput
              rounded="rounded-md"
              countryCode={countryCode}
              setCountryCode={setCountryCode}
              value={mobile}
              onValueChange={setMobile}
              placeholder="Mobile Number"
            />
          </div>

          <button
            type="submit"
            disabled={status === "sent"}
            className={`px-4 py-2 text-white rounded-md text-sm font-semibold transition cursor-pointer whitespace-nowrap ${
              status === "sent" ? "bg-green-500 cursor-default" : "bg-[#FF6E04] hover:bg-orange-600"
            }`}
          >
            {status === "sent" ? "Sent!" : "Get Best Deal"}
          </button>
        </div>

        <label className="flex items-center gap-2 mt-1 text-xs text-gray-500 cursor-pointer">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="accent-[#FF6E04]"
          />
          <span>
            I agree to{" "}
            <Link href="/privacy-policy" className="text-[#FF6E04] hover:underline">
              T&amp;Cs &amp; Privacy Policy
            </Link>
          </span>
        </label>
      </form>
    </div>
  );
}

/* ─── Right Sidebar Card matching AE RightBusinessCard.js 1:1 ─── */
function RightBusinessCard({
  categoryName,
  cityName,
}: {
  categoryName: string;
  cityName: string;
}) {
  const { showToast } = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [countryCode, setCountryCode] = useState(DEFAULT_COUNTRY_CODE);
  const [phone, setPhone] = useState("");
  const [status, setStatus] = useState<"idle" | "sent">("idle");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || (!email.trim() && !phone.trim())) {
      showToast("Please enter your name and email or phone number.", "error");
      return;
    }
    if (phone.trim()) {
      const phoneErr = validatePhoneDigits(phone, countryCode, "Mobile number");
      if (phoneErr) {
        showToast(phoneErr, "error");
        return;
      }
    }
    setStatus("sent");
    showToast("We have sent the top verified listings to your inbox!");
  };

  return (
    <div className="w-80 2xl:w-96 bg-blue-50 border border-gray-100 px-5 py-6 rounded-md">
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-gray-900 leading-snug">
          Get List of
          <span className="text-[#FF6E04] capitalize"> Top {categoryName} </span>
          in {cityName}
        </h3>
        <p className="text-sm text-gray-600 mt-1">
          Receive the most relevant listings directly in your inbox
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="mb-3 space-y-1.5">
          <div className="flex items-center border border-gray-300 rounded-lg bg-white">
            <div className="border-r border-gray-300 p-2">
              <User size={16} className="text-gray-400" />
            </div>
            <input
              type="text"
              placeholder="Enter your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full outline-none text-sm px-3 py-2 font-medium bg-transparent"
            />
          </div>

          <div className="flex items-center border border-gray-300 rounded-lg bg-white">
            <div className="border-r border-gray-300 p-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-gray-400">
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
              </svg>
            </div>
            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full outline-none text-sm px-3 py-2 font-medium bg-transparent"
            />
          </div>

          <CountryCodePhoneInput
            countryCode={countryCode}
            setCountryCode={setCountryCode}
            value={phone}
            onValueChange={setPhone}
            placeholder="Enter your phone"
          />
        </div>

        <div className="bg-white mt-4 rounded-xs p-3 mb-4">
          <ul className="text-xs text-gray-700 space-y-1.5">
            <li>✔ Verified &amp; trusted businesses</li>
            <li>✔ Best pricing &amp; offers available</li>
            <li>✔ Quick comparison of top options</li>
          </ul>
        </div>

        <button
          type="submit"
          disabled={status === "sent"}
          className={`w-full text-sm text-white font-semibold py-2.5 rounded-lg transition cursor-pointer ${
            status === "sent"
              ? "bg-green-500 cursor-default"
              : "bg-[#FF6E04] hover:bg-orange-600"
          }`}
        >
          {status === "sent" ? "Check your email ✓" : "Get Top Listings"}
        </button>

        <div className="flex items-start gap-2 mt-3">
          <input type="checkbox" checked readOnly className="mt-0.5 h-3.5 w-3.5 accent-[#FF6E04]" />
          <p className="text-[11px] text-gray-500 leading-tight">
            I agree to the{" "}
            <Link href="/privacy-policy" className="text-[#FF6E04] hover:underline">
              Privacy Policy
            </Link>
          </p>
        </div>

        <p className="text-xs text-gray-500 text-center mt-3">No spam. Only relevant listings.</p>
      </form>
    </div>
  );
}

/* ─── Bottom SEO Content Block matching AE SeoContent.js ─── */
function SeoContentBlock({
  categoryName,
  categorySlug,
  cityName,
  citySlug,
  description,
  listingsCount,
}: {
  categoryName: string;
  categorySlug?: string;
  cityName: string;
  citySlug?: string;
  description?: string;
  listingsCount: number;
}) {
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [customSeo, setCustomSeo] = useState<{
    heading?: string;
    contentHtml?: string;
    faqs?: Array<{ question: string; answer: string }>;
  } | null>(null);

  useEffect(() => {
    if (ENV.USE_MOCK_DATA || !categorySlug || !citySlug) {
      setCustomSeo(null);
      return;
    }
    let active = true;
    apiClient
      .get<any>("/seo-content/lookup", { categorySlug, citySlug })
      .then((res) => {
        if (active && res) setCustomSeo(res);
      })
      .catch(() => {
        if (active) setCustomSeo(null);
      });
    return () => {
      active = false;
    };
  }, [categorySlug, citySlug]);

  const fallbackFaqs = [
    {
      question: `How do I find the best ${categoryName} in ${cityName}?`,
      answer: `Use the AG Verified and By Ratings filters above to compare ${listingsCount} verified ${categoryName.toLowerCase()} listings in ${cityName}, inspect customer reviews, and contact businesses directly.`,
    },
    {
      question: `Are businesses listed under ${categoryName} verified?`,
      answer: `Listings carrying the AG Verified or Gold Trusted badge undergo business verification including contact and address checks across India.`,
    },
    {
      question: `Can I add my business to ${categoryName} in ${cityName}?`,
      answer: `Yes! Click "post free ads +" in the top navigation bar to publish your business listing on AddressGuru India.`,
    },
  ];

  const faqs =
    Array.isArray(customSeo?.faqs) && customSeo.faqs.length > 0
      ? customSeo.faqs
      : fallbackFaqs;

  const heading = customSeo?.heading?.trim() || `Best ${categoryName} in ${cityName}`;

  return (
    <section className="w-full bg-white rounded-lg p-4 md:p-6 space-y-6">
      {faqs.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: faqs.map((f) => ({
                "@type": "Question",
                name: f.question,
                acceptedAnswer: {
                  "@type": "Answer",
                  text: f.answer,
                },
              })),
            }),
          }}
        />
      )}

      <div className="space-y-2">
        <h2 className="text-lg font-semibold text-gray-900">{heading}</h2>
        {customSeo?.contentHtml ? (
          <div
            className="text-sm text-gray-600 leading-relaxed prose prose-sm max-w-none"
            dangerouslySetInnerHTML={{ __html: customSeo.contentHtml }}
          />
        ) : (
          <p className="text-sm text-gray-600 leading-relaxed">
            {description ||
              `Find top rated and verified ${categoryName} providers in ${cityName}. Compare ratings, explore offered facilities, and connect with businesses directly on AddressGuru India.`}
          </p>
        )}
      </div>

      <div className="max-w-4xl">
        <h2 className="text-lg font-semibold mb-4 text-black">FAQs</h2>
        <div>
          {faqs.map((faq, i) => {
            const isOpen = openFaq === i;
            return (
              <div key={i} className="border-b border-gray-200 py-3">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : i)}
                  className="w-full flex items-center justify-between text-left cursor-pointer"
                >
                  <span className="text-sm font-medium text-black">{faq.question}</span>
                  <span className="text-lg text-black">{isOpen ? "−" : "+"}</span>
                </button>
                <div
                  className={`grid transition-all duration-300 ease-in-out ${
                    isOpen ? "grid-rows-[1fr] mt-2" : "grid-rows-[0fr]"
                  }`}
                >
                  <div className="overflow-hidden">
                    <p className="text-sm text-gray-600 leading-relaxed">{faq.answer}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ─── Desktop Multi-Select Pill Popover (matching AE FilterItem.js) ─── */
function FilterMultiPopover({
  label,
  options,
  selected,
  onApply,
  isOpen,
  onToggleOpen,
  onClose,
}: {
  label: string;
  options: string[];
  selected: string[];
  onApply: (next: string[]) => void;
  isOpen: boolean;
  onToggleOpen: () => void;
  onClose: () => void;
}) {
  const [tempSelected, setTempSelected] = useState<string[]>(selected);
  const [optionSearch, setOptionSearch] = useState("");

  useEffect(() => {
    if (isOpen) {
      setTempSelected(selected);
      setOptionSearch("");
    }
  }, [isOpen, selected]);

  const active = selected.length > 0;
  const visibleOptions = useMemo(() => {
    const q = optionSearch.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.toLowerCase().includes(q));
  }, [options, optionSearch]);
  const isWide = options.length > 14;

  return (
    <div className="relative">
      <div
        onClick={onToggleOpen}
        className={`flex items-center whitespace-nowrap gap-1.5 px-2.5 py-1.5 cursor-pointer rounded-lg text-sm font-semibold transition-all duration-200 select-none ${
          active
            ? "bg-orange-50 text-orange-600 border border-orange-300 border-b-2 border-b-orange-500"
            : isOpen
              ? "bg-white border border-gray-300 border-b-2 border-b-orange-500 text-orange-500 shadow-sm"
              : "bg-white border border-gray-300 hover:bg-gray-50 hover:border-b-2 hover:border-b-orange-300 text-gray-700"
        }`}
      >
        <span>{label}</span>
        {active && (
          <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-orange-500 text-white text-[10px] font-bold">
            {selected.length}
          </span>
        )}
        {!active && (
          <ChevronDown
            size={13}
            className={`transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
          />
        )}
        {active && !isOpen && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onApply([]);
            }}
            className="flex-shrink-0 ml-0.5 w-4 h-4 rounded-full bg-orange-200 hover:bg-orange-500 text-orange-700 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            aria-label={`Clear ${label}`}
          >
            <svg width="8" height="8" viewBox="0 0 10 10" fill="none">
              <path d="M1 1l8 8M9 1L1 9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        )}
      </div>

      {isOpen && (
        <div
          className={`absolute left-0 top-[calc(100%+8px)] ${
            isWide ? "w-[560px] sm:w-[700px]" : "w-[380px] sm:w-[460px]"
          } max-w-[92vw] z-50 bg-white shadow-2xl rounded-xl border border-gray-100 text-sm`}
        >
          <div className="px-5 pt-3.5 pb-2.5 flex items-center justify-between gap-3 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wide">
                {label}
              </span>
              {tempSelected.length > 0 && (
                <div className="flex items-center gap-1.5">
                  <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-orange-500 text-white text-[10px] font-bold">
                    {tempSelected.length}
                  </span>
                  <span className="text-xs text-gray-400 font-medium">selected</span>
                </div>
              )}
            </div>
            {options.length > 10 && (
              <input
                type="text"
                value={optionSearch}
                onChange={(e) => setOptionSearch(e.target.value)}
                placeholder={`Search ${label.toLowerCase()}...`}
                className="px-2.5 py-1 text-xs border border-gray-300 rounded-md outline-none focus:border-orange-400 w-44"
              />
            )}
          </div>

          <div
            className={`p-4 grid gap-2 max-h-72 overflow-y-auto ${
              isWide ? "grid-cols-2 sm:grid-cols-3 md:grid-cols-4" : "grid-cols-1 sm:grid-cols-2"
            }`}
          >
            {visibleOptions.length === 0 ? (
              <p className="col-span-full text-xs text-gray-400 py-4 text-center">
                No matching {label.toLowerCase()}
              </p>
            ) : (
              visibleOptions.map((opt) => {
                const checked = tempSelected.includes(opt);
                return (
                  <label
                    key={opt}
                    className={`flex items-center gap-2 cursor-pointer px-3 py-2 rounded-lg border transition-all ${
                      checked
                        ? "bg-orange-50 border-orange-300"
                        : "border-gray-200 hover:bg-gray-50 hover:border-gray-300"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setTempSelected((prev) =>
                          prev.includes(opt) ? prev.filter((x) => x !== opt) : [...prev, opt]
                        )
                      }
                      className="sr-only"
                    />
                    <div
                      className={`w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 ${
                        checked ? "border-orange-500 bg-orange-500" : "border-gray-300 bg-white"
                      }`}
                    >
                      {checked && (
                        <svg width="9" height="7" viewBox="0 0 12 9" fill="none">
                          <path
                            d="M1 4.5L4.5 8L11 1"
                            stroke="white"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      )}
                    </div>
                    <span
                      className={`font-medium text-xs select-none truncate ${
                        checked ? "text-orange-700" : "text-gray-700"
                      }`}
                      title={opt}
                    >
                      {opt}
                    </span>
                  </label>
                );
              })
            )}
          </div>

          <div className="border-t border-gray-100 px-5 py-3 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => {
                setTempSelected([]);
                onApply([]);
                onClose();
              }}
              className="h-9 px-5 border border-gray-300 hover:border-red-400 text-gray-500 hover:text-red-500 font-semibold rounded-lg text-sm cursor-pointer"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => {
                onApply(tempSelected);
                onClose();
              }}
              className="h-9 px-6 bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-lg text-sm cursor-pointer"
            >
              Apply
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

interface FeatureFilterItem {
  id: number;
  name: string;
  slug?: string;
}

interface SubCatFilterItem {
  id: number;
  name: string;
  slug: string;
  count: number;
}

interface OnlyForFilterItem {
  value: string;
  label: string;
  count: number;
}

interface FacetsInfo {
  hasSeats: boolean;
  hasFoodPrice: boolean;
  hasRoomPrice: boolean;
  hasRoomsJson: boolean;
  hasRoomSharing: boolean;
  roomSharingOptions: string[];
}

function formatQuickPillLabel(categorySlug: string, value: string): string {
  const lower = value.toLowerCase();
  if (categorySlug === "hostel") {
    if (lower === "boys") return "Boys Hostel";
    if (lower === "girls") return "Girls Hostel";
    if (lower === "working" || lower === "pg" || lower === "paying guest") return "Paying Guest";
  }
  return value;
}

export function CategoryDirectoryView({
  title,
  category,
  city,
  listings,
  pagination,
  categoryFeatures,
  initialFilters,
}: {
  title: string;
  category?: Category;
  city?: LocationCity;
  listings: BusinessListing[];
  pagination?: { total: number; page: number; limit: number; totalPages: number };
  categoryFeatures?: {
    facilities: FeatureFilterItem[];
    services: FeatureFilterItem[];
    paymentModes: FeatureFilterItem[];
    courses?: FeatureFilterItem[];
    subCategories?: SubCatFilterItem[];
    onlyForOptions?: OnlyForFilterItem[];
    facets?: FacetsInfo;
  };
  initialFilters?: {
    search?: string;
    verifiedOnly?: boolean;
    facilities?: string[];
    services?: string[];
    courses?: string[];
    paymentModes?: string[];
    subCategory?: string;
    onlyFor?: string;
    foodType?: string;
    minSeats?: number;
    maxRoomPrice?: number;
    roomSharing?: string;
    sort?: string;
  };
}) {
  const router = useRouter();
  const pathname = usePathname();
  const isServerMode = Boolean(pagination);

  const { openLoginModal } = useAuth();
  const [searchQuery, setSearchQuery] = useState(initialFilters?.search || "");
  const [verifiedOnly, setVerifiedOnly] = useState(Boolean(initialFilters?.verifiedOnly));
  const [minRating, setMinRating] = useState<number>(0);

  const toCleanFeatureSlug = (f: FeatureFilterItem): string => {
    const raw = (f.slug || f.name || String(f.id))
      .toLowerCase()
      .trim()
      .replace(/-(course|facility|service|payment[_-]mode)$/i, "")
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/(^-|-$)/g, "");
    return raw || String(f.id);
  };

  const buildTokenToNameMap = (items: FeatureFilterItem[] | undefined) => {
    const m = new Map<string, string>();
    (items || []).forEach((f) => {
      m.set(String(f.id), f.name);
      if (f.slug) m.set(f.slug.toLowerCase(), f.name);
      m.set(toCleanFeatureSlug(f), f.name);
    });
    return m;
  };

  const facilityIdToName = useMemo(
    () => buildTokenToNameMap(categoryFeatures?.facilities),
    [categoryFeatures?.facilities]
  );
  const serviceIdToName = useMemo(
    () => buildTokenToNameMap(categoryFeatures?.services),
    [categoryFeatures?.services]
  );
  const courseIdToName = useMemo(
    () => buildTokenToNameMap(categoryFeatures?.courses),
    [categoryFeatures?.courses]
  );
  const paymentIdToName = useMemo(
    () => buildTokenToNameMap(categoryFeatures?.paymentModes),
    [categoryFeatures?.paymentModes]
  );

  const resolveInitialNames = (raw: string[] | undefined, map: Map<string, string>) =>
    (raw || []).map((token) => map.get(token.toLowerCase()) || map.get(token) || token).filter(Boolean);

  const [selectedFacilities, setSelectedFacilities] = useState<string[]>(() =>
    resolveInitialNames(initialFilters?.facilities, facilityIdToName)
  );
  const [selectedServices, setSelectedServices] = useState<string[]>(() =>
    resolveInitialNames(initialFilters?.services, serviceIdToName)
  );
  const [selectedCourses, setSelectedCourses] = useState<string[]>(() =>
    resolveInitialNames(initialFilters?.courses, courseIdToName)
  );
  const [selectedPayments, setSelectedPayments] = useState<string[]>(() =>
    resolveInitialNames(initialFilters?.paymentModes, paymentIdToName)
  );
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>(
    initialFilters?.subCategory || ""
  );
  const [selectedOnlyFor, setSelectedOnlyFor] = useState<string>(initialFilters?.onlyFor || "");
  const [selectedFoodType, setSelectedFoodType] = useState<string>(initialFilters?.foodType || "");
  const [selectedMinSeats, setSelectedMinSeats] = useState<number>(
    Number(initialFilters?.minSeats) || 0
  );
  const [selectedMaxRoomPrice, setSelectedMaxRoomPrice] = useState<number>(
    Number(initialFilters?.maxRoomPrice) || 0
  );
  const [selectedRoomSharing, setSelectedRoomSharing] = useState<string>(
    initialFilters?.roomSharing || ""
  );

  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [morePillsOpen, setMorePillsOpen] = useState(false);
  const [allFiltersOpen, setAllFiltersOpen] = useState(false);
  const [allFilterTab, setAllFilterTab] = useState<string>("AG Verified");
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [mobileSortOpen, setMobileSortOpen] = useState(false);
  const filterRowRef = useRef<HTMLDivElement | null>(null);
  const searchMountedRef = useRef(false);

  const categoryName = category?.name || title;
  const categorySlugLower = (category?.slug || "").toLowerCase();
  const isBanquetCategory = categorySlugLower === "banquet-halls";
  const isHostelCategory = categorySlugLower === "hostel";
  const servicesLabel = isBanquetCategory ? "Event Type" : "Services";
  const cityName = city?.name || "India";
  const citySlug = (city?.slug || "delhi").toLowerCase();
  const { getCanonicalCategoryUrl } = useCanonicalCategoryMap(city?.slug, "business");

  const subCategories = categoryFeatures?.subCategories || [];
  const onlyForOptions = categoryFeatures?.onlyForOptions || [];
  const facets = categoryFeatures?.facets;
  const showFoodFilter = Boolean(facets?.hasFoodPrice || isBanquetCategory);
  const showSeatsFilter = Boolean(facets?.hasSeats || isBanquetCategory);
  const showRoomPriceFilter = Boolean(
    facets?.hasRoomPrice || isBanquetCategory || categorySlugLower === "hotel"
  );
  const roomSharingOptions = facets?.roomSharingOptions || [];

  const quickPills = useMemo(() => {
    if (subCategories.length > 0) {
      return {
        mode: "subCategory" as const,
        items: subCategories.map((sc) => ({
          key: sc.slug,
          value: sc.slug,
          label: sc.name,
          count: sc.count,
        })),
      };
    }
    if (onlyForOptions.length > 0) {
      const items = onlyForOptions.map((opt) => ({
        key: opt.value,
        value: opt.value,
        label: formatQuickPillLabel(categorySlugLower, opt.value),
        count: opt.count,
      }));
      if (isHostelCategory && !items.some((it) => /paying guest/i.test(it.label))) {
        items.push({ key: "Paying Guest", value: "Paying Guest", label: "Paying Guest", count: 0 });
      }
      return { mode: "onlyFor" as const, items };
    }
    return { mode: "none" as const, items: [] };
  }, [subCategories, onlyForOptions, categorySlugLower, isHostelCategory]);

  const pushServerFilters = useCallback(
    (overrides: {
      search?: string;
      verifiedOnly?: boolean;
      facilities?: string[];
      services?: string[];
      courses?: string[];
      paymentModes?: string[];
      subCategory?: string;
      onlyFor?: string;
      foodType?: string;
      minSeats?: number;
      maxRoomPrice?: number;
      roomSharing?: string;
      page?: number;
      sort?: string;
    }) => {
      if (!isServerMode) return;
      const params = new URLSearchParams();
      const nextSearch = overrides.search !== undefined ? overrides.search : searchQuery;
      const nextVerified =
        overrides.verifiedOnly !== undefined ? overrides.verifiedOnly : verifiedOnly;
      const nextFac = overrides.facilities !== undefined ? overrides.facilities : selectedFacilities;
      const nextSrv = overrides.services !== undefined ? overrides.services : selectedServices;
      const nextCrs = overrides.courses !== undefined ? overrides.courses : selectedCourses;
      const nextPay = overrides.paymentModes !== undefined ? overrides.paymentModes : selectedPayments;
      const nextSub =
        overrides.subCategory !== undefined ? overrides.subCategory : selectedSubCategory;
      const nextOnlyFor = overrides.onlyFor !== undefined ? overrides.onlyFor : selectedOnlyFor;
      const nextFood = overrides.foodType !== undefined ? overrides.foodType : selectedFoodType;
      const nextSeats = overrides.minSeats !== undefined ? overrides.minSeats : selectedMinSeats;
      const nextRoomPrice =
        overrides.maxRoomPrice !== undefined ? overrides.maxRoomPrice : selectedMaxRoomPrice;
      const nextSharing =
        overrides.roomSharing !== undefined ? overrides.roomSharing : selectedRoomSharing;
      const nextSort = overrides.sort !== undefined ? overrides.sort : initialFilters?.sort || "";
      const nextPage = overrides.page !== undefined ? overrides.page : 1;

      const mapNamesToSlugs = (names: string[], items: FeatureFilterItem[] | undefined) => {
        if (!items || items.length === 0) return [];
        const byName = new Map(items.map((x) => [x.name.toLowerCase(), toCleanFeatureSlug(x)]));
        return names
          .map((n) => byName.get(n.toLowerCase()))
          .filter((slug): slug is string => Boolean(slug));
      };

      if (nextSearch.trim()) params.set("search", nextSearch.trim());
      if (nextVerified) params.set("ag_verified", "true");
      if (nextSub) params.set("subCategory", nextSub);
      if (nextOnlyFor) params.set("onlyFor", nextOnlyFor);
      if (nextFood) params.set("foodType", nextFood);
      if (nextSeats > 0) params.set("minSeats", String(nextSeats));
      if (nextRoomPrice > 0) params.set("maxRoomPrice", String(nextRoomPrice));
      if (nextSharing) params.set("roomSharing", nextSharing);
      const facSlugs = mapNamesToSlugs(nextFac, categoryFeatures?.facilities);
      const srvSlugs = mapNamesToSlugs(nextSrv, categoryFeatures?.services);
      const crsSlugs = mapNamesToSlugs(nextCrs, categoryFeatures?.courses);
      const paySlugs = mapNamesToSlugs(nextPay, categoryFeatures?.paymentModes);
      if (facSlugs.length > 0) params.set("facilities", facSlugs.join(","));
      if (srvSlugs.length > 0) params.set("services", srvSlugs.join(","));
      if (crsSlugs.length > 0) params.set("courses", crsSlugs.join(","));
      if (paySlugs.length > 0) params.set("paymentModes", paySlugs.join(","));
      if (nextSort) params.set("sort_by", nextSort);
      if (nextPage > 1) params.set("page", String(nextPage));

      const qs = params.toString();
      router.push(qs ? `${pathname}?${qs}` : pathname);
    },
    [
      isServerMode,
      searchQuery,
      verifiedOnly,
      selectedFacilities,
      selectedServices,
      selectedCourses,
      selectedPayments,
      selectedSubCategory,
      selectedOnlyFor,
      selectedFoodType,
      selectedMinSeats,
      selectedMaxRoomPrice,
      selectedRoomSharing,
      initialFilters?.sort,
      categoryFeatures,
      pathname,
      router,
    ]
  );

  // Sync state when URL changes via browser back/forward or links
  useEffect(() => {
    if (!isServerMode) return;
    setSearchQuery(initialFilters?.search || "");
    setVerifiedOnly(Boolean(initialFilters?.verifiedOnly));
    setSelectedFacilities(resolveInitialNames(initialFilters?.facilities, facilityIdToName));
    setSelectedServices(resolveInitialNames(initialFilters?.services, serviceIdToName));
    setSelectedCourses(resolveInitialNames(initialFilters?.courses, courseIdToName));
    setSelectedPayments(resolveInitialNames(initialFilters?.paymentModes, paymentIdToName));
    setSelectedSubCategory(initialFilters?.subCategory || "");
    setSelectedOnlyFor(initialFilters?.onlyFor || "");
    setSelectedFoodType(initialFilters?.foodType || "");
    setSelectedMinSeats(Number(initialFilters?.minSeats) || 0);
    setSelectedMaxRoomPrice(Number(initialFilters?.maxRoomPrice) || 0);
    setSelectedRoomSharing(initialFilters?.roomSharing || "");
  }, [
    isServerMode,
    initialFilters?.search,
    initialFilters?.verifiedOnly,
    initialFilters?.facilities?.join(","),
    initialFilters?.services?.join(","),
    initialFilters?.courses?.join(","),
    initialFilters?.paymentModes?.join(","),
    initialFilters?.subCategory,
    initialFilters?.onlyFor,
    initialFilters?.foodType,
    initialFilters?.minSeats,
    initialFilters?.maxRoomPrice,
    initialFilters?.roomSharing,
    facilityIdToName,
    serviceIdToName,
    courseIdToName,
    paymentIdToName,
  ]);

  // Debounced server search
  useEffect(() => {
    if (!isServerMode) return;
    if (!searchMountedRef.current) {
      searchMountedRef.current = true;
      return;
    }
    if ((initialFilters?.search || "") === searchQuery) return;
    const t = setTimeout(() => {
      pushServerFilters({ search: searchQuery, page: 1 });
    }, 400);
    return () => clearTimeout(t);
  }, [searchQuery, isServerMode]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (filterRowRef.current && !filterRowRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  const allFacilities = useMemo(() => {
    if (categoryFeatures?.facilities && categoryFeatures.facilities.length > 0) {
      return categoryFeatures.facilities.map((f) => f.name).sort();
    }
    const set = new Set<string>();
    listings.forEach((l) => l.facilities?.forEach((f) => set.add(f)));
    return Array.from(set).sort();
  }, [listings, categoryFeatures?.facilities]);

  const allServices = useMemo(() => {
    if (categoryFeatures?.services && categoryFeatures.services.length > 0) {
      return categoryFeatures.services.map((s) => s.name).sort();
    }
    const set = new Set<string>();
    listings.forEach((l) => l.services?.forEach((s) => set.add(s)));
    return Array.from(set).sort();
  }, [listings, categoryFeatures?.services]);

  const allCourses = useMemo(() => {
    if (categoryFeatures?.courses && categoryFeatures.courses.length > 0) {
      return categoryFeatures.courses.map((c) => c.name).sort();
    }
    return [];
  }, [categoryFeatures?.courses]);

  const allPayments = useMemo(() => {
    if (categoryFeatures?.paymentModes && categoryFeatures.paymentModes.length > 0) {
      return categoryFeatures.paymentModes.map((p) => p.name).sort();
    }
    const set = new Set<string>();
    listings.forEach((l) => l.paymentModes?.forEach((p) => set.add(p)));
    return Array.from(set).sort();
  }, [listings, categoryFeatures?.paymentModes]);

  const filtered = useMemo(() => {
    return listings.filter((item) => {
      if (minRating > 0 && item.rating < minRating) return false;
      if (isServerMode) return true;
      if (verifiedOnly && !item.isVerified) return false;
      if (
        selectedFacilities.length > 0 &&
        !selectedFacilities.some((f) => item.facilities?.includes(f))
      ) {
        return false;
      }
      if (
        selectedServices.length > 0 &&
        !selectedServices.some((s) => item.services?.includes(s))
      ) {
        return false;
      }
      if (
        selectedPayments.length > 0 &&
        !selectedPayments.some((p) => item.paymentModes?.includes(p))
      ) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          item.businessName.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          (item.locality || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [
    isServerMode,
    listings,
    verifiedOnly,
    minRating,
    selectedFacilities,
    selectedServices,
    selectedPayments,
    searchQuery,
  ]);

  const totalDisplayCount = isServerMode ? pagination!.total : filtered.length;

  const hasActiveFilters =
    verifiedOnly ||
    minRating > 0 ||
    selectedFacilities.length > 0 ||
    selectedServices.length > 0 ||
    selectedCourses.length > 0 ||
    selectedPayments.length > 0 ||
    Boolean(selectedSubCategory) ||
    Boolean(selectedOnlyFor) ||
    Boolean(selectedFoodType) ||
    selectedMinSeats > 0 ||
    selectedMaxRoomPrice > 0 ||
    Boolean(selectedRoomSharing) ||
    Boolean(searchQuery.trim());

  const applyVerified = (next: boolean) => {
    setVerifiedOnly(next);
    if (isServerMode) pushServerFilters({ verifiedOnly: next, page: 1 });
  };
  const applyFacilities = (next: string[]) => {
    setSelectedFacilities(next);
    if (isServerMode) pushServerFilters({ facilities: next, page: 1 });
  };
  const applyServices = (next: string[]) => {
    setSelectedServices(next);
    if (isServerMode) pushServerFilters({ services: next, page: 1 });
  };
  const applyCourses = (next: string[]) => {
    setSelectedCourses(next);
    if (isServerMode) pushServerFilters({ courses: next, page: 1 });
  };
  const applyPayments = (next: string[]) => {
    setSelectedPayments(next);
    if (isServerMode) pushServerFilters({ paymentModes: next, page: 1 });
  };
  const applyQuickPill = (val: string) => {
    if (quickPills.mode === "subCategory") {
      setSelectedSubCategory(val);
      if (isServerMode) pushServerFilters({ subCategory: val, page: 1 });
    } else if (quickPills.mode === "onlyFor") {
      setSelectedOnlyFor(val);
      if (isServerMode) pushServerFilters({ onlyFor: val, page: 1 });
    }
    setMorePillsOpen(false);
  };
  const applyFoodType = (val: string) => {
    setSelectedFoodType(val);
    if (isServerMode) pushServerFilters({ foodType: val, page: 1 });
  };
  const applyMinSeats = (val: number) => {
    setSelectedMinSeats(val);
    if (isServerMode) pushServerFilters({ minSeats: val, page: 1 });
  };
  const applyMaxRoomPrice = (val: number) => {
    setSelectedMaxRoomPrice(val);
    if (isServerMode) pushServerFilters({ maxRoomPrice: val, page: 1 });
  };
  const applyRoomSharing = (val: string) => {
    setSelectedRoomSharing(val);
    if (isServerMode) pushServerFilters({ roomSharing: val, page: 1 });
  };

  const resetFilters = () => {
    setVerifiedOnly(false);
    setMinRating(0);
    setSelectedFacilities([]);
    setSelectedServices([]);
    setSelectedCourses([]);
    setSelectedPayments([]);
    setSelectedSubCategory("");
    setSelectedOnlyFor("");
    setSelectedFoodType("");
    setSelectedMinSeats(0);
    setSelectedMaxRoomPrice(0);
    setSelectedRoomSharing("");
    setSearchQuery("");
    if (isServerMode) router.push(pathname);
  };

  const activeChips: { key: string; label: string; onRemove: () => void }[] = [];
  if (searchQuery.trim()) {
    activeChips.push({
      key: "search",
      label: `"${searchQuery.trim()}"`,
      onRemove: () => {
        setSearchQuery("");
        if (isServerMode) pushServerFilters({ search: "", page: 1 });
      },
    });
  }
  if (minRating > 0) {
    activeChips.push({
      key: "rating",
      label: minRating === 5 ? "5 Stars" : `${minRating}+ Stars`,
      onRemove: () => setMinRating(0),
    });
  }
  if (verifiedOnly) {
    activeChips.push({
      key: "verified",
      label: "AG Verified",
      onRemove: () => applyVerified(false),
    });
  }
  selectedFacilities.forEach((f) =>
    activeChips.push({
      key: `fac-${f}`,
      label: f,
      onRemove: () => applyFacilities(selectedFacilities.filter((x) => x !== f)),
    })
  );
  selectedServices.forEach((s) =>
    activeChips.push({
      key: `srv-${s}`,
      label: s,
      onRemove: () => applyServices(selectedServices.filter((x) => x !== s)),
    })
  );
  selectedCourses.forEach((c) =>
    activeChips.push({
      key: `crs-${c}`,
      label: c,
      onRemove: () => applyCourses(selectedCourses.filter((x) => x !== c)),
    })
  );
  if (selectedSubCategory) {
    const scLabel =
      subCategories.find((s) => s.slug === selectedSubCategory)?.name || selectedSubCategory;
    activeChips.push({
      key: "subCategory",
      label: scLabel,
      onRemove: () => {
        setSelectedSubCategory("");
        if (isServerMode) pushServerFilters({ subCategory: "", page: 1 });
      },
    });
  }
  if (selectedOnlyFor) {
    activeChips.push({
      key: "onlyFor",
      label: formatQuickPillLabel(categorySlugLower, selectedOnlyFor),
      onRemove: () => {
        setSelectedOnlyFor("");
        if (isServerMode) pushServerFilters({ onlyFor: "", page: 1 });
      },
    });
  }
  if (selectedFoodType) {
    activeChips.push({
      key: "foodType",
      label: selectedFoodType === "both" ? "Veg & Non-Veg" : selectedFoodType === "non-veg" ? "Non-Veg" : "Veg",
      onRemove: () => applyFoodType(""),
    });
  }
  if (selectedMinSeats > 0) {
    activeChips.push({
      key: "minSeats",
      label: `${selectedMinSeats}+ Guests`,
      onRemove: () => applyMinSeats(0),
    });
  }
  if (selectedMaxRoomPrice > 0) {
    activeChips.push({
      key: "maxRoomPrice",
      label: `Room ≤ ₹${selectedMaxRoomPrice.toLocaleString("en-IN")}`,
      onRemove: () => applyMaxRoomPrice(0),
    });
  }
  if (selectedRoomSharing) {
    activeChips.push({
      key: "roomSharing",
      label: `${selectedRoomSharing} Sharing`,
      onRemove: () => applyRoomSharing(""),
    });
  }
  selectedPayments.forEach((p) =>
    activeChips.push({
      key: `pay-${p}`,
      label: p,
      onRemove: () => applyPayments(selectedPayments.filter((x) => x !== p)),
    })
  );

  return (
    <div className="h-auto flex flex-col max-md:mt-0 items-center overflow-x-clip w-full max-w-full justify-center bg-white">
      {/* Unified max-w-[1440px] white column */}
      <div className="flex flex-col w-full max-w-full bg-white md:px-4 px-2.5 mx-auto md:pb-20">
        {/* TopAdBanner matching AE md:h-[113px] */}
        <section className="max-md:hidden md:h-[113px] h-[50px] w-full mt-1 mx-auto rounded-lg relative overflow-hidden bg-[#0a1d4e]">
          <Link href="/advertise" className="h-full w-full flex justify-center items-center">
            <img
              src="/assets/ads-city-slug.jpeg"
              alt="Promote your business on AddressGuru India"
              className="h-full w-full object-contain"
            />
          </Link>
        </section>

        {/* Scoped sticky container so header + filter bar unstick when listings end & SEO content begins */}
        <div className="w-full">
        {/* Sticky Desktop Header + Filter Bar with whitish bottom fade */}
        <div className="md:sticky md:top-[70px] z-30 bg-white pt-1 relative">
          {/* BreadCrumbs */}
          <div className="mt-2 px-0">
            <Breadcrumbs
              items={[
                ...(category
                  ? [{ label: category.name, href: getCanonicalCategoryUrl(category.slug, city?.slug) }]
                  : []),
                ...(city
                  ? [{ label: `${city.name} (${totalDisplayCount.toLocaleString("en-IN")} listings)` }]
                  : [{ label: `${title}` }]),
              ]}
            />
          </div>

          {/* Heading — exact AE classes & sizing */}
          <h1 className="font-semibold text-[15px] md:text-[20px] capitalize leading-tight mt-2 mb-1 px-0 text-black flex items-baseline gap-2 flex-wrap">
            <span>{title}</span>
            {totalDisplayCount > 0 && (
              <span className="text-xs md:text-sm font-medium text-gray-500 normal-case">
                ({totalDisplayCount.toLocaleString("en-IN")} {totalDisplayCount === 1 ? "listing" : "listings"})
              </span>
            )}
          </h1>

          {/* Quick Subcategory / Only-For Pill Bar */}
          {quickPills.items.length > 0 && (() => {
            const activePillVal =
              quickPills.mode === "subCategory" ? selectedSubCategory : selectedOnlyFor;
            const visiblePills = quickPills.items.slice(0, 9);
            const extraPills = quickPills.items.slice(9);
            return (
              <div className="relative px-0 pt-1.5 pb-1 flex items-center gap-1.5 overflow-x-auto md:overflow-visible md:flex-wrap hide-scroll">
                <button
                  type="button"
                  onClick={() => applyQuickPill("")}
                  className={`shrink-0 px-3 py-1 rounded-full text-xs font-semibold border transition cursor-pointer whitespace-nowrap ${
                    !activePillVal
                      ? "bg-gray-900 text-white border-gray-900"
                      : "bg-white text-gray-700 border-gray-300 hover:border-orange-400 hover:text-orange-600"
                  }`}
                >
                  All
                </button>
                {visiblePills.map((pill) => {
                  const isActive =
                    activePillVal.toLowerCase() === pill.value.toLowerCase();
                  return (
                    <button
                      key={pill.key}
                      type="button"
                      onClick={() => applyQuickPill(isActive ? "" : pill.value)}
                      className={`shrink-0 px-3 py-1 rounded-full text-xs font-semibold border transition cursor-pointer whitespace-nowrap ${
                        isActive
                          ? "bg-[#FF6E04] text-white border-[#FF6E04]"
                          : "bg-white text-gray-700 border-gray-300 hover:border-orange-400 hover:text-orange-600"
                      }`}
                    >
                      {pill.label}
                    </button>
                  );
                })}
                {extraPills.length > 0 && (
                  <div className="relative shrink-0">
                    <button
                      type="button"
                      onClick={() => setMorePillsOpen((v) => !v)}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold border border-gray-300 bg-white text-gray-800 hover:border-orange-400 cursor-pointer whitespace-nowrap"
                    >
                      More <ChevronDown size={12} className={morePillsOpen ? "rotate-180 transition-transform" : "transition-transform"} />
                    </button>
                    {morePillsOpen && (
                      <div className="absolute left-0 top-[calc(100%+6px)] z-50 w-[340px] max-w-[90vw] bg-white border border-gray-200 rounded-xl shadow-2xl p-3 flex flex-wrap gap-1.5">
                        {extraPills.map((pill) => {
                          const isActive =
                            activePillVal.toLowerCase() === pill.value.toLowerCase();
                          return (
                            <button
                              key={pill.key}
                              type="button"
                              onClick={() => applyQuickPill(isActive ? "" : pill.value)}
                              className={`px-3 py-1 rounded-full text-xs font-semibold border transition cursor-pointer ${
                                isActive
                                  ? "bg-[#FF6E04] text-white border-[#FF6E04]"
                                  : "bg-white text-gray-700 border-gray-200 hover:border-orange-400 hover:text-orange-600"
                              }`}
                            >
                              {pill.label}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })()}

        {/* Backdrop overlay when a filter popover is open */}
        {openDropdown && (
          <div
            className="fixed inset-0 z-30 bg-black/15 backdrop-blur-[2px]"
            onClick={() => setOpenDropdown(null)}
          />
        )}

        {/* ─── DESKTOP FILTER BAR (exact AE FilterBar.js) ─── */}
        <div className="w-full border-b border-gray-200 md:border-b-0 pb-1">
          <div className="max-md:hidden flex items-center md:w-full px-0 py-1.5 rounded-xl bg-white">
            <div ref={filterRowRef} className="relative z-40 flex items-center gap-2 flex-wrap">
              {/* Search input */}
              <div className="relative flex items-center">
                <svg
                  className="absolute left-2.5 w-3.5 h-3.5 text-gray-400 pointer-events-none"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2.5}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z" />
                </svg>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search listings..."
                  className="pl-8 pr-7 py-1.5 text-sm bg-white rounded-lg font-medium h-9 border border-gray-300 outline-none w-44 focus:w-52 transition-all duration-300 placeholder:text-gray-400 focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2 text-gray-400 hover:text-gray-600 cursor-pointer"
                    aria-label="Clear search"
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>

              <div className="h-6 w-px bg-gray-200" />

              {/* AG Verified Pill */}
              <div
                onClick={() => applyVerified(!verifiedOnly)}
                className={`flex items-center whitespace-nowrap gap-1.5 px-2.5 py-1.5 cursor-pointer rounded-lg text-sm font-semibold transition-all duration-200 select-none ${
                  verifiedOnly
                    ? "bg-orange-50 text-orange-600 border border-orange-300 border-b-2 border-b-orange-500"
                    : "bg-white border border-gray-300 hover:bg-gray-50 hover:border-b-2 hover:border-b-orange-300 text-gray-700"
                }`}
              >
                <svg width="16" height="14" viewBox="0 0 19 14" fill="none">
                  <path
                    d="M18.3796 1.15416C17.8276 0.605505 16.9313 0.605851 16.3786 1.15416L7.3727 10.0943L3.36998 6.12096C2.81727 5.57231 1.92134 5.57231 1.36863 6.12096C0.815925 6.66961 0.815925 7.55897 1.36863 8.10762L6.37182 13.0741C6.648 13.3482 7.01014 13.4857 7.37232 13.4857C7.73449 13.4857 8.09698 13.3486 8.37316 13.0741L18.3796 3.14078C18.9323 2.59251 18.9323 1.70277 18.3796 1.15416Z"
                    fill="#FF6E04"
                  />
                </svg>
                <span>AG Verified</span>
              </div>

              {/* By Ratings Dropdown Pill */}
              <div className="relative">
                <div
                  onClick={() => setOpenDropdown(openDropdown === "ratings" ? null : "ratings")}
                  className={`flex items-center whitespace-nowrap gap-1.5 px-2.5 py-1.5 cursor-pointer rounded-lg text-sm font-semibold transition-all duration-200 select-none ${
                    minRating > 0
                      ? "bg-orange-50 text-orange-600 border border-orange-300 border-b-2 border-b-orange-500"
                      : openDropdown === "ratings"
                        ? "bg-white border border-gray-300 border-b-2 border-b-orange-500 text-orange-500 shadow-sm"
                        : "bg-white border border-gray-300 hover:bg-gray-50 hover:border-b-2 hover:border-b-orange-300 text-gray-700"
                  }`}
                >
                  <span>By Ratings</span>
                  <ChevronDown
                    size={13}
                    className={`transition-transform duration-200 ${openDropdown === "ratings" ? "rotate-180" : ""}`}
                  />
                </div>

                {openDropdown === "ratings" && (
                  <div className="absolute left-0 top-[calc(100%+8px)] w-[210px] z-50 bg-white shadow-xl rounded-xl border border-gray-100 text-sm overflow-hidden">
                    <div className="px-4 pt-3 pb-1.5 border-b border-gray-100">
                      <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wide">
                        By Ratings
                      </span>
                    </div>
                    {[
                      { label: "5 stars", value: 5 },
                      { label: "4+ stars", value: 4 },
                      { label: "3+ stars", value: 3 },
                    ].map((opt) => (
                      <div
                        key={opt.value}
                        onClick={() => {
                          setMinRating(opt.value);
                          setOpenDropdown(null);
                        }}
                        className="px-4 py-2.5 hover:bg-orange-50 cursor-pointer font-semibold text-gray-700 hover:text-orange-600 transition-colors"
                      >
                        {opt.label}
                      </div>
                    ))}
                    <div className="border-t border-gray-100 px-4 py-2">
                      <button
                        type="button"
                        onClick={() => {
                          setMinRating(0);
                          setOpenDropdown(null);
                        }}
                        className="text-xs text-gray-400 hover:text-red-500 font-semibold cursor-pointer"
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {allCourses.length > 0 && (
                <FilterMultiPopover
                  label="Courses"
                  options={allCourses}
                  selected={selectedCourses}
                  onApply={applyCourses}
                  isOpen={openDropdown === "courses"}
                  onToggleOpen={() =>
                    setOpenDropdown(openDropdown === "courses" ? null : "courses")
                  }
                  onClose={() => setOpenDropdown(null)}
                />
              )}

              {allServices.length > 0 && (
                <FilterMultiPopover
                  label={servicesLabel}
                  options={allServices}
                  selected={selectedServices}
                  onApply={applyServices}
                  isOpen={openDropdown === "services"}
                  onToggleOpen={() =>
                    setOpenDropdown(openDropdown === "services" ? null : "services")
                  }
                  onClose={() => setOpenDropdown(null)}
                />
              )}

              {allFacilities.length > 0 && (
                <FilterMultiPopover
                  label="Facilities"
                  options={allFacilities}
                  selected={selectedFacilities}
                  onApply={applyFacilities}
                  isOpen={openDropdown === "facilities"}
                  onToggleOpen={() =>
                    setOpenDropdown(openDropdown === "facilities" ? null : "facilities")
                  }
                  onClose={() => setOpenDropdown(null)}
                />
              )}

              {showFoodFilter && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setOpenDropdown(openDropdown === "food" ? null : "food")}
                    className={`flex items-center whitespace-nowrap gap-1.5 px-2.5 py-1.5 cursor-pointer rounded-lg text-sm font-semibold transition-all ${
                      selectedFoodType
                        ? "bg-orange-50 text-orange-600 border border-orange-300 border-b-2 border-b-orange-500"
                        : "bg-white border border-gray-300 hover:bg-gray-50 text-gray-700"
                    }`}
                  >
                    <span>By Food</span>
                    <ChevronDown size={13} className={openDropdown === "food" ? "rotate-180 transition-transform" : ""} />
                  </button>
                  {openDropdown === "food" && (
                    <div className="absolute left-0 top-[calc(100%+8px)] w-[200px] z-50 bg-white shadow-xl rounded-xl border border-gray-100 text-sm overflow-hidden">
                      {[
                        { label: "Veg", value: "veg" },
                        { label: "Non-Veg", value: "non-veg" },
                        { label: "Veg & Non-Veg", value: "both" },
                      ].map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => {
                            applyFoodType(opt.value);
                            setOpenDropdown(null);
                          }}
                          className={`w-full text-left px-4 py-2.5 hover:bg-orange-50 cursor-pointer font-semibold ${
                            selectedFoodType === opt.value ? "text-orange-600 bg-orange-50" : "text-gray-700"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                      {selectedFoodType && (
                        <div className="border-t border-gray-100 px-4 py-2">
                          <button
                            type="button"
                            onClick={() => {
                              applyFoodType("");
                              setOpenDropdown(null);
                            }}
                            className="text-xs text-gray-400 hover:text-red-500 font-semibold cursor-pointer"
                          >
                            Clear
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {showSeatsFilter && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setOpenDropdown(openDropdown === "seats" ? null : "seats")}
                    className={`flex items-center whitespace-nowrap gap-1.5 px-2.5 py-1.5 cursor-pointer rounded-lg text-sm font-semibold transition-all ${
                      selectedMinSeats > 0
                        ? "bg-orange-50 text-orange-600 border border-orange-300 border-b-2 border-b-orange-500"
                        : "bg-white border border-gray-300 hover:bg-gray-50 text-gray-700"
                    }`}
                  >
                    <span>By Seating</span>
                    <ChevronDown size={13} className={openDropdown === "seats" ? "rotate-180 transition-transform" : ""} />
                  </button>
                  {openDropdown === "seats" && (
                    <div className="absolute left-0 top-[calc(100%+8px)] w-[190px] z-50 bg-white shadow-xl rounded-xl border border-gray-100 text-sm overflow-hidden">
                      {[100, 250, 500, 1000].map((cap) => (
                        <button
                          key={cap}
                          type="button"
                          onClick={() => {
                            applyMinSeats(cap);
                            setOpenDropdown(null);
                          }}
                          className={`w-full text-left px-4 py-2.5 hover:bg-orange-50 cursor-pointer font-semibold ${
                            selectedMinSeats === cap ? "text-orange-600 bg-orange-50" : "text-gray-700"
                          }`}
                        >
                          {cap}+ Guests
                        </button>
                      ))}
                      {selectedMinSeats > 0 && (
                        <div className="border-t border-gray-100 px-4 py-2">
                          <button
                            type="button"
                            onClick={() => {
                              applyMinSeats(0);
                              setOpenDropdown(null);
                            }}
                            className="text-xs text-gray-400 hover:text-red-500 font-semibold cursor-pointer"
                          >
                            Clear
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {showRoomPriceFilter && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setOpenDropdown(openDropdown === "roomPrice" ? null : "roomPrice")}
                    className={`flex items-center whitespace-nowrap gap-1.5 px-2.5 py-1.5 cursor-pointer rounded-lg text-sm font-semibold transition-all ${
                      selectedMaxRoomPrice > 0
                        ? "bg-orange-50 text-orange-600 border border-orange-300 border-b-2 border-b-orange-500"
                        : "bg-white border border-gray-300 hover:bg-gray-50 text-gray-700"
                    }`}
                  >
                    <span>Room Price</span>
                    <ChevronDown size={13} className={openDropdown === "roomPrice" ? "rotate-180 transition-transform" : ""} />
                  </button>
                  {openDropdown === "roomPrice" && (
                    <div className="absolute left-0 top-[calc(100%+8px)] w-[190px] z-50 bg-white shadow-xl rounded-xl border border-gray-100 text-sm overflow-hidden">
                      {[2000, 5000, 10000, 20000].map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => {
                            applyMaxRoomPrice(amt);
                            setOpenDropdown(null);
                          }}
                          className={`w-full text-left px-4 py-2.5 hover:bg-orange-50 cursor-pointer font-semibold ${
                            selectedMaxRoomPrice === amt ? "text-orange-600 bg-orange-50" : "text-gray-700"
                          }`}
                        >
                          Under ₹{amt.toLocaleString("en-IN")}
                        </button>
                      ))}
                      {selectedMaxRoomPrice > 0 && (
                        <div className="border-t border-gray-100 px-4 py-2">
                          <button
                            type="button"
                            onClick={() => {
                              applyMaxRoomPrice(0);
                              setOpenDropdown(null);
                            }}
                            className="text-xs text-gray-400 hover:text-red-500 font-semibold cursor-pointer"
                          >
                            Clear
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {roomSharingOptions.length > 0 && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setOpenDropdown(openDropdown === "roomSharing" ? null : "roomSharing")}
                    className={`flex items-center whitespace-nowrap gap-1.5 px-2.5 py-1.5 cursor-pointer rounded-lg text-sm font-semibold transition-all ${
                      selectedRoomSharing
                        ? "bg-orange-50 text-orange-600 border border-orange-300 border-b-2 border-b-orange-500"
                        : "bg-white border border-gray-300 hover:bg-gray-50 text-gray-700"
                    }`}
                  >
                    <span>Room Sharing</span>
                    <ChevronDown size={13} className={openDropdown === "roomSharing" ? "rotate-180 transition-transform" : ""} />
                  </button>
                  {openDropdown === "roomSharing" && (
                    <div className="absolute left-0 top-[calc(100%+8px)] w-[180px] z-50 bg-white shadow-xl rounded-xl border border-gray-100 text-sm overflow-hidden">
                      {roomSharingOptions.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            applyRoomSharing(opt);
                            setOpenDropdown(null);
                          }}
                          className={`w-full text-left px-4 py-2.5 hover:bg-orange-50 cursor-pointer font-semibold ${
                            selectedRoomSharing === opt ? "text-orange-600 bg-orange-50" : "text-gray-700"
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                      {selectedRoomSharing && (
                        <div className="border-t border-gray-100 px-4 py-2">
                          <button
                            type="button"
                            onClick={() => {
                              applyRoomSharing("");
                              setOpenDropdown(null);
                            }}
                            className="text-xs text-gray-400 hover:text-red-500 font-semibold cursor-pointer"
                          >
                            Clear
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {allPayments.length > 0 && (
                <FilterMultiPopover
                  label="Payment Mode"
                  options={allPayments}
                  selected={selectedPayments}
                  onApply={applyPayments}
                  isOpen={openDropdown === "payment"}
                  onToggleOpen={() =>
                    setOpenDropdown(openDropdown === "payment" ? null : "payment")
                  }
                  onClose={() => setOpenDropdown(null)}
                />
              )}

              {/* All Filters button */}
              <button
                type="button"
                onClick={() => setAllFiltersOpen(true)}
                className="flex items-center gap-1.5 whitespace-nowrap px-2.5 py-1.5 rounded-lg text-sm font-semibold border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 cursor-pointer transition-all"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M7 12h10M10 18h4" />
                </svg>
                All Filters
              </button>

              {hasActiveFilters && (
                <>
                  <div className="h-6 w-px bg-gray-200" />
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="flex items-center gap-1.5 text-sm text-red-500 hover:text-red-600 hover:bg-red-50 h-8 px-2.5 whitespace-nowrap border border-red-200 rounded-lg font-semibold cursor-pointer"
                  >
                    Clear all
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Active Chips Bar */}
          {activeChips.length > 0 && (
            <div className="max-md:hidden flex items-center gap-2 px-2 pt-2.5 pb-1 flex-wrap">
              <span className="text-xs text-gray-400 font-semibold mr-0.5 flex-shrink-0">
                Active:
              </span>
              {activeChips.map((chip) => (
                <span
                  key={chip.key}
                  className="inline-flex items-center gap-1.5 bg-orange-50 border border-orange-200 text-orange-700 text-xs font-semibold rounded-full px-2.5 py-1"
                >
                  {chip.label}
                  <button
                    type="button"
                    onClick={chip.onRemove}
                    className="flex-shrink-0 w-3.5 h-3.5 rounded-full bg-orange-200 hover:bg-orange-500 text-orange-700 hover:text-white flex items-center justify-center cursor-pointer"
                    aria-label={`Remove ${chip.label}`}
                  >
                    <svg width="7" height="7" viewBox="0 0 10 10" fill="none">
                      <path d="M1 1l8 8M9 1L1 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                    </svg>
                  </button>
                </span>
              ))}
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs text-gray-400 hover:text-red-500 font-semibold ml-1 cursor-pointer"
              >
                Clear all
              </button>
            </div>
          )}

          {/* ─── MOBILE SEARCH & FILTER CHIPS (exact AE FilterBar.js lines 572-786) ─── */}
          <div className="md:hidden flex flex-col w-full max-w-full overflow-hidden bg-white">
            <div className="flex items-center gap-2 px-3 pt-2 pb-1.5 w-full">
              <div className="flex-1 min-w-0 flex items-center h-10 bg-white border border-gray-300 rounded-[5px] px-2.5 gap-2 shadow-2xs focus-within:border-[#FF6200]">
                <div className="w-6 h-6 rounded-[3px] bg-[#FF6200] flex items-center justify-center text-white shrink-0">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                </div>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`${categoryName} (${totalDisplayCount.toLocaleString("en-IN")}+ ${categoryName} Found)`}
                  className="flex-1 min-w-0 text-xs text-gray-800 placeholder-gray-500 font-medium outline-none bg-transparent"
                />
                {searchQuery && (
                  <button type="button" onClick={() => setSearchQuery("")} className="text-gray-400 hover:text-gray-600 p-0.5 shrink-0">
                    ✕
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setMobileFilterOpen(true)}
                className="w-10 h-10 rounded-[5px] bg-white border border-gray-300 flex items-center justify-center shrink-0 text-gray-700 cursor-pointer"
                aria-label="All Filters"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="4" y1="21" x2="4" y2="14" />
                  <line x1="4" y1="10" x2="4" y2="3" />
                  <line x1="12" y1="21" x2="12" y2="12" />
                  <line x1="12" y1="8" x2="12" y2="3" />
                  <line x1="20" y1="21" x2="20" y2="16" />
                  <line x1="20" y1="12" x2="20" y2="3" />
                  <line x1="1" y1="14" x2="7" y2="14" />
                  <line x1="9" y1="8" x2="15" y2="8" />
                  <line x1="17" y1="16" x2="23" y2="16" />
                </svg>
              </button>
            </div>

            <div className="px-3 pb-2 pt-0.5 w-full">
              <div className="bg-[#F6F7F9] border border-gray-200/90 rounded-[6px] py-1.5 px-2 w-full">
                <div className="flex items-center gap-1.5 overflow-x-auto hide-scroll">
                  <button
                    type="button"
                    onClick={() => setMobileSortOpen(true)}
                    className="inline-flex items-center gap-1 bg-white border border-gray-300 rounded-[4px] px-2 py-1 text-[11px] font-semibold text-gray-800 shrink-0 whitespace-nowrap"
                  >
                    <span>Sort by</span>
                    <ChevronDown size={11} className="text-gray-500" />
                  </button>

                  <button
                    type="button"
                    onClick={() => applyVerified(!verifiedOnly)}
                    className={`inline-flex items-center gap-1 rounded-[4px] px-2 py-1 text-[11px] font-bold shrink-0 whitespace-nowrap border ${
                      verifiedOnly
                        ? "bg-[#FFF4ED] border-[#FF6200] text-[#FF6200]"
                        : "bg-white border-gray-300 text-[#FF6200]"
                    }`}
                  >
                    ✓ AG Verified
                  </button>

                  <button
                    type="button"
                    onClick={() => setMinRating((r) => (r ? 0 : 4))}
                    className={`inline-flex items-center gap-1 rounded-[4px] px-2 py-1 text-[11px] font-semibold shrink-0 whitespace-nowrap border ${
                      minRating > 0
                        ? "bg-[#FFF4ED] border-[#FF6200] text-[#FF6200]"
                        : "bg-white border-gray-300 text-gray-800"
                    }`}
                  >
                    🌟 Top Rated
                  </button>

                  {allFacilities.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setMobileFilterOpen(true)}
                      className={`inline-flex items-center gap-1 rounded-[4px] px-2 py-1 text-[11px] font-semibold shrink-0 whitespace-nowrap border ${
                        selectedFacilities.length > 0
                          ? "bg-[#FFF4ED] border-[#FF6200] text-[#FF6200]"
                          : "bg-white border-gray-300 text-gray-800"
                      }`}
                    >
                      Facilities
                    </button>
                  )}

                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="text-xs text-red-500 font-semibold underline shrink-0 px-2"
                    >
                      Clear all
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
          </div>
          <div className="hidden md:block pointer-events-none absolute left-0 right-0 -bottom-5 h-5 bg-gradient-to-b from-white via-white/85 to-transparent" />
        </div>

        {/* ─── RESULTS + RIGHT STICKY SIDEBAR (exact AE SearchResult.js layout) ─── */}
        <div className="flex w-full max-w-full gap-4 items-start">
          <div className="flex flex-col my-2 md:my-4 gap-2 w-full max-w-full min-w-0 max-md:mb-32">
            <div className="bg-white w-full max-w-full rounded-lg md:pl-0">
              {filtered.length === 0 ? (
                <div className="flex justify-center items-center py-12 px-4">
                  <div className="flex flex-col items-center text-center max-w-md w-full">
                    <div className="w-20 h-20 rounded-full bg-orange-50 border border-orange-200 flex items-center justify-center mb-5">
                      <svg className="h-9 w-9 text-orange-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 21v-7.5a.75.75 0 01.75-.75h3a.75.75 0 01.75.75V21m-4.5 0H2.36m11.14 0H18m0 0h3.64m-1.39 0V9.349m-16.5 11.65V9.35m0 0a3.001 3.001 0 003.75-.615A2.993 2.993 0 009.75 9.75c.896 0 1.7-.393 2.25-1.016a2.993 2.993 0 002.25 1.016c.896 0 1.7-.393 2.25-1.015a3.001 3.001 0 003.75.614m-16.5 0a3.004 3.004 0 01-.621-4.72L4.318 3.44A1.5 1.5 0 015.378 3h13.243a1.5 1.5 0 011.06.44l1.19 1.189a3 3 0 01-.621 4.72m-13.5 8.65h3.75a.75.75 0 00.75-.75V13.5a.75.75 0 00-.75-.75H6.75a.75.75 0 00-.75.75v3.75c0 .415.336.75.75.75z" />
                      </svg>
                    </div>
                    <h2 className="text-xl font-semibold text-gray-800 mb-2">
                      Be the first to list your business here!
                    </h2>
                    <p className="text-sm text-gray-500 mb-6 leading-relaxed">
                      No listings yet in <span className="font-medium text-gray-700">{cityName}</span>{" "}
                      under <span className="font-medium text-gray-700">{categoryName}</span>.
                    </p>
                    <button
                      type="button"
                      onClick={() => openLoginModal("/dashboard/listing-forms")}
                      className="flex items-center justify-center gap-2 bg-orange-500 hover:bg-orange-600 text-white text-sm font-medium px-6 py-2.5 rounded-lg transition-colors cursor-pointer"
                    >
                      + Post your ad
                    </button>
                  </div>
                </div>
              ) : (
                filtered.map((item, index) => {
                  const position = index + 1;
                  const showInline =
                    position === 5 || (position > 5 && (position - 5) % 10 === 0);
                  return (
                    <React.Fragment key={item.id}>
                      <div className="w-full md:py-3 max-md:py-0 border-b border-gray-200 last:border-0 max-md:border-0">
                        <BusinessListingCard listing={item} index={index} />
                      </div>
                      {showInline && (
                        <div className="my-3">
                          <InlineLeadCard categoryName={categoryName} cityName={cityName} />
                        </div>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </div>

            {pagination && pagination.totalPages > 1 ? (
              <div className="flex flex-wrap items-center justify-center gap-1.5 mt-6 mb-2 px-2">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => {
                    pushServerFilters({ page: Math.max(1, pagination.page - 1) });
                    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="px-3 py-1.5 rounded-lg border border-gray-300 bg-white text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-40 cursor-pointer"
                >
                  Previous
                </button>
                {(() => {
                  const cur = pagination.page;
                  const tot = pagination.totalPages;
                  const nums: Array<number | string> = [];
                  if (tot <= 7) {
                    for (let i = 1; i <= tot; i++) nums.push(i);
                  } else {
                    nums.push(1);
                    if (cur > 3) nums.push("...");
                    for (let i = Math.max(2, cur - 1); i <= Math.min(tot - 1, cur + 1); i++) nums.push(i);
                    if (cur < tot - 2) nums.push("...");
                    nums.push(tot);
                  }
                  return nums.map((n, idx) =>
                    n === "..." ? (
                      <span key={`dots-${idx}`} className="px-2 text-xs text-gray-400">
                        …
                      </span>
                    ) : (
                      <button
                        key={n}
                        type="button"
                        onClick={() => {
                          pushServerFilters({ page: Number(n) });
                          if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className={`min-w-[32px] h-8 px-2 rounded-lg text-xs font-semibold border cursor-pointer transition ${
                          Number(n) === cur
                            ? "bg-[#FF6E04] text-white border-[#FF6E04]"
                            : "bg-white text-gray-700 border-gray-300 hover:bg-orange-50 hover:text-orange-600"
                        }`}
                      >
                        {n}
                      </button>
                    )
                  );
                })()}
                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => {
                    pushServerFilters({ page: Math.min(pagination.totalPages, pagination.page + 1) });
                    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="px-3 py-1.5 rounded-lg border border-gray-300 bg-white text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            ) : (
              filtered.length > 0 && (
                <p className="text-center text-gray-500 mt-4">No more results</p>
              )
            )}
          </div>

          {/* Exact AE Right Sticky Sidebar (RightBusinessCard only) */}
          <div className="mt-4 hidden xl:block sticky top-[204px] space-y-4 shrink-0">
            <RightBusinessCard categoryName={categoryName} cityName={cityName} />
          </div>
        </div>
        </div>

        {/* Bottom SEO Content Section */}
        <section className="w-full max-w-full overflow-hidden mt-4">
          <hr className="border-gray-200" />
          <SeoContentBlock
            categoryName={categoryName}
            categorySlug={category?.slug}
            cityName={cityName}
            citySlug={city?.slug}
            description={category?.description}
            listingsCount={totalDisplayCount}
          />
        </section>
      </div>

      {/* ─── AE AllFiltersModal (2-column fixed dialog) ─── */}
      {allFiltersOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setAllFiltersOpen(false)}
          />
          <div className="relative w-full max-w-[720px] h-[520px] bg-white rounded-2xl shadow-2xl flex overflow-hidden">
            {/* Left Tab Rail */}
            <div className="w-56 bg-gray-50/80 border-r border-gray-200 flex flex-col flex-shrink-0">
              <div className="px-5 py-4 border-b border-gray-200/80">
                <span className="text-[15px] font-semibold text-gray-900">All Filters</span>
              </div>
              <div className="overflow-y-auto flex-1 py-2">
                {[
                  "AG Verified",
                  "By Ratings",
                  ...(allCourses.length > 0 ? ["Courses"] : []),
                  ...(allFacilities.length > 0 ? ["Facilities"] : []),
                  ...(allServices.length > 0 ? [servicesLabel] : []),
                  ...(allPayments.length > 0 ? ["Payment Mode"] : []),
                ].map((tab) => {
                  const isActive = allFilterTab === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setAllFilterTab(tab)}
                      className={`w-full text-left px-5 py-3 flex items-center justify-between transition-all cursor-pointer ${
                        isActive
                          ? "bg-white border-l-[3px] border-orange-500 font-semibold text-gray-900"
                          : "hover:bg-gray-100/60 border-l-[3px] border-transparent text-gray-500 font-medium"
                      }`}
                    >
                      <span className="text-[13px]">{tab}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Panel */}
            <div className="flex-1 flex flex-col min-w-0 bg-white">
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                <h4 className="text-sm font-semibold text-gray-900">{allFilterTab}</h4>
                <button
                  type="button"
                  onClick={() => setAllFiltersOpen(false)}
                  className="text-gray-400 hover:text-gray-700 text-lg cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-5">
                {allFilterTab === "AG Verified" && (
                  <div className="flex items-center justify-between p-4 rounded-xl border border-gray-200">
                    <div>
                      <p className="text-sm font-semibold text-gray-900">Verified Only</p>
                      <p className="text-xs text-gray-500 mt-0.5">Show only AG verified businesses</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => applyVerified(!verifiedOnly)}
                      className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer ${
                        verifiedOnly ? "bg-orange-500" : "bg-gray-300"
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                          verifiedOnly ? "translate-x-5" : ""
                        }`}
                      />
                    </button>
                  </div>
                )}

                {allFilterTab === "By Ratings" && (
                  <div className="flex flex-wrap gap-2">
                    {[
                      { label: "5 stars", value: 5 },
                      { label: "4+ stars", value: 4 },
                      { label: "3+ stars", value: 3 },
                    ].map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          setMinRating((prev) => (prev === opt.value ? 0 : opt.value))
                        }
                        className={`px-4 py-2 rounded-lg text-[13px] font-medium border cursor-pointer ${
                          minRating === opt.value
                            ? "bg-orange-50 border-orange-300 text-orange-700"
                            : "bg-white border-gray-200 text-gray-600"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}

                {allFilterTab === "Facilities" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {allFacilities.map((f) => (
                      <label
                        key={f}
                        className="flex items-center gap-2 px-3 py-2 border border-gray-200 rounded-lg cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={selectedFacilities.includes(f)}
                          onChange={() =>
                            setSelectedFacilities((prev) =>
                              prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]
                            )
                          }
                          className="accent-[#FF6E04]"
                        />
                        <span className="text-xs font-medium text-gray-700">{f}</span>
                      </label>
                    ))}
                  </div>
                )}

                {allFilterTab === "Courses" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {allCourses.map((c) => (
                      <label
                        key={c}
                        className="flex items-center gap-2 px-3 py-2 border border-gray-200 rounded-lg cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={selectedCourses.includes(c)}
                          onChange={() =>
                            setSelectedCourses((prev) =>
                              prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]
                            )
                          }
                          className="accent-[#FF6E04]"
                        />
                        <span className="text-xs font-medium text-gray-700">{c}</span>
                      </label>
                    ))}
                  </div>
                )}

                {allFilterTab === servicesLabel && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {allServices.map((s) => (
                      <label
                        key={s}
                        className="flex items-center gap-2 px-3 py-2 border border-gray-200 rounded-lg cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={selectedServices.includes(s)}
                          onChange={() =>
                            setSelectedServices((prev) =>
                              prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]
                            )
                          }
                          className="accent-[#FF6E04]"
                        />
                        <span className="text-xs font-medium text-gray-700">{s}</span>
                      </label>
                    ))}
                  </div>
                )}

                {allFilterTab === "Payment Mode" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {allPayments.map((p) => (
                      <label
                        key={p}
                        className="flex items-center gap-2 px-3 py-2 border border-gray-200 rounded-lg cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={selectedPayments.includes(p)}
                          onChange={() =>
                            setSelectedPayments((prev) =>
                              prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]
                            )
                          }
                          className="accent-[#FF6E04]"
                        />
                        <span className="text-xs font-medium text-gray-700">{p}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              <div className="border-t border-gray-100 px-6 py-3 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-4 py-2 text-xs font-semibold border border-gray-300 rounded-lg text-gray-600 cursor-pointer"
                >
                  Clear All
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (isServerMode) {
                      pushServerFilters({
                        facilities: selectedFacilities,
                        services: selectedServices,
                        courses: selectedCourses,
                        paymentModes: selectedPayments,
                        verifiedOnly,
                        page: 1,
                      });
                    }
                    setAllFiltersOpen(false);
                  }}
                  className="px-5 py-2 text-xs font-semibold bg-[#FF6E04] text-white rounded-lg cursor-pointer"
                >
                  Apply
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Sort Sheet */}
      {mobileSortOpen && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end md:hidden">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs" onClick={() => setMobileSortOpen(false)} />
          <div className="relative bg-white rounded-t-2xl p-5 shadow-2xl z-10">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-3">
              <h4 className="text-base font-bold text-gray-900">Sort By</h4>
              <button
                type="button"
                onClick={() => setMobileSortOpen(false)}
                className="w-7 h-7 flex items-center justify-center rounded-full bg-gray-100 text-gray-600"
              >
                ✕
              </button>
            </div>
            <div className="space-y-1">
              {[
                { label: "Top Rated (4+ Stars)", value: 4 },
                { label: "5 Stars Only", value: 5 },
                { label: "All Ratings", value: 0 },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setMinRating(opt.value);
                    setMobileSortOpen(false);
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-orange-50 hover:text-orange-600 text-sm font-medium text-gray-700"
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Filter Drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-[80] flex flex-col justify-end md:hidden">
          <div className="fixed inset-0 bg-black/45" onClick={() => setMobileFilterOpen(false)} />
          <div className="relative bg-white rounded-t-2xl p-5 z-10 space-y-4 max-h-[75vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b">
              <h3 className="text-base font-bold text-gray-900">Filter Listings</h3>
              <button type="button" onClick={() => setMobileFilterOpen(false)}>
                ✕
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <label className="flex items-center justify-between py-2 border-b border-gray-100">
                <span className="font-semibold text-gray-800">AG Verified Only</span>
                <input
                  type="checkbox"
                  checked={verifiedOnly}
                  onChange={(e) => setVerifiedOnly(e.target.checked)}
                  className="accent-[#FF6E04] w-4 h-4"
                />
              </label>

              <div>
                <p className="font-semibold text-gray-800 mb-1.5">Minimum Rating</p>
                <div className="flex gap-2">
                  {[0, 3, 4, 5].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setMinRating(r)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                        minRating === r
                          ? "bg-[#FF6E04] text-white border-[#FF6E04]"
                          : "bg-gray-50 border-gray-200 text-gray-700"
                      }`}
                    >
                      {r === 0 ? "All" : `${r}+ ★`}
                    </button>
                  ))}
                </div>
              </div>

              {allCourses.length > 0 && (
                <div>
                  <p className="font-semibold text-gray-800 mb-1.5">Courses</p>
                  <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
                    {allCourses.map((c) => {
                      const active = selectedCourses.includes(c);
                      return (
                        <button
                          key={c}
                          type="button"
                          onClick={() =>
                            setSelectedCourses((prev) =>
                              prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]
                            )
                          }
                          className={`px-2.5 py-1 rounded-full text-xs border ${
                            active
                              ? "bg-[#FF6E04] text-white border-[#FF6E04]"
                              : "bg-gray-50 border-gray-200 text-gray-700"
                          }`}
                        >
                          {c}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {allFacilities.length > 0 && (
                <div>
                  <p className="font-semibold text-gray-800 mb-1.5">Facilities</p>
                  <div className="flex flex-wrap gap-1.5">
                    {allFacilities.map((f) => {
                      const active = selectedFacilities.includes(f);
                      return (
                        <button
                          key={f}
                          type="button"
                          onClick={() =>
                            setSelectedFacilities((prev) =>
                              prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]
                            )
                          }
                          className={`px-2.5 py-1 rounded-full text-xs border ${
                            active
                              ? "bg-[#FF6E04] text-white border-[#FF6E04]"
                              : "bg-gray-50 border-gray-200 text-gray-700"
                          }`}
                        >
                          {f}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={resetFilters}
                className="flex-1 py-2.5 border border-gray-300 rounded-xl text-xs font-bold text-gray-700"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => {
                  if (isServerMode) {
                    pushServerFilters({
                      facilities: selectedFacilities,
                      services: selectedServices,
                      courses: selectedCourses,
                      paymentModes: selectedPayments,
                      verifiedOnly,
                      page: 1,
                    });
                  }
                  setMobileFilterOpen(false);
                }}
                className="flex-1 py-2.5 bg-[#FF6E04] rounded-xl text-xs font-bold text-white"
              >
                Show {totalDisplayCount.toLocaleString("en-IN")} Results
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
