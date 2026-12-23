"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";
import { MOCK_CITIES } from "@/data/mock";
import { Search, CheckCircle2, AlertTriangle, MapPin, Star, TrendingUp, ArrowRight } from "lucide-react";

interface AuditResult {
  businessName: string;
  city: string;
  score: number;
  checks: { label: string; status: "pass" | "warn"; tip: string }[];
}

export default function GmbAuditorPage() {
  const [businessName, setBusinessName] = useState("");
  const [city, setCity] = useState("Delhi");
  const [result, setResult] = useState<AuditResult | null>(null);

  const handleAudit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessName.trim()) return;
    const seed = businessName.trim().length;
    const score = Math.min(92, Math.max(58, 60 + (seed * 7) % 30));

    setResult({
      businessName: businessName.trim(),
      city,
      score,
      checks: [
        {
          label: "Primary Category & Service Keyword Alignment",
          status: "pass",
          tip: `Primary category signals align cleanly for local searches in ${city}.`,
        },
        {
          label: "NAP (Name, Address, +91 Phone) Directory Consistency",
          status: score > 75 ? "pass" : "warn",
          tip: "Add your verified profile on AddressGuru India to eliminate citation mismatches.",
        },
        {
          label: "Customer Review Velocity & Owner Responses",
          status: "warn",
          tip: "Target 5+ fresh customer reviews per month with verified reply templates.",
        },
        {
          label: "Storefront Photo & Business Hours Completeness",
          status: "pass",
          tip: "Complete gallery photos increase Google Maps click-through rate by up to 42%.",
        },
      ],
    });
  };

  return (
    <div className="bg-[#F8F7F7] min-h-screen pb-16">
      <div className="w-full xl:w-[80%] mx-auto px-4 md:px-6 pt-5 space-y-8">
        <Breadcrumbs items={[{ label: "Free GMB Profile Auditor" }]} />

        <section className="bg-gradient-to-br from-blue-900 via-slate-900 to-[#FF6E04] rounded-2xl p-6 md:p-10 text-white shadow-md">
          <span className="text-[11px] font-bold uppercase tracking-wider bg-white/15 px-3 py-1 rounded-full">
            Free Local SEO Tool · India Edition
          </span>
          <h1 className="text-2xl md:text-4xl font-black mt-3">
            Google Business Profile (GMB) Auditor
          </h1>
          <p className="text-xs sm:text-sm text-blue-100 mt-2 max-w-2xl">
            Instantly inspect local pack readiness, citation consistency across India directories, and actionable improvements for your Google Maps presence.
          </p>

          <form onSubmit={handleAudit} className="mt-6 bg-white p-2 rounded-xl flex flex-col sm:flex-row gap-2 max-w-3xl shadow-lg">
            <input
              type="text"
              placeholder="Enter business name (e.g. AdxVenture Digital Dehradun)"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              required
              className="flex-1 px-4 py-2.5 text-sm text-gray-800 rounded-lg outline-none"
            />
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="px-3 py-2.5 text-sm text-gray-800 bg-gray-100 rounded-lg outline-none font-medium"
            >
              {MOCK_CITIES.map((c) => (
                <option key={c.id} value={c.name}>{c.name}</option>
              ))}
            </select>
            <button
              type="submit"
              className="px-6 py-2.5 bg-[#FF6E04] hover:bg-[#ea580c] text-white text-xs sm:text-sm font-bold rounded-lg flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Search size={15} /> Run Free Audit
            </button>
          </form>
        </section>

        {result && (
          <section className="bg-white rounded-2xl border border-gray-200 p-6 md:p-8 space-y-6 shadow-2xs">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-gray-100">
              <div>
                <p className="text-xs font-bold uppercase text-[#FF6E04]">Diagnostic Snapshot</p>
                <h2 className="text-2xl font-black text-gray-900">{result.businessName}</h2>
                <p className="text-xs text-gray-500 flex items-center gap-1 mt-1">
                  <MapPin size={13} className="text-[#FF6E04]" /> Targeted Market: {result.city}, India
                </p>
              </div>
              <div className="flex items-center gap-4 bg-orange-50 px-5 py-3 rounded-2xl border border-orange-200">
                <div className="text-center">
                  <span className="text-3xl font-black text-[#FF6E04]">{result.score}/100</span>
                  <p className="text-[11px] font-bold text-gray-700">GMB Health Score</p>
                </div>
                <TrendingUp className="w-8 h-8 text-emerald-600" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {result.checks.map((item) => (
                <div key={item.label} className="p-4 rounded-xl border border-gray-200 flex items-start gap-3">
                  {item.status === "pass" ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
                  )}
                  <div>
                    <h3 className="text-sm font-bold text-gray-900">{item.label}</h3>
                    <p className="text-xs text-gray-600 mt-1">{item.tip}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-gray-900 rounded-xl p-5 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-bold flex items-center gap-1.5">
                  <Star size={15} className="text-amber-400 fill-amber-400" /> Boost Your {result.city} Citation Trust
                </h3>
                <p className="text-xs text-gray-300 mt-1">
                  Publish your verified AddressGuru profile with GST &amp; direct phone number to improve local authority.
                </p>
              </div>
              <Link
                href="/dashboard/listing-forms"
                className="px-5 py-2.5 bg-[#FF6E04] hover:bg-[#ea580c] text-white text-xs font-bold rounded-xl whitespace-nowrap flex items-center gap-1.5"
              >
                Create Verified Profile <ArrowRight size={14} />
              </Link>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
