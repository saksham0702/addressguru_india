"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  Home,
  PlusCircle,
  Briefcase,
  Building2,
  ShoppingBag,
  MapPin,
  ArrowRight,
  Compass,
} from "lucide-react";
import { WebsiteHeader } from "@/components/website/Header";
import { WebsiteFooter } from "@/components/website/Footer";
import { useAuth } from "@/providers/AuthProvider";

const QUICK_CATEGORIES = [
  { label: "IT & Software", href: "/it-software/delhi" },
  { label: "Hospitals & Clinics", href: "/hospitals/mumbai" },
  { label: "Restaurants", href: "/restaurants/bengaluru" },
  { label: "Real Estate", href: "/properties" },
  { label: "Education & Coaching", href: "/education/delhi" },
  { label: "Home Services", href: "/home-services/pune" },
];

const QUICK_PORTALS = [
  {
    title: "Explore Jobs",
    subtitle: "Verified openings across India",
    href: "/jobs",
    icon: Briefcase,
    accent: "text-blue-600 bg-blue-50 border-blue-200",
  },
  {
    title: "To Let & Properties",
    subtitle: "Flats, offices, PGs & villas",
    href: "/properties",
    icon: Building2,
    accent: "text-emerald-600 bg-emerald-50 border-emerald-200",
  },
  {
    title: "Marketplace",
    subtitle: "Buy & sell pre-owned goods",
    href: "/marketplace",
    icon: ShoppingBag,
    accent: "text-purple-600 bg-purple-50 border-purple-200",
  },
];

export default function NotFoundPage() {
  const router = useRouter();
  const { city } = useAuth();
  const [query, setQuery] = useState("");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = query.trim().toLowerCase().replace(/\s+/g, "-");
    const citySlug = (city || "delhi").toLowerCase().replace(/\s+/g, "-");
    if (!cleaned) {
      router.push("/");
      return;
    }
    router.push(`/${cleaned}/${citySlug}`);
  };

  return (
    <div className="flex justify-center min-h-screen bg-[#F8F7F7]">
      <div className="w-full max-w-[1750px] relative flex flex-col min-h-screen">
        <div className="fixed top-0 left-0 right-0 z-50 flex justify-center">
          <div className="w-full max-w-[1750px]">
            <WebsiteHeader />
          </div>
        </div>

        <main className="flex-1 pt-[90px] pb-16 px-4 sm:px-6 flex items-center justify-center">
          <div className="w-full max-w-4xl bg-white border border-gray-200/80 rounded-2xl shadow-sm p-6 sm:p-10 md:p-12 text-center">
            {/* Branded 404 Hero Badge */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-orange-50 border border-orange-200 text-[#FF6E04] text-xs font-bold uppercase tracking-wider mb-5">
              <Compass className="w-4 h-4" />
              Page Not Found • AddressGuru India
            </div>

            <div className="relative flex flex-col items-center">
              <div className="text-[76px] sm:text-[110px] font-black leading-none tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-[#FF6E04] via-orange-500 to-amber-500 select-none">
                404
              </div>
              <h1 className="text-xl sm:text-3xl font-extrabold text-gray-900 mt-2">
                Oops! We couldn&apos;t locate that listing or page.
              </h1>
              <p className="text-xs sm:text-sm text-gray-500 max-w-xl mt-2.5 leading-relaxed">
                The business URL, property, or category you&apos;re trying to reach may have moved,
                changed its slug, or been removed. Search our verified directory below or jump
                directly to a popular portal.
              </p>
            </div>

            {/* Instant Directory Search Bar */}
            <form
              onSubmit={handleSearch}
              className="mt-7 max-w-xl mx-auto flex items-center bg-[#F8F7F7] border border-gray-300 rounded-xl p-1.5 focus-within:border-[#FF6E04] focus-within:ring-2 focus-within:ring-orange-100 transition-all"
            >
              <Search className="w-4 h-4 text-gray-400 ml-3 mr-2 flex-shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search businesses, services, or categories in ${city || "Delhi"}...`}
                className="flex-1 bg-transparent text-xs sm:text-sm text-gray-800 placeholder-gray-400 px-2 py-2 outline-none"
              />
              <button
                type="submit"
                className="bg-[#FF6E04] hover:bg-orange-600 text-white text-xs sm:text-sm font-bold px-4 sm:px-5 py-2 rounded-lg transition-colors flex items-center gap-1.5"
              >
                Search <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </form>

            {/* Primary CTAs */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/"
                className="inline-flex items-center gap-2 bg-[#FF6E04] hover:bg-orange-600 text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-lg shadow-sm transition-colors"
              >
                <Home className="w-4 h-4" /> Back to Home
              </Link>
              <Link
                href="/dashboard/listing-forms"
                className="inline-flex items-center gap-2 bg-white hover:bg-orange-50 text-[#FF6E04] border border-[#FF6E04] text-xs sm:text-sm font-bold px-5 py-2.5 rounded-lg transition-colors"
              >
                <PlusCircle className="w-4 h-4" /> List Your Business Free
              </Link>
            </div>

            {/* Popular Portals */}
            <div className="mt-9 grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
              {QUICK_PORTALS.map((portal) => {
                const Icon = portal.icon;
                return (
                  <Link
                    key={portal.href}
                    href={portal.href}
                    className="group p-3.5 rounded-xl border border-gray-200 hover:border-orange-300 hover:bg-orange-50/40 transition-all flex items-center gap-3"
                  >
                    <div
                      className={`w-10 h-10 rounded-lg border flex items-center justify-center flex-shrink-0 ${portal.accent}`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-gray-800 group-hover:text-[#FF6E04] truncate">
                        {portal.title}
                      </p>
                      <p className="text-[11px] text-gray-500 truncate">{portal.subtitle}</p>
                    </div>
                  </Link>
                );
              })}
            </div>

            {/* Popular Category + City Chips */}
            <div className="mt-7 pt-6 border-t border-gray-100">
              <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-3 flex items-center justify-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#FF6E04]" />
                Popular Categories in India
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {QUICK_CATEGORIES.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="px-3 py-1.5 rounded-full text-xs font-medium bg-gray-100 hover:bg-orange-100 hover:text-[#FF6E04] text-gray-700 transition-colors"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </main>

        <WebsiteFooter />
      </div>
    </div>
  );
}
