"use client";

import React, { useEffect, useState } from "react";
import { SearchBar } from "./SearchBar";
import { ENV } from "@/config/env";

export interface HeroLiveCounts {
  totalLiveAds: number;
  businesses: number;
  jobs: number;
  properties: number;
  marketplace: number;
}

export function HeroBanner({ initialCounts = null }: { initialCounts?: HeroLiveCounts | null }) {
  const [counts, setCounts] = useState<HeroLiveCounts | null>(initialCounts);

  useEffect(() => {
    if (initialCounts && typeof initialCounts.totalLiveAds === "number") {
      setCounts(initialCounts);
      return;
    }
    let active = true;
    const apiBase = ENV.API_URL.replace(/\/+$/, "");
    fetch(`${apiBase}/stats/public/live-counts`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        const data = json?.data ?? json;
        if (active && data && typeof data.totalLiveAds === "number") {
          setCounts(data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [initialCounts]);

  const formatNum = (val?: number) =>
    typeof val === "number" ? val.toLocaleString("en-IN") : "—";

  const statsBreakdown = [
    { label: "Businesses", value: counts?.businesses },
    { label: "Jobs", value: counts?.jobs },
    { label: "Properties", value: counts?.properties },
    { label: "Marketplace", value: counts?.marketplace },
  ];

  return (
    <div
      className="w-full h-[290px] max-md:hidden flex items-center relative z-30"
      style={{
        background:
          "linear-gradient(125deg, #0F172A 0%, #162238 55%, #1E293B 100%)",
      }}
    >
      {/* Decorative Background Layer (clipped independently so search dropdown never clips) */}
      <div className="absolute inset-0 z-10 overflow-hidden pointer-events-none">
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "radial-gradient(rgba(255,255,255,0.85) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />
        <div
          className="absolute -top-24 right-[18%] h-[340px] w-[340px] rounded-full blur-3xl opacity-25"
          style={{ background: "radial-gradient(circle, #FF8A3D 0%, transparent 70%)" }}
        />
        <div
          className="absolute -bottom-28 -left-16 h-[280px] w-[280px] rounded-full blur-3xl opacity-20"
          style={{ background: "radial-gradient(circle, #38BDF8 0%, transparent 70%)" }}
        />
        <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-orange-400/40 to-transparent" />
      </div>

      {/* Clean 3-column responsive layout: Search | Cutout | Live Stats (zero overlap at any width) */}
      <div className="relative z-40 w-full h-full px-8 lg:px-12 flex items-center justify-between gap-4 xl:gap-8">
        {/* Left Search Section */}
        <div className="relative z-40 text-white flex-1 min-w-0 max-w-[540px]">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1 mb-3 text-[11px] font-medium text-slate-200">
            <span className="h-1.5 w-1.5 rounded-full bg-orange-400" />
            Verified Local Discovery
          </div>
          <h1 className="mb-1.5 text-xl lg:text-[27px] font-bold leading-snug tracking-tight text-white">
            India&apos;s Trusted{" "}
            <span className="text-[#FDBA74]">Business Directory</span> &amp; Classifieds
          </h1>
          <p className="mb-4 text-xs lg:text-sm text-slate-300 font-normal">
            Find verified businesses, jobs, properties &amp; local services across India
          </p>
          <div className="relative z-50">
            <SearchBar variant="banner" />
          </div>
        </div>

        {/* Center-Right Cutout Illustration */}
        <div className="hidden lg:flex shrink-0 self-end items-end justify-center w-[220px] xl:w-[250px] z-20 pointer-events-none">
          <img
            src="/assets/girlInBanner.webp"
            alt="Explore Local Businesses in India"
            width={240}
            height={278}
            fetchPriority="high"
            decoding="async"
            className="h-[268px] w-auto object-contain drop-shadow-[0_12px_28px_rgba(0,0,0,0.4)]"
          />
        </div>

        {/* Right Live Stats Card */}
        <div className="hidden md:flex relative z-30 shrink-0 w-[230px] xl:w-[255px]">
          <div className="w-full rounded-2xl bg-white/[0.08] backdrop-blur-md border border-white/15 px-5 py-4 shadow-[0_16px_40px_rgba(2,6,23,0.4)]">
            <div className="flex items-center gap-1.5 mb-1.5">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-200">
                Live Listings
              </span>
            </div>

            <div className="text-3xl xl:text-[38px] font-extrabold text-white leading-none tabular-nums tracking-tight">
              {formatNum(counts?.totalLiveAds)}
            </div>
            <p className="text-[11px] font-medium text-slate-300 mt-1">
              Active across India
            </p>

            <div className="mt-3 pt-3 border-t border-white/10 grid grid-cols-2 gap-x-3 gap-y-2">
              {statsBreakdown.map((item) => (
                <div key={item.label} className="flex flex-col">
                  <span className="text-xs font-bold text-white tabular-nums leading-tight">
                    {formatNum(item.value)}
                  </span>
                  <span className="text-[10px] text-slate-300 leading-tight">
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
