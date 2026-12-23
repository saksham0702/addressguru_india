"use client";

import React, { use } from "react";
import Link from "next/link";
import {
  User,
  Sprout,
  Wand2,
  Truck,
  Palette,
  Wrench,
  Bug,
  Recycle,
  ShieldCheck,
  Star,
  Clock,
  LayoutGrid,
  Info,
} from "lucide-react";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";

const HOME_SERVICE_TILES = [
  { name: "Maid & Cleaning", icon: User, slug: "home-services", desc: "Housekeeping & Helpers", iconBg: "bg-pink-50", iconColor: "text-pink-600" },
  { name: "Gardening & Lawn", icon: Sprout, slug: "home-services", desc: "Landscaping & Care", iconBg: "bg-green-50", iconColor: "text-green-600" },
  { name: "Deep Cleaning", icon: Wand2, slug: "home-services", desc: "Home & Office Sanitization", iconBg: "bg-blue-50", iconColor: "text-blue-600" },
  { name: "Packers & Movers", icon: Truck, slug: "home-services", desc: "Safe Shifting & Logistics", iconBg: "bg-orange-50", iconColor: "text-orange-600" },
  { name: "Interior Design", icon: Palette, slug: "interior-designers", desc: "Modular & Home Decor", iconBg: "bg-purple-50", iconColor: "text-purple-600" },
  { name: "Plumber & AC Repair", icon: Wrench, slug: "home-services", desc: "Doorstep Installation", iconBg: "bg-sky-50", iconColor: "text-sky-600" },
  { name: "Pest Control", icon: Bug, slug: "home-services", desc: "Pest-Free Home Care", iconBg: "bg-red-50", iconColor: "text-red-600" },
  { name: "Scrap & Recycling", icon: Recycle, slug: "home-services", desc: "Eco Pickup Services", iconBg: "bg-emerald-50", iconColor: "text-emerald-600" },
];

const POPULAR_TAGS = [
  "Home Cleaning",
  "AC Repair",
  "Plumber Near Me",
  "Pest Control",
  "Packers & Movers",
  "Carpenter",
  "Painting",
  "Sofa Cleaning",
  "Electrician",
];

export default function HomeServicesCityPage({
  params,
}: {
  params: Promise<{ city: string }>;
}) {
  const { city } = use(params);
  const citySlug = (city || "delhi").toLowerCase();
  const cityDisplay = city.replace(/-/g, " ");

  return (
    <div className="bg-[#F8F7F7] min-h-screen pb-14">
      <div className="xl:w-[80%] w-full mx-auto bg-white shadow-2xs">
        <div className="border-b border-gray-100 px-4 md:px-6 py-3">
          <Breadcrumbs
            items={[
              { label: "Home Services", href: `/home-services/${citySlug}` },
              { label: cityDisplay },
            ]}
          />
        </div>

        <div className="border-b border-gray-100 px-4 md:px-6 py-5">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-blue-600 mb-1">
            Home Services
          </p>
          <h1 className="text-xl md:text-2xl font-semibold text-gray-900 capitalize">
            Professional Home Services in {cityDisplay}
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Verified professionals for all your household needs · Doorstep service across {cityDisplay}
          </p>

          <div className="flex flex-wrap gap-2 mt-3">
            {[
              { icon: ShieldCheck, label: "Verified Pros" },
              { icon: Star, label: "4.7+ Rated" },
              { icon: Clock, label: "Quick Response" },
            ].map((b) => {
              const Icon = b.icon;
              return (
                <span
                  key={b.label}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 bg-blue-50 px-2.5 py-1 rounded"
                >
                  <Icon size={12} />
                  {b.label}
                </span>
              );
            })}
          </div>
        </div>

        <div className="px-4 md:px-6 py-6 space-y-6">
          <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
              <h2 className="text-xs font-semibold text-gray-800 flex items-center gap-2">
                <LayoutGrid size={14} className="text-blue-600" />
                Browse by service
              </h2>
              <span className="text-[11px] text-gray-400">{HOME_SERVICE_TILES.length} services</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4">
              {HOME_SERVICE_TILES.map((service) => {
                const Icon = service.icon;
                return (
                  <Link
                    key={service.name}
                    href={`/${service.slug}/${citySlug}`}
                    className="group flex flex-col items-center text-center gap-2 p-4 border border-gray-100 rounded-lg hover:border-orange-300 hover:bg-orange-50/30 transition"
                  >
                    <div className={`w-11 h-11 rounded-lg flex items-center justify-center ${service.iconBg} ${service.iconColor}`}>
                      <Icon size={20} />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-gray-800 group-hover:text-[#FF6E04]">
                        {service.name}
                      </p>
                      <p className="text-[10px] text-gray-400 mt-0.5">{service.desc}</p>
                    </div>
                  </Link>
                );
              })}
            </div>

            <div className="flex items-center gap-2 px-4 py-2.5 bg-blue-50 border-t border-blue-100 text-[11px] text-blue-700">
              <Info size={13} />
              <span>Select any category above to view verified local providers in {cityDisplay}.</span>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-gray-800 mb-2.5">Popular Home Service Searches</h3>
            <div className="flex flex-wrap gap-2">
              {POPULAR_TAGS.map((tag) => (
                <Link
                  key={tag}
                  href={`/search?q=${encodeURIComponent(tag)}`}
                  className="px-3 py-1.5 rounded-full bg-gray-100 hover:bg-orange-50 hover:text-[#FF6E04] text-xs font-medium text-gray-700 transition"
                >
                  {tag}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
