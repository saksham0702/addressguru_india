"use client";

import React from "react";
import { SearchBar } from "./SearchBar";

export function HeroBanner() {
  return (
    <div className="w-full h-[290px] bg-blue-700 max-md:hidden flex items-center relative z-30">
      {/* Background SVG Graphic matching AE Banner1 */}
      <div className="h-full w-full absolute inset-0 z-10 pointer-events-none overflow-hidden">
        <img
          src="/assets/Group 7305.webp"
          alt="AddressGuru India Banner"
          width={1440}
          height={290}
          fetchPriority="high"
          decoding="sync"
          className="w-full h-[290px] object-cover"
        />
      </div>

      {/* Left Search Section — aligned inside max-w-7xl */}
      <div className="absolute text-white top-[54px] left-8 lg:left-12 z-20 max-w-[520px]">
        <h1 className="mb-1.5 text-xl lg:text-[26px] font-bold leading-snug tracking-tight text-white">
          India&apos;s Trusted{" "}
          <span className="text-[#FF6E04]">Business Directory</span> &amp; Classifieds
        </h1>
        <p className="mb-3.5 text-xs lg:text-sm text-blue-100/90 font-medium">
          Find verified businesses, jobs, properties &amp; local services across India
        </p>
        <div className="relative z-50">
          <SearchBar variant="banner" />
        </div>
      </div>

      {/* Girl Illustration — balanced inside max-w-7xl */}
      <div className="hidden lg:block absolute z-30 bottom-0 right-[210px] xl:right-[260px] pointer-events-none">
        <img
          src="/assets/girlInBanner.webp"
          alt="Explore Local Businesses in India"
          width={240}
          height={278}
          fetchPriority="high"
          decoding="async"
          className="h-[278px] w-auto object-contain"
        />
      </div>

      {/* Right Stats Text — balanced inside max-w-7xl */}
      <div className="hidden md:flex flex-col text-white absolute right-8 lg:right-12 top-16 z-20">
        <span className="text-4xl lg:text-5xl xl:text-6xl font-bold text-[#FF6E04]">1000+</span>
        <p className="text-sm lg:text-base font-semibold mt-1">Registered Businesses</p>
      </div>
    </div>
  );
}
