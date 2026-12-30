"use client";

import React from "react";
import Link from "next/link";
import { Home, Briefcase, Building2, ShoppingBag } from "lucide-react";

const STATIC_PORTAL_LINKS = [
  { label: "Jobs", href: "/jobs", icon: Briefcase },
  { label: "Properties", href: "/properties", icon: Building2 },
  { label: "Marketplace", href: "/marketplace", icon: ShoppingBag },
];

const STATIC_INFO_LINKS = [
  { label: "About Us", href: "/about-us" },
  { label: "Our Plans", href: "/our-plans" },
  { label: "Our Services", href: "/our-services" },
  { label: "Blogs", href: "/blogs" },
  { label: "Contact Us", href: "/contact-us" },
  { label: "Posting Rules", href: "/posting-rules" },
  { label: "Privacy Policy", href: "/privacy-policy" },
  { label: "Terms & Conditions", href: "/terms-and-conditions" },
];

export function SimpleNotFoundContent({
  title = "Page Not Found",
  description = "The page or listing you are looking for does not exist, has been removed, or is awaiting approval.",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <div className="w-full max-w-2xl mx-auto bg-white border border-gray-200 rounded-2xl shadow-xs p-8 sm:p-12 text-center">
      <p className="text-7xl sm:text-8xl font-black tracking-tight text-[#FF6E04] leading-none select-none">
        404
      </p>
      <h1 className="text-xl sm:text-2xl font-bold text-gray-900 mt-4">{title}</h1>
      <p className="text-sm text-gray-500 mt-2 max-w-md mx-auto leading-relaxed">
        {description}
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#FF6E04] hover:bg-orange-600 text-white text-sm font-semibold transition"
        >
          <Home className="w-4 h-4" /> Back to Home
        </Link>
        {STATIC_PORTAL_LINKS.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-gray-200 bg-white hover:bg-orange-50 hover:border-orange-300 text-gray-700 text-sm font-medium transition"
            >
              <Icon className="w-4 h-4 text-[#FF6E04]" /> {item.label}
            </Link>
          );
        })}
      </div>

      <div className="mt-8 pt-6 border-t border-gray-100">
        <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-3">
          Helpful Links
        </p>
        <div className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs sm:text-sm text-gray-600">
          {STATIC_INFO_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="hover:text-[#FF6E04] hover:underline transition"
            >
              {link.label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
