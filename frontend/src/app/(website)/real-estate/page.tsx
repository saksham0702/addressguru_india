"use client";

import React from "react";
import Link from "next/link";
import { Building2, Home, Waves, Building, MapPin, ShieldCheck, Star } from "lucide-react";
import { useAuth } from "@/providers/AuthProvider";

const PROPERTY_CATEGORIES = [
  {
    name: "Apartments",
    slug: "Apartments",
    image: "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=600&h=400&fit=crop&q=80",
    desc: "Modern studio to luxury gated residences",
    icon: Building2,
    color: "bg-blue-50 text-blue-600",
  },
  {
    name: "Villas",
    slug: "Villas",
    image: "https://images.unsplash.com/photo-1613490493576-7fde63acd811?w=600&h=400&fit=crop&q=80",
    desc: "Independent luxury homes across top townships",
    icon: Home,
    color: "bg-emerald-50 text-emerald-600",
  },
  {
    name: "Penthouses",
    slug: "Penthouses",
    image: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=600&h=400&fit=crop&q=80",
    desc: "Exclusive sky-view residences",
    icon: Waves,
    color: "bg-purple-50 text-purple-600",
  },
  {
    name: "Townhouses",
    slug: "Townhouses",
    image: "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=600&h=400&fit=crop&q=80",
    desc: "Contemporary row houses for families",
    icon: Home,
    color: "bg-amber-50 text-amber-600",
  },
  {
    name: "Commercial",
    slug: "Commercial",
    image: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=600&h=400&fit=crop&q=80",
    desc: "Grade-A offices, showrooms & tech park hubs",
    icon: Building,
    color: "bg-slate-100 text-slate-600",
  },
  {
    name: "Land / Plots",
    slug: "Land",
    image: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=600&h=400&fit=crop&q=80",
    desc: "RERA approved residential & commercial plots",
    icon: MapPin,
    color: "bg-orange-50 text-orange-600",
  },
];

export default function RealEstateLandingPage() {
  const { city } = useAuth();
  const cityName = city || "India";

  return (
    <div className="bg-[#F8F7F7] min-h-screen pb-14">
      {/* Exact AE container: md:w-[80%] max-md:w-full mx-auto bg-white */}
      <div className="xl:w-[80%] w-full mx-auto bg-white shadow-2xs">
        <div className="relative bg-white pt-10 pb-10 px-4 md:px-12 border-b border-gray-100">
          <div className="max-w-2xl">
            <span className="inline-block px-3 py-1 rounded-full bg-orange-50 text-[#FF6E04] text-[10px] font-bold uppercase tracking-wider mb-4 border border-orange-100">
              Premium Real Estate · India
            </span>
            <h1 className="text-3xl md:text-5xl font-bold text-gray-900 leading-tight">
              Find Your Path to{" "}
              <span className="text-[#FF6E04]">Modern Living</span> in {cityName}
            </h1>
            <p className="mt-4 text-gray-600 text-base">
              Discover verified property listings across Delhi NCR, Mumbai, Bengaluru, Hyderabad, Pune &amp; beyond.
            </p>
            <div className="flex flex-wrap gap-3 mt-6">
              <div className="flex items-center gap-2 text-xs text-gray-700 bg-gray-50 border border-gray-100 px-3.5 py-2 rounded-lg">
                <ShieldCheck size={16} className="text-orange-500" />
                <span>RERA Verified Listings</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-gray-700 bg-gray-50 border border-gray-100 px-3.5 py-2 rounded-lg">
                <Star size={16} className="text-orange-500" />
                <span>Top Rated Agents</span>
              </div>
            </div>
          </div>
        </div>

        <div className="px-4 md:px-12 py-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Explore Property Categories</h2>
              <p className="text-xs sm:text-sm text-gray-500 mt-1">
                Browse residential &amp; commercial properties by purpose
              </p>
            </div>
            <div className="flex gap-2">
              <Link
                href="/properties?purpose=For+Sale"
                className="px-5 py-2 rounded-lg bg-[#FF6E04] text-white text-xs font-semibold hover:bg-orange-600 transition"
              >
                Buy
              </Link>
              <Link
                href="/properties?purpose=For+Rent"
                className="px-5 py-2 rounded-lg bg-white border border-gray-200 text-gray-700 text-xs font-semibold hover:bg-gray-50 transition"
              >
                Rent
              </Link>
              <Link
                href="/properties?purpose=For+Lease"
                className="px-5 py-2 rounded-lg bg-white border border-gray-200 text-gray-700 text-xs font-semibold hover:bg-gray-50 transition"
              >
                Lease
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {PROPERTY_CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              return (
                <Link
                  key={cat.slug}
                  href={`/properties?subType=${encodeURIComponent(cat.slug)}`}
                  className="group block bg-white rounded-2xl border border-gray-100 overflow-hidden hover:border-orange-200 hover:shadow-xl transition-all duration-300"
                >
                  <div className="relative aspect-[16/10] overflow-hidden">
                    <img
                      src={cat.image}
                      alt={cat.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="p-4 flex items-center gap-3">
                    <span className={`p-2 rounded-lg ${cat.color}`}>
                      <Icon className="w-5 h-5" />
                    </span>
                    <div>
                      <h3 className="font-bold text-sm text-gray-900 group-hover:text-[#FF6E04]">
                        {cat.name}
                      </h3>
                      <p className="text-xs text-gray-500">{cat.desc}</p>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
