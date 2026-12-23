"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { MOCK_CITIES } from "@/data/mock";
import { Search, MapPin } from "lucide-react";

export function HeroSearch() {
  const router = useRouter();
  const [city, setCity] = useState("mumbai");
  const [query, setQuery] = useState("");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      router.push(`/${encodeURIComponent(query.toLowerCase().replace(/[^a-z0-9]+/g, "-"))}/${city}`);
    } else {
      router.push(`/digital-marketing-agency/${city}`);
    }
  };

  const trendingTags = [
    { label: "Digital Marketing", slug: "digital-marketing-agency" },
    { label: "AC Repair Services", slug: "home-services" },
    { label: "Car Mechanics", slug: "automobile-repair" },
    { label: "Wedding Caterers", slug: "restaurants-catering" },
    { label: "Interior Designers", slug: "interior-designers" },
    { label: "Chartered Accountants", slug: "chartered-accountants" },
  ];

  return (
    <div className="relative py-12 md:py-16 bg-gradient-to-b from-orange-50/60 to-transparent">
      <div className="max-w-4xl mx-auto px-4 text-center">
        {/* Main Title Banner */}
        <h1 className="text-3xl md:text-5xl font-black text-slate-900 tracking-tight leading-tight mb-3">
          Search Just <span className="text-[#ff6e04]">One Click Away</span>
        </h1>
        <p className="text-sm md:text-base text-slate-600 font-medium max-w-2xl mx-auto mb-8">
          Explore India&apos;s verified local business directory, properties, second-hand marketplace, and hiring companies.
        </p>

        {/* Search Bar Container */}
        <form
          onSubmit={handleSearch}
          className="bg-white p-2 md:p-3 rounded-2xl shadow-xl border border-slate-200/80 flex flex-col md:flex-row items-center gap-2"
        >
          {/* City Selection */}
          <div className="w-full md:w-48 flex items-center gap-2 px-3 py-2 border-b md:border-b-0 md:border-r border-slate-200">
            <MapPin className="w-4 h-4 text-[#ff6e04] flex-shrink-0" />
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full text-xs font-bold text-slate-700 bg-transparent outline-none cursor-pointer"
            >
              {MOCK_CITIES.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Keyword Query */}
          <div className="flex-1 w-full flex items-center gap-2 px-3 py-2">
            <Search className="w-4 h-4 text-slate-400 flex-shrink-0" />
            <input
              type="text"
              placeholder="What are you looking for? e.g. digital agency, garage, dental clinic..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full text-sm text-slate-800 placeholder:text-slate-400 bg-transparent outline-none"
            />
          </div>

          {/* Search Action */}
          <button
            type="submit"
            className="w-full md:w-auto px-8 py-3 bg-[#ff6e04] hover:bg-[#ea580c] text-white text-sm font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
          >
            <span>Search</span>
          </button>
        </form>

        {/* Trending Tags */}
        <div className="flex items-center justify-center gap-2 flex-wrap mt-5 text-xs">
          <span className="text-slate-400 font-semibold">Popular:</span>
          {trendingTags.map((tag, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => router.push(`/${tag.slug}/${city}`)}
              className="px-2.5 py-1 rounded-full bg-white hover:bg-orange-50 border border-slate-200 hover:border-orange-300 text-slate-600 hover:text-[#ff6e04] text-[11px] font-medium transition-all"
            >
              {tag.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
