"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Pagination } from "swiper/modules";
import "swiper/css";
import "swiper/css/pagination";
import {
  MapPin,
  BedDouble,
  Bath,
  Building2,
  Tag,
  Package,
  ChevronRight,
} from "lucide-react";
import { useAuth } from "@/providers/AuthProvider";
import {
  BusinessListing,
  Category,
  MarketplaceListing,
  PropertyListing,
} from "@/types";
import { slugController } from "@/controllers/slug.controller";
import { useCanonicalCategoryMap } from "@/hooks/useCanonicalCategoryMap";
import { formatCurrency } from "@/utils/formatters";
import { resolveMediaUrl } from "@/config/env";
import { catalogService } from "@/services/catalog.service";
import { CategoryVisual } from "@/components/common/CategoryVisual";

/* ─── AE View More Dashed Grid SVG ─── */
const VIEW_MORE_SVG = `
  <svg width="65" height="65" viewBox="0 0 65 65" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M38.0846 19.2544C37.6682 16.2187 33.5715 16.2027 31.2774 16.5396C27.2005 17.1384 26.6207 18.2177 27.5599 22.0615C27.798 23.0361 28.8721 26.816 28.295 27.5723C27.8104 28.2074 26.8139 27.8749 26.1545 27.7927C24.8343 27.6281 20.5302 26.8525 19.5783 27.0205C16.9023 27.4928 16.9461 32.6643 17.423 34.8719C18.3369 35.3585 21.9551 34.9538 23.0083 34.8663C23.752 34.8044 25.0694 34.5877 25.7175 34.6404C29.3965 34.9395 27.859 40.7549 27.5421 42.9873C27.4595 43.569 27.326 44.2046 27.3437 44.7923C27.9367 44.959 28.5597 45.0672 29.166 45.1738C30.7268 45.4481 33.1593 46.0447 33.8579 44.1143C33.9754 43.7767 34.0545 43.419 34.114 43.067C34.1809 42.7843 34.205 42.502 34.2264 42.2133C34.2633 41.9638 34.2821 41.7117 34.3049 41.4606C34.3849 41.0156 34.3829 40.5407 34.4393 40.0889V39.6315V38.6247C34.477 38.5068 34.4859 38.3838 34.5001 38.2613C34.41 33.7957 39.0063 34.0757 42.2771 34.3489C43.0624 34.4145 43.8826 34.586 44.6669 34.5001C46.1725 34.1297 45.7438 30.651 45.4157 29.6383C45.4223 29.5749 45.4163 29.5061 45.4157 29.4421C45.0246 28.9004 45.2497 28.573 45.7679 28.2888C46.1843 28.3173 46.3321 28.5055 46.5107 28.8465C47.0474 30.7277 47.6399 34.9011 45.0876 35.6278C44.2097 35.8778 43.3014 35.6617 42.4125 35.5917C40.953 35.4766 38.1614 35.3335 36.8759 35.9746C35.6022 36.6097 35.7368 38.1233 35.6988 39.3343C35.5541 43.9524 35.4142 47.5959 29.7047 46.5314L29.1172 46.4233C28.8997 46.3925 28.6823 46.341 28.4667 46.2982C28.1766 46.2367 27.888 46.169 27.599 46.1022C27.7448 46.3627 27.8802 46.5631 28.1234 46.7447C28.2348 46.8657 28.3447 47.0043 28.4667 47.1134L28.9558 47.3984C30.9364 48.5261 36.6813 48.7948 37.2428 45.933C37.3937 45.1645 37.3172 42.8714 37.291 42.0304C37.2476 40.632 37.1949 39.3166 37.1841 37.8994C37.1745 36.6424 38.8484 37.0721 39.629 37.1539C40.5935 37.2551 41.5535 37.365 42.5137 37.502C43.7092 37.6726 45.9045 38.2417 46.8842 37.2933C48.2108 36.0092 48.0433 32.4161 48.0737 30.6764C48.0552 30.5199 48.0204 30.3628 47.9918 30.2076C47.988 30.0437 47.9968 29.8799 47.9918 29.7157C47.9522 29.5771 47.9169 29.4404 47.8892 29.2989C47.8869 29.229 47.8884 29.1593 47.8892 29.0894C47.1228 26.9242 47.0244 26.6754 44.8863 25.3937C49.5127 25.4525 49.6612 32.0129 49.0672 35.2557C48.3591 39.1214 46.4528 39.3372 42.9843 38.822C41.536 38.6069 39.8463 38.522 38.4647 38.2613C38.3086 40.2034 38.5732 42.8292 38.5787 44.8527C38.5883 48.507 35.9696 49.4208 32.6866 49.4159C30.2256 49.4122 26.7493 48.6103 26.1941 45.7779C25.8244 43.8924 26.8352 40.494 26.8427 38.3003V38.2613C25.3085 38.5173 23.4932 38.7118 21.9419 38.8841C20.2008 39.0775 18.3613 39.3149 17.1481 37.752C15.8566 36.0884 15.8216 32.3986 16.0871 30.37C16.8385 24.6281 19.9825 25.6586 24.2248 26.2714C25.1956 26.4116 26.1709 26.5064 27.143 26.634C27.4441 24.9433 25.6363 21.4613 26.0363 19.0832C26.8203 14.4222 38.5047 13.3001 39.3378 18.9187C39.5345 20.245 39.0622 22.461 38.8079 23.8129C38.6922 24.4282 38.6101 26.3678 37.6043 26.0743C36.9251 25.4301 37.3527 24.7266 37.5186 23.9151C37.6918 23.0676 38.2615 19.986 38.0846 19.2544ZM18.3901 36.0331C18.127 35.9589 17.8686 35.8933 17.5986 35.8477C17.6826 36.0719 17.7655 36.2961 17.8587 36.5166C17.9368 36.6942 18.0423 36.9683 18.2107 37.0764L18.4751 37.364C19.7315 38.367 25.0305 37.1627 26.8427 37.0764C26.3999 35.357 24.8036 35.9158 23.5263 36.0377C21.8157 36.2008 20.0924 36.3177 18.3901 36.0331Z" fill="#212121" />
    <path d="M46.5099 28.8459C46.9742 28.8992 47.4413 28.9446 47.8885 29.0889C47.8877 29.1588 47.8862 29.2285 47.8885 29.2984C47.6399 29.3247 47.1976 29.3157 46.9887 29.4503L46.9671 29.4983C47.1069 29.723 47.749 29.682 47.991 29.7152C47.9961 29.8794 47.9872 30.0432 47.991 30.2071C47.8026 30.2192 47.3551 30.2157 47.2213 30.3677C47.2788 30.4587 47.9207 30.6066 48.0729 30.6758C48.0425 32.4156 48.21 36.0087 46.8834 37.2927C45.9037 38.2411 43.7084 37.672 42.5129 37.5015C41.5528 37.3645 40.5928 37.2546 39.6283 37.1534C38.8476 37.0715 37.1737 36.6419 37.1834 37.8989C37.1942 39.3161 37.2468 40.6315 37.2903 42.0298C37.3164 42.8709 37.3929 45.164 37.2421 45.9325C36.6805 48.7943 30.9356 48.5256 28.9551 47.3979C29.183 47.097 29.435 46.7957 29.7039 46.5308C35.4135 47.5954 35.5534 43.9519 35.6981 39.3338C35.736 38.1228 35.6015 36.6092 36.8751 35.9741C38.1607 35.333 40.9523 35.476 42.4117 35.5912C43.3006 35.6612 44.209 35.8773 45.0868 35.6273C47.6391 34.9006 47.0466 30.7272 46.5099 28.8459Z" fill="#FF6E04" />
    <circle cx="32.2185" cy="32.2735" r="29.8289" stroke="black" stroke-dasharray="2 2" />
    <circle cx="32.2184" cy="32.2737" r="31.5871" transform="rotate(-15 32.2184 32.2737)" stroke="black" stroke-dasharray="2 2" />
  </svg>
`;

/* ─── Popular Categories Section matching AE PopularCategory + Left Slide-Out AllCategoryPop ─── */
export function PopularCategoriesSection({ categories }: { categories: Category[] }) {
  const { city } = useAuth();
  const [maxItems, setMaxItems] = useState(17);
  const [showAllCategory, setShowAllCategory] = useState(false);
  const [drawerCategories, setDrawerCategories] = useState<Category[] | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const citySlug = (city || "Delhi").toLowerCase().replace(/\s+/g, "-");
  const { getCanonicalCategoryUrl } = useCanonicalCategoryMap(citySlug, "business");

  useEffect(() => {
    if (!showAllCategory || drawerCategories) return;
    let active = true;
    catalogService
      .getCategories("business")
      .then((list) => {
        if (!active || !Array.isArray(list) || list.length === 0) return;
        setDrawerCategories(list.filter((c) => !(c as any).parentId && !/test/i.test(c.name || "")));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [showAllCategory, drawerCategories]);

  useEffect(() => {
    const handleResize = () => {
      setMaxItems(window.innerWidth <= 768 ? 9 : 17);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowAllCategory(false);
    };
    if (showAllCategory) {
      document.addEventListener("keydown", onEsc);
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.removeEventListener("keydown", onEsc);
      document.body.style.overflow = "unset";
    };
  }, [showAllCategory]);

  const cleanTopCategories = categories.filter(
    (c) => !(c as any).parentId && !/test/i.test(c.name || "")
  );

  const visibleCategories = [...cleanTopCategories]
    .filter((c) => Boolean((c.iconSvg || "").trim() || (c.image || "").trim() || (c.iconPng || "").trim()))
    .sort((a, b) => {
      const aPop = (a as any).isPopular ? 1 : 0;
      const bPop = (b as any).isPopular ? 1 : 0;
      if (aPop !== bPop) return bPop - aPop;
      return (a.name || "").localeCompare(b.name || "");
    })
    .slice(0, maxItems);

  const filteredCategories = [...(drawerCategories || cleanTopCategories)]
    .filter((c) => c.name.toLowerCase().includes(searchTerm.toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <>
      <div className="grid grid-cols-3 min-[420px]:grid-cols-5 sm:grid-cols-6 lg:grid-cols-9 gap-2.5 sm:gap-3.5 md:gap-4 px-2 md:px-4 py-2 w-full">
        {visibleCategories.map((cat) => (
          <Link
            key={cat.id}
            href={getCanonicalCategoryUrl(cat.slug, citySlug)}
            className="flex flex-col items-center group"
          >
            <div className="flex flex-col items-center justify-center bg-white border border-gray-200/90 group-hover:border-[#FF6E04] w-full max-w-[132px] h-[96px] sm:h-[118px] lg:h-[126px] rounded-2xl px-1.5 sm:px-2 py-2 sm:py-2.5 shadow-xs group-hover:shadow-md transition-all">
              <div className="flex items-center justify-center h-11 w-11 sm:h-14 sm:w-14 lg:h-[60px] lg:w-[60px] shrink-0">
                <CategoryVisual
                  name={cat.name}
                  image={cat.image}
                  iconPng={cat.iconPng}
                  iconSvg={cat.iconSvg}
                  icon={cat.icon}
                  imgClassName="w-full h-full object-contain"
                  iconClassName="w-full h-full text-[#FF6E04] [&>svg]:max-w-full [&>svg]:max-h-full"
                  emojiClassName="text-4xl leading-none"
                />
              </div>
              <p className="mt-1.5 text-[11.5px] lg:text-[12.5px] leading-[1.18] text-center max-md:hidden w-full font-bold line-clamp-2 px-0.5 text-[#111827] group-hover:text-[#FF6E04] transition-colors">
                {cat.name}
              </p>
            </div>
            <p className="md:hidden text-[10.5px] leading-tight mt-1 text-center font-bold line-clamp-2 text-gray-800 w-full px-0.5">
              {cat.name}
            </p>
          </Link>
        ))}

        {/* View More Tile */}
        {visibleCategories.length > 0 && (
          <button
            type="button"
            className="cursor-pointer flex flex-col items-center group"
            onClick={() => setShowAllCategory(true)}
            key="view-more"
          >
            <div
              className="flex flex-col items-center justify-center w-full max-w-[132px] h-[96px] sm:h-[118px] lg:h-[126px] border border-gray-200/90 group-hover:border-[#FF6E04] rounded-2xl px-2 py-2.5 shadow-xs group-hover:shadow-md transition-all"
              style={{ backgroundColor: "#F6FFEA" }}
            >
              <div
                className="scale-90 sm:scale-100 -my-1 flex items-center justify-center"
                dangerouslySetInnerHTML={{ __html: VIEW_MORE_SVG }}
              />
              <p className="mt-1.5 text-[11.5px] lg:text-[12.5px] leading-[1.18] text-center max-md:hidden w-full font-bold text-[#111827]">
                View More
              </p>
            </div>
            <p className="md:hidden text-[10.5px] leading-tight mt-1 text-center font-bold text-gray-800">
              View More
            </p>
          </button>
        )}
      </div>

      {/* Exact AE Left Slide-In AllCategoryPop */}
      {showAllCategory && (
        <div
          className="fixed inset-0 backdrop-blur-xs bg-black/25 z-50 flex justify-start"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAllCategory(false);
          }}
        >
          <div className="bg-white h-full max-md:w-full md:w-[85%] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-white z-10 px-4 py-4 border-b md:px-10 border-gray-100 shadow-sm">
              <div className="flex items-center justify-between gap-4">
                <h2 className="md:text-xl max-md:text-sm font-bold text-gray-800 whitespace-nowrap">
                  All Categories
                </h2>

                <form
                  onSubmit={(e) => e.preventDefault()}
                  className="relative flex-1 max-w-sm"
                >
                  <input
                    placeholder="Search categories..."
                    className="rounded-full w-full md:h-10 max-md:h-9 bg-transparent py-2 pl-4 pr-12 outline-none border-2 border-gray-200 text-sm hover:border-gray-300 focus:ring-2 focus:ring-orange-200 focus:border-orange-300 transition-colors"
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                    <svg width="14" height="14" viewBox="0 0 20 20" fill="none">
                      <path
                        d="M19 19L14.7501 14.7425M17.1053 9.05263C17.1053 11.1883 16.2569 13.2365 14.7467 14.7467C13.2365 16.2569 11.1883 17.1053 9.05263 17.1053C6.91694 17.1053 4.86872 16.2569 3.35856 14.7467C1.8484 13.2365 1 11.1883 1 9.05263C1 6.91694 1.8484 4.86872 3.35856 3.35856C4.86872 1.8484 6.91694 1 9.05263 1C11.1883 1 13.2365 1.8484 14.7467 3.35856C16.2569 4.86872 17.1053 6.91694 17.1053 9.05263Z"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                </form>

                <button
                  type="button"
                  onClick={() => setShowAllCategory(false)}
                  className="p-2 hover:bg-gray-100 rounded-full transition-colors duration-200"
                  aria-label="Close"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M18 6L6 18M6 6L18 18"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              </div>
            </div>

            <div className="p-4 md:p-6">
              {searchTerm && (
                <p className="text-gray-600 mb-4 text-sm">
                  {filteredCategories.length} categories found for `{searchTerm}`
                </p>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-2">
                {filteredCategories.map((cat) => (
                  <Link
                    key={cat.id}
                    href={getCanonicalCategoryUrl(cat.slug, citySlug)}
                    onClick={() => setShowAllCategory(false)}
                  >
                    <div className="flex items-center justify-between max-w-60 gap-2 xl:gap-5 p-2 rounded-lg hover:bg-gray-50 transition-colors duration-200 hover:shadow-sm border border-gray-100 hover:border-gray-200 cursor-pointer">
                      <span className="text-gray-800 font-medium max-md:text-[13px] text-sm md:text-base truncate">
                        {cat.name}
                      </span>
                      <div className="flex-shrink-0 w-8 h-8 flex items-center justify-center">
                        <CategoryVisual
                          name={cat.name}
                          image={cat.image}
                          iconPng={cat.iconPng}
                          iconSvg={cat.iconSvg}
                          icon={cat.icon}
                          imgClassName="w-8 h-8 object-contain"
                          iconClassName="w-7 h-7 text-[#FF6E04]"
                          emojiClassName="text-lg leading-none"
                        />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/* ─── Popular Services matching AE CardB + CardS + CardD 1:1 ─── */
const HOME_SERVICES = [
  { title: "Domestic Services", imgSrc: "small1.webp", link: "/home-services" },
  { title: "Moving Service", imgSrc: "small2.webp", link: "/home-services" },
  { title: "Pest Control Service", imgSrc: "small3.webp", link: "/home-services" },
  { title: "AC Repair", imgSrc: "small4.webp", link: "/home-services" },
  { title: "Home Maintenance Services", imgSrc: "small5.webp", link: "/home-services" },
  { title: "Carpenter", imgSrc: "small6.webp", link: "/home-services" },
];

const FEATURE_CARDS = [
  {
    title: "Budget Hotel",
    desc: "Quick Quotes",
    img: "dets1.webp",
    link: "/hotel",
    color: "#6D5D89",
    buttonBgColor: "#F1EEF4",
  },
  {
    title: "Real Estate",
    desc: "Finest Agent",
    img: "dets2.webp",
    link: "/real-estate",
    color: "#E06C5E",
    buttonBgColor: "#FDF0ED",
  },
  {
    title: "Doctor & Hospital",
    desc: "Book an Appointment",
    img: "dets3.webp",
    link: "/hospital",
    color: "#00B5A1",
    buttonBgColor: "#E5F8F4",
  },
  {
    title: "Women Beauty",
    desc: "Parlour Service",
    img: "dets4.webp",
    link: "/salons",
    color: "#89573D",
    buttonBgColor: "#F3EFEC",
  },
  {
    title: "Car Rental",
    desc: "Best Dealers",
    img: "dets5.webp",
    link: "/bike-and-car-rental",
    color: "#0876FE",
    buttonBgColor: "#D5E7FE",
  },
];

export function PopularServicesSection() {
  const { city } = useAuth();
  const citySlug = (city || "Delhi").toLowerCase().replace(/\s+/g, "-");
  const { getCanonicalCategoryUrl } = useCanonicalCategoryMap(citySlug, "business");

  return (
    <div className="w-full flex flex-col gap-6 py-3 px-4">
      {/* Top Section: Balanced Promo Banner + 3x2 Service Cards Grid */}
      <div className="flex flex-col lg:flex-row lg:items-stretch gap-5">
        {/* CardB */}
        <div className="w-full lg:w-[430px] xl:w-[460px] shrink-0">
          <div
            style={{
              background:
                "linear-gradient(126.95deg, #1B2134 5.32%, #50629A 104.28%)",
            }}
            className="w-full h-48 sm:h-52 lg:h-full lg:min-h-[340px] overflow-hidden rounded-xl text-white relative shadow-sm flex items-center"
          >
            <div className="flex flex-col max-w-[200px] sm:max-w-[220px] pl-5 sm:pl-7 pr-2 gap-2 z-10 lg:-mt-6">
              <h3 className="text-sm sm:text-base lg:text-lg font-medium text-blue-100">
                Looking for?
              </h3>
              <h3 className="text-xl sm:text-2xl lg:text-[26px] font-bold leading-tight">
                Housekeeping services?
              </h3>

              <Link
                href={getCanonicalCategoryUrl("home-services", citySlug)}
                className="bg-white px-4 sm:px-5 w-fit text-xs sm:text-sm whitespace-nowrap py-2 mt-2 sm:mt-3 rounded-md text-[#1B2134] font-bold tracking-wide text-center shadow-sm hover:bg-[#FF6E04] hover:text-white transition-colors"
              >
                GET BEST DEALS
              </Link>
            </div>

            <img
              src="/assets/Png/popularService/bigImg.webp"
              alt="Housekeeping Services"
              width={320}
              height={340}
              loading="lazy"
              decoding="async"
              className="absolute right-0 bottom-0 h-[96%] w-auto max-w-[58%] sm:max-w-[62%] lg:max-w-[64%] object-contain object-bottom pointer-events-none select-none"
            />
          </div>
        </div>

        {/* Small Cards Grid — sleek proportional height */}
        <div className="w-full flex-1 min-w-0">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 md:gap-4 h-full">
            {HOME_SERVICES.map((item, index) => (
              <Link
                key={index}
                href={getCanonicalCategoryUrl(item.link.replace(/^\/+/, ""), citySlug)}
                className="group flex flex-col gap-1.5 transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div className="relative w-full aspect-[16/10] lg:aspect-auto lg:h-[155px] xl:h-[168px] overflow-hidden rounded-xl bg-gray-100 border border-gray-200/70">
                  <img
                    src={`/assets/Png/popularService/${item.imgSrc}`}
                    alt={item.title}
                    width={320}
                    height={200}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.04]"
                  />
                </div>
                <p className="px-0.5 text-[13px] md:text-sm font-semibold text-[#3B3B3B] group-hover:text-[#FF6E04] transition-colors truncate">
                  {item.title}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Section: Feature Cards Row — 5 equal columns, uncropped subjects */}
      <div className="pt-1">
        <div className="w-full flex md:grid md:grid-cols-5 overflow-x-auto md:overflow-visible bg-[#FEF5EF] md:bg-transparent py-3 px-2 md:px-0 rounded-xl hide-scroll gap-4">
          {FEATURE_CARDS.map((card, index) => (
            <div
              key={index}
              className="rounded-xl md:shadow-sm w-48 md:w-full flex-shrink-0 md:flex-shrink flex flex-col overflow-hidden border border-black/5"
            >
              <div
                style={{ backgroundColor: card.color }}
                className="text-white flex flex-col items-center pt-4 px-2 w-full flex-1"
              >
                <h4 className="font-bold text-sm md:text-[15px] leading-tight text-center">
                  {card.title}
                </h4>
                <p className="text-[11px] md:text-xs text-white/90 mt-1 text-center">
                  {card.desc}
                </p>
                <div className="mt-3 w-full h-32 md:h-36 flex items-end justify-center overflow-hidden">
                  <img
                    src={`/assets/Png/popularService/${card.img}`}
                    alt={card.title}
                    width={240}
                    height={144}
                    loading="lazy"
                    decoding="async"
                    className="max-h-full w-auto max-w-full object-contain object-bottom"
                  />
                </div>
              </div>

              <div
                style={{ backgroundColor: card.buttonBgColor }}
                className="py-3 text-xs text-center"
              >
                <Link
                  href={getCanonicalCategoryUrl(card.link.replace(/^\/+/, ""), citySlug)}
                  className="px-4 py-1.5 bg-white font-semibold rounded-md cursor-pointer hover:bg-gray-100 text-gray-900 shadow-2xs inline-block transition-colors"
                >
                  View Details
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─── Recent Business Card matching AE RecentBusinessCard 1:1 ─── */
function RecentBusinessCardAE({ data }: { data: BusinessListing }) {
  const [current, setCurrent] = useState(0);
  const images =
    data.images && data.images.length > 0
      ? data.images
      : data.logo
        ? [data.logo]
        : [];
  const catName =
    typeof data.category === "object" ? data.category.name : String(data.category);

  return (
    <Link
      href={slugController.getBusinessUrl(data.slug)}
      className="flex flex-col bg-white rounded-sm overflow-hidden border h-60 border-gray-100 flex-shrink-0 w-[calc(20%-13px)] max-md:min-w-[160px] max-md:w-[160px] hover:opacity-90 transition-opacity"
    >
      <div className="relative w-full h-[130px] max-md:h-[140px] bg-gray-100 overflow-hidden group">
        {images.length > 0 ? (
          <>
            <img
              src={resolveMediaUrl(images[current], "/assets/Png/recentBusiness/businessImg1.png")}
              alt={data.businessName}
              width={260}
              height={130}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover transition-all duration-300"
            />
            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setCurrent((p) => (p === 0 ? images.length - 1 : p - 1));
                  }}
                  className="absolute left-1 top-1/2 -translate-y-1/2 bg-black/40 hover:bg-black/60 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M15 18l-6-6 6-6" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setCurrent((p) => (p === images.length - 1 ? 0 : p + 1));
                  }}
                  className="absolute right-1 top-1/2 -translate-y-1/2 bg-black/40 hover:bg-black/60 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M9 18l6-6-6-6" />
                  </svg>
                </button>
              </>
            )}
          </>
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gray-50">
            <span className="text-gray-300 text-[10px]">No image</span>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-1 p-3">
        <span className="text-[12px] font-semibold text-orange-500 line-clamp-1">
          {catName || "General"}
        </span>
        <h3 className="text-md font-semibold text-[#212121] line-clamp-1 leading-snug">
          {data.businessName}
        </h3>
        <div className="flex items-start gap-0.5">
          <MapPin size={14} className="text-gray-800 mt-0.5 flex-shrink-0" />
          <p className="text-xs text-gray-800 line-clamp-2 leading-snug">
            {data.businessAddress}
          </p>
        </div>
      </div>
    </Link>
  );
}

/* ─── Recent Property Card matching AE RecentPropertyCard 1:1 ─── */
function labelOf(val: unknown): string {
  if (!val) return "";
  if (typeof val === "object") {
    const obj = val as Record<string, unknown>;
    return String(obj.name || obj.title || obj.label || "");
  }
  return String(val);
}

function RecentPropertyCardAE({ data }: { data: PropertyListing }) {
  const images = data.images && data.images.length > 0 ? data.images : [];
  const formattedPrice = data.price
    ? `${formatCurrency(data.price, "₹")}`
    : "Price on Request";
  const badgeLabel = labelOf(data.propertySubType) || labelOf(data.category) || "Property";
  const cityLabel = labelOf(data.city);

  return (
    <Link
      href={slugController.getPropertyUrl(data.slug)}
      className="flex flex-col bg-white rounded-lg overflow-hidden border border-emerald-100/80 shadow-sm hover:shadow-md hover:border-emerald-300 transition-all flex-shrink-0 w-[calc(20%-13px)] max-md:min-w-[170px] max-md:w-[170px] group"
    >
      <div className="relative w-full h-[135px] max-md:h-[125px] bg-zinc-900 overflow-hidden">
        {images.length > 0 ? (
          <img
            src={resolveMediaUrl(images[0], "/assets/bannerImg.png")}
            alt={data.title}
            width={260}
            height={135}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-zinc-100 text-zinc-400">
            <Building2 size={24} />
            <span className="text-[10px] mt-1">No Image</span>
          </div>
        )}
        <span className="absolute top-2 left-2 px-2 py-0.5 text-[10px] font-bold bg-emerald-600 text-white rounded-md shadow-sm uppercase tracking-wider">
          {badgeLabel}
        </span>
      </div>

      <div className="flex flex-col gap-1 p-3 flex-1 justify-between">
        <div>
          <div className="text-xs font-bold text-emerald-600 line-clamp-1">
            {formattedPrice}
          </div>
          <h3 className="text-xs font-semibold text-zinc-800 line-clamp-1 mt-0.5 group-hover:text-emerald-600 transition-colors">
            {data.title}
          </h3>
        </div>

        <div>
          {(data.bedrooms || data.bathrooms) && (
            <div className="flex items-center gap-2 text-[10px] text-zinc-500 my-1 font-medium">
              {data.bedrooms && (
                <span className="flex items-center gap-0.5">
                  <BedDouble size={11} className="text-emerald-500" />
                  {data.bedrooms} Bed
                </span>
              )}
              {data.bathrooms && (
                <span className="flex items-center gap-0.5">
                  <Bath size={11} className="text-emerald-500" />
                  {data.bathrooms} Bath
                </span>
              )}
            </div>
          )}

          <div className="flex items-center gap-1 text-[11px] text-zinc-500">
            <MapPin size={12} className="text-emerald-500 flex-shrink-0" />
            <span className="line-clamp-1">{cityLabel}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}

/* ─── Recent Marketplace Card matching AE RecentMarketplaceCard 1:1 ─── */
function RecentMarketplaceCardAE({ data }: { data: MarketplaceListing }) {
  const images = data.images && data.images.length > 0 ? data.images : [];
  const formattedPrice =
    data.price && data.price > 0
      ? formatCurrency(data.price, "₹")
      : "Enquire for Price";
  const catLabel = labelOf(data.category);
  const cityLabel = labelOf(data.city);

  return (
    <Link
      href={slugController.getMarketplaceUrl(data.slug)}
      className="flex flex-col bg-white rounded-lg overflow-hidden border border-indigo-100/80 shadow-sm hover:shadow-md hover:border-indigo-300 transition-all flex-shrink-0 w-[calc(20%-13px)] max-md:min-w-[170px] max-md:w-[170px] group"
    >
      <div className="relative w-full h-[135px] max-md:h-[125px] bg-zinc-900 overflow-hidden">
        {images.length > 0 ? (
          <img
            src={resolveMediaUrl(images[0], "/assets/marketPlace.png")}
            alt={data.title}
            width={260}
            height={135}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-zinc-100 text-zinc-400">
            <Package size={24} />
            <span className="text-[10px] mt-1">No Image</span>
          </div>
        )}
        <span className="absolute top-2 left-2 px-2 py-0.5 text-[10px] font-bold bg-indigo-600 text-white rounded-md shadow-sm uppercase tracking-wider">
          {data.condition || catLabel || "Item"}
        </span>
      </div>

      <div className="flex flex-col gap-1 p-3 flex-1 justify-between">
        <div>
          <div className="text-xs font-bold text-indigo-600 line-clamp-1">
            {formattedPrice}
          </div>
          <h3 className="text-xs font-semibold text-zinc-800 line-clamp-1 mt-0.5 group-hover:text-indigo-600 transition-colors">
            {data.title}
          </h3>
        </div>

        <div>
          <div className="flex items-center gap-1 text-[10px] text-zinc-500 my-0.5">
            <Tag size={10} className="text-indigo-500" />
            <span className="line-clamp-1 font-medium">{catLabel}</span>
          </div>
          <div className="flex items-center gap-1 text-[11px] text-zinc-500">
            <MapPin size={12} className="text-indigo-500 flex-shrink-0" />
            <span className="line-clamp-1">{cityLabel}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}

/* ─── Recent Listings Containers matching AE pages/index.js ─── */
export function RecentShowcaseSections({
  businesses,
  properties,
  marketplaceItems,
}: {
  businesses: BusinessListing[];
  properties: PropertyListing[];
  marketplaceItems: MarketplaceListing[];
}) {
  return (
    <div className="mt-4">
      {/* Recent Listings (Business) */}
      <div className="flex flex-col w-full mb-6">
        <div className="flex items-center justify-between px-5 max-md:px-2 mb-3">
          <h2 className="text-xl max-md:text-lg font-semibold text-[#212121]">
            Recent Listings
          </h2>
        </div>

        <div className="flex gap-3 px-5 max-md:px-2 max-md:overflow-x-scroll max-md:pb-2 hide-scroll">
          {businesses.slice(0, 5).map((item) => (
            <RecentBusinessCardAE key={item.id} data={item} />
          ))}
        </div>
      </div>

      {/* Recent Properties Section */}
      {properties.length > 0 && (
        <div className="flex flex-col w-full mb-6">
          <div className="flex items-center justify-between px-5 max-md:px-2 mb-3">
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-5 bg-emerald-600 rounded-full" />
              <h2 className="text-xl max-md:text-lg font-semibold text-[#212121]">
                Recent Properties
              </h2>
            </div>
            <Link
              href="/properties"
              className="text-xs sm:text-sm font-semibold text-emerald-600 hover:text-emerald-700 transition-colors flex items-center gap-1"
            >
              View All Properties
              <ChevronRight size={16} />
            </Link>
          </div>

          <div className="flex gap-3 px-5 max-md:px-2 max-md:overflow-x-scroll max-md:pb-2 hide-scroll">
            {properties.slice(0, 5).map((item) => (
              <RecentPropertyCardAE key={item.id} data={item} />
            ))}
          </div>
        </div>
      )}

      {/* Recent Marketplace Section */}
      {marketplaceItems.length > 0 && (
        <div className="flex flex-col w-full mb-6">
          <div className="flex items-center justify-between px-5 max-md:px-2 mb-3">
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-5 bg-indigo-600 rounded-full" />
              <h2 className="text-xl max-md:text-lg font-semibold text-[#212121]">
                Recent Marketplace Products
              </h2>
            </div>
            <Link
              href="/marketplace"
              className="text-xs sm:text-sm font-semibold text-indigo-600 hover:text-indigo-700 transition-colors flex items-center gap-1"
            >
              Explore Marketplace
              <ChevronRight size={16} />
            </Link>
          </div>

          <div className="flex gap-3 px-5 max-md:px-2 max-md:overflow-x-scroll max-md:pb-2 hide-scroll">
            {marketplaceItems.slice(0, 5).map((item) => (
              <RecentMarketplaceCardAE key={item.id} data={item} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Property Showcase matching AE PropertyShowcase/index.js 1:1 ─── */
const PROPERTY_TYPES = [
  {
    title: "Apartments",
    slug: "apartments",
    image:
      "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=400&h=300&fit=crop&q=80",
    count: "120+",
  },
  {
    title: "Villas",
    slug: "villas",
    image:
      "https://images.unsplash.com/photo-1613490493576-7fde63acd811?w=400&h=300&fit=crop&q=80",
    count: "85+",
  },
  {
    title: "Townhouses",
    slug: "townhouses",
    image:
      "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=400&h=300&fit=crop&q=80",
    count: "60+",
  },
  {
    title: "Penthouses",
    slug: "penthouses",
    image:
      "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=400&h=300&fit=crop&q=80",
    count: "30+",
  },
  {
    title: "Studios",
    slug: "studios",
    image:
      "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=400&h=300&fit=crop&q=80",
    count: "95+",
  },
  {
    title: "Commercial",
    slug: "commercial",
    image:
      "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=400&h=300&fit=crop&q=80",
    count: "45+",
  },
];

const PURPOSES = [
  {
    label: "Buy",
    value: "For Sale",
    desc: "Find your dream home",
    color: "#1a6340",
    bg: "#ecfdf5",
  },
  {
    label: "Rent",
    value: "For Rent",
    desc: "Flexible living options",
    color: "#1e40af",
    bg: "#eff6ff",
  },
  {
    label: "Lease",
    value: "For Lease",
    desc: "Long-term agreements",
    color: "#92400e",
    bg: "#fffbeb",
  },
];

export function PropertyShowcaseSection() {
  const { city } = useAuth();
  const citySlug = (city || "Delhi").toLowerCase().replace(/\s+/g, "-");

  return (
    <section className="w-full py-8 px-4">
      <div className="flex items-end justify-between mb-5">
        <div>
          <h3 className="text-xl font-semibold text-[#212121]">
            Find Properties in India
          </h3>
          <p className="text-sm text-gray-500 mt-0.5">
            Apartments, villas, and commercial spaces across top Indian cities
          </p>
        </div>
        <Link
          href="/properties"
          className="text-sm font-medium text-[#FF6E04] hover:underline whitespace-nowrap hidden md:block"
        >
          View all →
        </Link>
      </div>

      {/* Purpose Tabs */}
      <div className="flex gap-3 mb-6 overflow-x-auto hide-scroll pb-1">
        {PURPOSES.map((p) => (
          <Link
            key={p.value}
            href={`/properties?purpose=${encodeURIComponent(p.value)}&city=${citySlug}`}
            className="flex items-center gap-3 px-5 py-3 rounded-lg border border-gray-100 hover:border-gray-200 transition-all min-w-fit"
            style={{ backgroundColor: p.bg }}
          >
            <div>
              <p className="text-sm font-semibold" style={{ color: p.color }}>
                {p.label}
              </p>
              <p className="text-[11px] text-gray-500">{p.desc}</p>
            </div>
          </Link>
        ))}
      </div>

      {/* Property Type Cards — Exact AE 6-col grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {PROPERTY_TYPES.map((type) => (
          <Link
            key={type.slug}
            href={`/properties?subType=${encodeURIComponent(type.title)}&city=${citySlug}`}
            className="group relative rounded-xl overflow-hidden aspect-[4/3] bg-gray-100"
          >
            <img
              src={type.image}
              alt={type.title}
              width={400}
              height={300}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-3">
              <p
                className="text-white text-sm font-semibold leading-tight"
                style={{ textShadow: "0 1px 2px rgba(0,0,0,0.5)" }}
              >
                {type.title}
              </p>
              <p className="text-white/70 text-[11px] mt-0.5">
                {type.count} Listings
              </p>
            </div>
          </Link>
        ))}
      </div>

      <div className="mt-4 text-center md:hidden">
        <Link
          href="/properties"
          className="text-sm font-medium text-[#FF6E04] hover:underline"
        >
          View all properties →
        </Link>
      </div>
    </section>
  );
}

/* ─── Customers Section matching AE Customers/index.js 1:1 ─── */
const TESTIMONIALS = [
  {
    name: "Ashwini Rajput",
    text: "Best website for business promotion. We can promote our video, photo, google map and about ourselves also & best part is there's no ads in our landing page. Best classified website for business.",
  },
  {
    name: "Rohit Sharma",
    text: "I love how smooth the experience is. No ads and easy promotion tools helped me grow my business reach significantly across Delhi NCR.",
  },
  {
    name: "Sneha Kapoor",
    text: "Perfect place to showcase your services. The ad-free experience makes it stand out from others. Highly recommended!",
  },
  {
    name: "Arjun Mehta",
    text: "It's one of the cleanest classified platforms I've used. Promoting photos, videos, and maps without hassle is amazing.",
  },
];

export function CustomersSection() {
  return (
    <div className="bg-[#FFFBF8] lg:h-[400px] w-full lg:my-10 max-md:pb-7 h-full relative flex flex-col lg:items-center lg:gap-5 lg:justify-center">
      <img
        src="/assets/Png/customer-img/left-design.png"
        alt=""
        width={192}
        height={112}
        loading="lazy"
        decoding="async"
        className="absolute h-28 w-48 top-0 left-0 max-md:w-14 max-md:h-10 object-contain pointer-events-none"
      />
      <img
        src="/assets/Png/customer-img/left-dots.png"
        alt=""
        width={60}
        height={16}
        loading="lazy"
        decoding="async"
        className="absolute h-4 w-15 bottom-15 max-md:scale-75 left-10 object-contain pointer-events-none"
      />
      <img
        src="/assets/Png/customer-img/circle.png"
        alt=""
        width={20}
        height={20}
        loading="lazy"
        decoding="async"
        className="absolute h-5 w-5 bottom-5 max-md:bottom-24 max-md:scale-50 right-10 md:right-20 object-contain pointer-events-none"
      />
      <img
        src="/assets/Png/customer-img/right-dots.png"
        alt=""
        width={20}
        height={64}
        loading="lazy"
        decoding="async"
        className="absolute h-16 w-5 top-10 right-20 max-md:scale-60 max-md:bottom-20 max-md:top-2 max-md:right-2 object-contain pointer-events-none"
      />

      {/* Heading */}
      <div className="max-md:mt-10">
        <h3 className="uppercase font-bold text-[#323232] md:hidden text-center">
          Testimonial
        </h3>
        <h3 className="text-[#FF6E04] font-bold text-[2.5rem] max-md:text-lg w-full text-center capitalize">
          Customers say about our services
        </h3>
      </div>

      {/* Exact AE lg:w-[980px] lg:h-52 dark card w/ overlapping girl image */}
      <div className="lg:w-[980px] max-md:w-full lg:h-52 flex lg:p-3 max-md:bottom-7 lg:bottom-2 relative max-md:flex-col max-md:items-center">
        <div className="lg:w-[25%] px-7 relative max-md:scale-50 z-30">
          <img
            src="/assets/Png/customer-img/girl.webp"
            alt="Happy AddressGuru India customer"
            width={208}
            height={192}
            loading="lazy"
            decoding="async"
            className="lg:absolute h-48 w-52 object-cover lg:left-0 max-md:border-6 z-40 max-md:border-white max-md:rounded-2xl"
          />
        </div>

        <div className="lg:w-[75%] max-md:max-w-[90%] max-md:mx-auto max-md:bottom-20 relative lg:right-5 lg:top-1">
          <div className="bg-[#323232] w-full h-full rounded-2xl text-center max-md:pt-10 max-md:pb-5 text-white flex flex-col items-center gap-2 px-10 capitalize relative overflow-hidden">
            <Swiper
              modules={[Autoplay, Pagination]}
              autoplay={{ delay: 2500 }}
              loop
              pagination={{
                el: ".custom-dots",
                clickable: true,
              }}
              className="w-full h-full"
            >
              {TESTIMONIALS.map((item, index) => (
                <SwiperSlide key={index}>
                  <span className="right-0 pb-3 md:mt-5 absolute">
                    <svg width="74" height="12" viewBox="0 0 74 12" fill="none">
                      <path d="M5.89555 0L7.70653 3.65239L11.7911 4.22129L8.8255 7.04668L9.5392 11.0503L5.89555 9.14511L2.25345 11.0542L2.96715 7.0505L0 4.22129L4.08458 3.65239L5.89555 0Z" fill="white" />
                      <path d="M36.8477 0L38.6587 3.65239L42.7433 4.22129L39.7777 7.04668L40.4913 11.0503L36.8477 9.14511L33.2056 11.0542L33.9193 7.0505L30.9521 4.22129L35.0367 3.65239L36.8477 0Z" fill="white" />
                      <path d="M21.3711 0L23.1821 3.65239L27.2667 4.22129L24.3011 7.04668L25.0148 11.0503L21.3711 9.14511L17.729 11.0542L18.4427 7.0505L15.4756 4.22129L19.5602 3.65239L21.3711 0Z" fill="white" />
                      <path d="M52.3233 0L54.1343 3.65239L58.2188 4.22129L55.2532 7.04668L55.9669 11.0503L52.3233 9.14511L48.6812 11.0542L49.3949 7.0505L46.4277 4.22129L50.5123 3.65239L52.3233 0Z" fill="white" />
                      <path d="M67.7989 0L69.6098 3.65239L73.6944 4.22129L70.7288 7.04668L71.4425 11.0503L67.7989 9.14511L64.1568 11.0542L64.8705 7.0505L61.9033 4.22129L65.9879 3.65239L67.7989 0Z" fill="white" />
                    </svg>
                  </span>
                  <div className="flex flex-col items-center gap-2 h-full justify-center py-4">
                    <p className="text-sm leading-relaxed max-md:mt-4 max-md:text-[11px]">
                      {item.text}
                    </p>
                    <h3 className="font-semibold text-lg mt-2 max-md:text-[15px]">
                      {item.name}
                    </h3>
                  </div>
                </SwiperSlide>
              ))}
            </Swiper>

            <div className="absolute right-6 bottom-3 max-w-17 bg-[#C8C8C84D]/30 p-2 rounded-full">
              <div className="custom-dots flex gap-2 rounded-full z-50" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── BannerLast matching AE BannerLast/index.js 1:1 ─── */
export function LastBannerSection() {
  return (
    <div className="w-full bg-[#FF6E04] h-auto max-md:hidden relative flex-col items-center flex overflow-hidden">
      <img
        src="/assets/Png/last-banner/design.webp"
        alt="decorative pattern"
        width={600}
        height={500}
        loading="lazy"
        decoding="async"
        className="w-[50%] opacity-5 h-full left-0 absolute z-10 object-cover pointer-events-none"
      />
      <img
        src="/assets/Png/last-banner/design.webp"
        alt="decorative pattern"
        width={600}
        height={500}
        loading="lazy"
        decoding="async"
        className="w-[50%] opacity-5 right-0 h-full absolute z-10 object-cover pointer-events-none"
      />

      <h3 className="capitalize text-white font-bold text-4xl mt-12 relative z-20">
        Your City in Your Pocket
      </h3>

      <div className="flex px-2 gap-4 h-13 my-5 w-sm relative z-20 justify-center">
        <a href="#play-store" className="w-[48%] h-12 cursor-pointer">
          <img
            src="/assets/Png/last-banner/play-store.webp"
            alt="Get it on Google Play"
            width={180}
            height={48}
            loading="lazy"
            decoding="async"
            className="w-full h-12 object-contain"
          />
        </a>
        <a href="#app-store" className="w-[48%] h-12 cursor-pointer">
          <img
            src="/assets/Png/last-banner/app-store.webp"
            alt="Download on the App Store"
            width={180}
            height={48}
            loading="lazy"
            decoding="async"
            className="w-full h-12 object-contain"
          />
        </a>
      </div>

      <div className="flex relative z-20">
        <img
          src="/assets/Png/last-banner/phone-img.webp"
          alt="AddressGuru India Mobile App"
          width={600}
          height={340}
          loading="lazy"
          decoding="async"
          className="w-full h-full max-h-[340px] object-contain"
        />
      </div>

      <img
        src="/assets/Png/last-banner/right-corner.png"
        alt="decorative corner graphic"
        width={240}
        height={280}
        loading="lazy"
        decoding="async"
        className="w-60 absolute right-0 bottom-0 h-70 z-20 object-contain pointer-events-none"
      />
    </div>
  );
}
