"use client";

import React from "react";
import { SearchBar } from "./SearchBar";

export function HeroBanner() {
  return (
    <div className="w-full xl:w-[80%] mx-auto h-[290px] bg-blue-700 max-md:hidden flex items-center relative z-30">
      {/* Background SVG Graphic matching AE Banner1 */}
      <div className="h-full w-full absolute inset-0 z-10 pointer-events-none overflow-hidden">
        <img
          src="/assets/Group 7305.svg"
          alt="AddressGuru India Banner"
          className="w-full h-[290px] object-cover"
        />
      </div>

      {/* Left Search Section — Exact AE positioning */}
      <div className="absolute text-white top-[54px] left-8 lg:left-16 xl:left-24 z-20 max-w-xl">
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

      {/* Girl Illustration — Exact AE positioning */}
      <div className="hidden lg:block absolute z-30 bottom-0 right-[240px] xl:right-[300px] pointer-events-none">
        <img
          src="/assets/girlInBanner.png"
          alt="Explore Local Businesses in India"
          className="h-[280px] w-auto object-contain"
        />
      </div>

      {/* Right Stats Text — Exact AE positioning */}
      <div className="hidden md:flex flex-col text-white absolute right-6 lg:right-12 top-16 z-20">
        <span className="text-4xl lg:text-6xl font-bold text-[#FF6E04]">1000+</span>
        <p className="text-sm lg:text-base font-semibold mt-1">Registered Businesses</p>
      </div>
    </div>
  );
}
