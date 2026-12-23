"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

const LINKS = [
  { label: "Business Listings", href: "/admin/business-listings" },
  { label: "Properties", href: "/admin/property-listings" },
  { label: "Marketplace", href: "/admin/marketplace-listings" },
  { label: "Jobs Board", href: "/admin/jobs-listings" },
  { label: "Leads", href: "/admin/leads" },
  { label: "Claims", href: "/admin/claims" },
  { label: "Cities", href: "/admin/cities" },
  { label: "Categories", href: "/admin/categories" },
  { label: "Customization", href: "/admin/customization" },
  { label: "SEO Content", href: "/admin/categories/seo-content" },
  { label: "Blogs", href: "/admin/blogs/list" },
  { label: "WA Marketing", href: "/admin/whatsapp-marketing" },
  { label: "Templates", href: "/admin/templates" },
  { label: "GBP Tracker", href: "/admin/gbp-tracker" },
  { label: "Broken Links", href: "/admin/broken-link" },
  { label: "Web Audits", href: "/admin/website-audit" },
  { label: "Plans", href: "/admin/plans" },
  { label: "Logs", href: "/admin/logs" },
];

export function QuickLinksPanel() {
  return (
    <div className="bg-gray-200/80 rounded-2xl border border-stone-200 px-4 py-3 flex flex-wrap items-center gap-2">
      <span className="text-[11px] font-bold uppercase tracking-wider text-stone-600 mr-1">
        Quick Jump:
      </span>
      {LINKS.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white hover:bg-orange-500 hover:text-white text-stone-700 text-xs font-semibold border border-stone-200/80 shadow-2xs transition-colors"
        >
          <span>{item.label}</span>
          <ArrowRight className="w-3 h-3" />
        </Link>
      ))}
    </div>
  );
}
