"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Briefcase,
  Building2,
  ShoppingBag,
  ChevronLeft,
} from "lucide-react";
import { useAuth } from "@/providers/AuthProvider";
import { SearchBar } from "./SearchBar";
import { Sidebar } from "./Sidebar";
import { MobileCities } from "./MobileCities";

export function DetailMobileHeader({
  onShareClick,
  hideShare = false,
}: {
  onShareClick?: () => void;
  hideShare?: boolean;
}) {
  const router = useRouter();

  const handleShare = async () => {
    if (onShareClick) {
      onShareClick();
      return;
    }
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: typeof document !== "undefined" ? document.title : "AddressGuru India",
          url: window.location.href,
        });
      } catch {
        // user dismissed share sheet
      }
    }
  };

  return (
    <header className="sticky top-0 z-40 h-[60px] w-full flex items-center justify-between px-4 bg-white shadow-sm md:hidden">
      <button type="button" onClick={() => router.back()} className="p-1" aria-label="Go Back">
        <ChevronLeft className="w-6 h-6 text-[#FF6E04]" />
      </button>

      <Link href="/">
        <img
          src="/assets/addressguru_logo.png"
          alt="AddressGuru India"
          className="h-[36px] w-[120px] object-contain"
        />
      </Link>

      {!hideShare ? (
        <button
          type="button"
          onClick={handleShare}
          className="text-sm font-semibold text-orange-600 border border-orange-500 px-3 py-1 rounded-lg"
        >
          Share
        </button>
      ) : (
        <div className="w-12" />
      )}
    </header>
  );
}

/**
 * Exact 1:1 AE `layout/header/index.js`:
 * - Logged out: shows `post free ads +` and blue `LOGIN` button
 * - Logged in: shows `post free ads +` and ONLY the orange `Dashboard` button
 */
export function WebsiteHeader({ hideOnMobile = false }: { hideOnMobile?: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAuthenticated, city, openLoginModal } = useAuth();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [mobileCityOpen, setMobileCityOpen] = useState(false);
  const [scrolledPastHero, setScrolledPastHero] = useState(false);

  const isHomePage = pathname === "/";

  useEffect(() => {
    if (!isHomePage) {
      setScrolledPastHero(true);
      return;
    }
    const onScroll = () => {
      setScrolledPastHero(window.scrollY > 210);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [isHomePage]);

  const showInlineSearchBar = !isHomePage || scrolledPastHero;

  const handlePostAd = () => {
    if (isAuthenticated && user) {
      router.push("/dashboard/listing-forms");
    } else {
      openLoginModal("/dashboard/listing-forms");
    }
  };

  return (
    <>
      <header
        className={`${
          hideOnMobile ? "hidden md:flex" : "flex"
        } sticky top-0 w-full xl:w-[80%] mx-auto z-50 bg-white/95 backdrop-blur-xs shadow-sm max-md:shadow-none transition-shadow duration-300`}
      >
        <div className="w-full h-[70px] flex items-center justify-between md:px-4 pl-4 pr-3 relative">
        {/* Left Section: Hamburger + Desktop Logo + SearchBar */}
        <div className="flex items-center gap-4 flex-1 min-w-0">
          {sidebarOpen ? (
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="cursor-pointer flex items-center justify-center flex-shrink-0 text-orange-600"
              aria-label="Close Navigation Menu"
            >
              <svg
                className="h-[20px] w-[23.33px]"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M18 6L6 18M6 6L18 18"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="cursor-pointer flex items-center justify-center flex-shrink-0"
              aria-label="Open Navigation Menu"
            >
              <img
                src="/assets/navLogo.png"
                alt="Menu"
                className="h-[16px] w-[23.33px] object-contain"
              />
            </button>
          )}

          <Link href="/" className="flex-shrink-0 max-md:hidden">
            <img
              src="/assets/addressguru_logo.png"
              alt="AddressGuru India"
              className="h-[40px] w-[150px] object-contain"
            />
          </Link>

          <div
            className={`flex-1 max-w-[380px] min-w-[180px] max-md:hidden z-[100] transition-all duration-300 ease-out ${
              showInlineSearchBar
                ? "opacity-100 translate-y-0 scale-100 pointer-events-auto"
                : "opacity-0 -translate-y-2 scale-95 pointer-events-none"
            }`}
          >
            <SearchBar variant="header" />
          </div>
        </div>

        {/* Mobile Logo - ALWAYS Centered matching AE */}
        <Link
          href="/"
          className="md:hidden absolute left-1/2 -translate-x-1/2 z-10 flex items-center justify-center"
        >
          <img
            src="/assets/addressguru_logo.png"
            alt="AddressGuru India"
            className="w-28 scale-110 h-auto object-contain"
          />
        </Link>

        {/* Mobile City Selector (Right) matching AE */}
        <div
          onClick={() => setMobileCityOpen(true)}
          className="md:hidden flex gap-1 items-center cursor-pointer max-w-[120px] justify-end z-10"
        >
          <span className="text-[13px] font-semibold truncate text-right text-orange-500 max-w-[90px]">
            {city || "Delhi"}
          </span>
          <svg
            width="10"
            height="5"
            viewBox="0 0 10 5"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="flex-shrink-0"
          >
            <path
              fillRule="evenodd"
              clipRule="evenodd"
              d="M5.58926 4.7908C5.26384 5.06973 4.73618 5.06973 4.41076 4.7908L0.244076 1.21937C-0.0813585 0.940418 -0.0813585 0.488159 0.244076 0.209208C0.569518 -0.069736 1.09715 -0.069736 1.42259 0.209208L5.00001 3.27558L8.57743 0.209208C8.90285 -0.069736 9.43052 -0.069736 9.75594 0.209208C10.0814 0.488159 10.0814 0.940418 9.75594 1.21937L5.58926 4.7908Z"
              fill="#FF6E04"
            />
          </svg>
        </div>

        {/* Right Section (Desktop) matching AE layout/header/index.js 1:1 */}
        <nav className="flex items-center max-md:hidden gap-10 flex-shrink-0">
          <div className="flex lg:gap-4 xl:gap-5">
            <Link
              href="/jobs"
              className={`flex flex-col items-center gap-1 w-16 text-xs lg:w-20 lg:gap-0.5 lg:text-[10px] xl:w-12 xl:gap-1 xl:text-xs hover:text-[#EE7630] transition-colors ${
                pathname?.startsWith("/jobs") ? "text-[#EE7630]" : "text-[#4B4B4B]"
              }`}
            >
              <Briefcase className="w-[20px] h-[20px] lg:w-[18px] lg:h-[18px] xl:w-[20px] xl:h-[20px]" strokeWidth={2} />
              <span className="capitalize font-semibold">jobs</span>
            </Link>

            <Link
              href="/properties"
              className={`flex flex-col items-center gap-1 w-16 text-xs lg:w-20 lg:gap-0.5 lg:text-[10px] xl:w-12 xl:gap-1 xl:text-xs hover:text-[#EE7630] transition-colors ${
                pathname?.startsWith("/properties") ? "text-[#EE7630]" : "text-[#4B4B4B]"
              }`}
            >
              <Building2 className="w-[20px] h-[20px] lg:w-[18px] lg:h-[18px] xl:w-[20px] xl:h-[20px]" strokeWidth={2} />
              <span className="capitalize font-semibold">To Let</span>
            </Link>

            <Link
              href="/marketplace"
              className={`flex flex-col items-center gap-1 w-16 text-xs lg:w-20 lg:gap-0.5 lg:text-[10px] xl:w-12 xl:gap-1 xl:text-xs hover:text-[#EE7630] transition-colors ${
                pathname?.startsWith("/marketplace") ? "text-[#EE7630]" : "text-[#4B4B4B]"
              }`}
            >
              <ShoppingBag className="w-[20px] h-[20px] lg:w-[18px] lg:h-[18px] xl:w-[20px] xl:h-[20px]" strokeWidth={2} />
              <span className="capitalize font-semibold">marketplace</span>
            </Link>
          </div>

          <div className="flex items-center gap-5 lg:gap-3 xl:gap-5 font-bold">
            <button
              type="button"
              onClick={handlePostAd}
              className="border-2 max-md:hidden border-[#EE7630] text-[#EE7630] hover:bg-[#EE7630] hover:text-white px-3 py-1.5 rounded-lg capitalize lg:px-2 lg:py-1 lg:text-sm xl:px-3 xl:py-1.5 xl:text-base transition whitespace-nowrap cursor-pointer"
            >
              post free ads +
            </button>

            {isAuthenticated && user ? (
              <Link
                href="/dashboard"
                className="font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg px-3 py-2 text-[15px] lg:px-2 lg:py-1.5 lg:text-sm xl:px-3 xl:py-2 xl:text-[15px] transition whitespace-nowrap"
              >
                Dashboard
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => openLoginModal("/dashboard")}
                className="uppercase cursor-pointer bg-[#0040FF] hover:bg-blue-700 text-white rounded-xl px-4 py-2 lg:px-3 lg:py-1.5 lg:text-sm xl:px-4 xl:py-2 xl:text-base transition whitespace-nowrap"
              >
                Login
              </button>
            )}
          </div>
        </nav>
        </div>
      </header>

      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <MobileCities isOpen={mobileCityOpen} onClose={() => setMobileCityOpen(false)} />
    </>
  );
}
