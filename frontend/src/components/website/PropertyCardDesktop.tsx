"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Building2,
  ShieldCheck,
  MapPin,
  BedDouble,
  Bath,
  Maximize2,
  Phone,
  MessageCircle,
} from "lucide-react";
import { PropertyListing } from "@/types";
import { useAuth } from "@/providers/AuthProvider";
import { useToast } from "@/providers/ToastProvider";
import { slugController } from "@/controllers/slug.controller";
import { formatCurrency, formatDeduplicatedAddress } from "@/utils/formatters";
import { statService } from "@/services/stat.service";
import { resolveMediaUrl } from "@/config/env";

export function PropertyCardDesktop({ data }: { data: PropertyListing }) {
  const { canRevealPhone, registerPhoneReveal } = useAuth();
  const { showToast } = useToast();
  const [curImg, setCurImg] = useState(0);
  const [showNumber, setShowNumber] = useState(false);

  const images =
    data.images && data.images.length > 0
      ? data.images.map((img) => resolveMediaUrl(img, "")).filter(Boolean)
      : [];
  const total = images.length;

  const goTo = (index: number, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurImg((index + total) % total);
  };

  const badgeColor =
    data.listingType === "For Sale"
      ? "bg-emerald-600 text-white"
      : data.listingType === "For Lease"
      ? "bg-indigo-600 text-white"
      : "bg-orange-500 text-white";

  const periodSuffix =
    data.pricePeriod === "monthly"
      ? "/mo"
      : data.pricePeriod === "yearly"
      ? "/yr"
      : "";

  const fullAddress = formatDeduplicatedAddress([data.address, data.locality, data.city]);

  const handleShowNumber = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (showNumber) return;
    if (!canRevealPhone()) {
      showToast("Please sign in to reveal phone number.", "error");
      return;
    }
    registerPhoneReveal();
    setShowNumber(true);
    statService.trackEvent("property", data.slug, "call");
  };

  const waDigits = `${data.countryCode || "+91"}${data.phone || ""}`.replace(/[^0-9]/g, "");
  const whatsappLink = waDigits
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(
        `Hi, I am interested in your property "${data.title}" listed on AddressGuru India.`
      )}`
    : "";

  return (
    <div className="w-full bg-white border border-gray-200 rounded-md shadow-xs hover:shadow-md transition-all duration-300 overflow-hidden group flex flex-col">
      {/* Image Carousel matching AE 190px container */}
      <div className="relative w-full overflow-hidden bg-gray-100 h-[190px]">
        {images.length > 0 ? (
          <Link href={slugController.getPropertyUrl(data.slug)} className="block w-full h-full">
            <img
              src={images[curImg]}
              alt={data.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          </Link>
        ) : (
          <Link
            href={slugController.getPropertyUrl(data.slug)}
            className="flex items-center justify-center w-full h-full text-gray-300"
          >
            <Building2 className="w-14 h-14" />
          </Link>
        )}

        <span
          className={`absolute top-2.5 left-2.5 text-[10px] font-bold px-2 py-0.5 rounded-md shadow-sm uppercase tracking-wide ${badgeColor}`}
        >
          {data.listingType}
        </span>

        {(data as any).paid || (data as any).isFeatured ? (
          <span className="absolute top-2.5 right-2.5 bg-amber-500 text-white text-[10px] font-bold flex items-center gap-1 px-2 py-0.5 rounded-md shadow-sm uppercase">
            Featured
          </span>
        ) : data.isVerified ? (
          <span className="absolute top-2.5 right-2.5 bg-white/95 backdrop-blur-sm text-[10px] font-semibold text-emerald-600 flex items-center gap-1 px-2 py-0.5 rounded-md shadow-sm">
            <ShieldCheck className="w-3 h-3 text-emerald-600" /> Verified
          </span>
        ) : null}

        {total > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => goTo(curImg - 1, e)}
              className="absolute left-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-black/40 text-white flex items-center justify-center backdrop-blur-sm hover:bg-black/60 transition cursor-pointer"
              aria-label="Previous image"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={(e) => goTo(curImg + 1, e)}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-black/40 text-white flex items-center justify-center backdrop-blur-sm hover:bg-black/60 transition cursor-pointer"
              aria-label="Next image"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1 items-center">
              {images.slice(0, 5).map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={(e) => goTo(i, e)}
                  className={`w-1.5 h-1.5 rounded-full transition-all cursor-pointer ${
                    i === curImg ? "bg-white scale-110" : "bg-white/50"
                  }`}
                  aria-label={`Slide ${i + 1}`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Content */}
      <div className="flex flex-col flex-1 p-3.5 gap-2.5">
        <div>
          <div className="flex items-baseline justify-between gap-1.5 mb-1">
            <span className="text-base font-bold text-gray-900 tracking-tight whitespace-nowrap">
              {formatCurrency(data.price)}
              {periodSuffix && data.price > 0 && (
                <span className="text-xs font-normal text-gray-500 ml-1">
                  {periodSuffix}
                </span>
              )}
            </span>
            <span className="text-[10px] text-orange-600 bg-orange-50 px-2 py-0.5 rounded font-medium shrink-0 border border-orange-200/50">
              {data.category}
            </span>
          </div>
          <Link href={slugController.getPropertyUrl(data.slug)}>
            <h3 className="text-xs font-semibold text-gray-800 line-clamp-2 leading-snug group-hover:text-orange-600 transition-colors">
              {data.title}
            </h3>
          </Link>
        </div>

        <div className="flex items-center gap-1.5 text-gray-500 text-[11px]">
          <MapPin className="w-3 h-3 text-orange-500 shrink-0" />
          <span className="truncate" title={fullAddress}>
            {fullAddress}
          </span>
        </div>

        {/* Specs row */}
        <div className="flex flex-wrap items-center gap-2.5 text-[11px] text-gray-600 border-t border-gray-100 pt-2">
          {data.bedrooms != null && data.bedrooms > 0 && (
            <span className="flex items-center gap-1">
              <BedDouble className="w-3 h-3 text-gray-400 shrink-0" />
              {data.bedrooms} {data.bedrooms === 1 ? "Bed" : "Beds"}
            </span>
          )}
          {data.bathrooms != null && data.bathrooms > 0 && (
            <span className="flex items-center gap-1">
              <Bath className="w-3 h-3 text-gray-400 shrink-0" />
              {data.bathrooms} {data.bathrooms === 1 ? "Bath" : "Baths"}
            </span>
          )}
          {data.areaSqFt > 0 && (
            <span className="flex items-center gap-1">
              <Maximize2 className="w-3 h-3 text-emerald-500 shrink-0" />
              {data.areaSqFt.toLocaleString("en-IN")} sq.ft
            </span>
          )}
        </div>

        {/* Contact actions matching AE */}
        <div className="flex items-center gap-1.5 mt-auto pt-1">
          {data.phone && (
            <button
              type="button"
              onClick={handleShowNumber}
              className="flex items-center justify-center gap-1 flex-1 py-1.5 rounded-md border border-gray-200 text-[11px] font-semibold text-gray-700 hover:bg-gray-50 transition cursor-pointer"
            >
              <Phone className="w-3.5 h-3.5 shrink-0 text-orange-500" />
              <span className="truncate">
                {showNumber ? `${data.countryCode} ${data.phone}` : "Show Number"}
              </span>
            </button>
          )}

          <Link
            href={slugController.getPropertyUrl(data.slug)}
            className="flex items-center justify-center gap-1 flex-1 py-1.5 rounded-md bg-orange-500 text-white text-[11px] font-semibold hover:bg-orange-600 transition"
          >
            <MessageCircle className="w-3.5 h-3.5 shrink-0" />
            <span>Enquire</span>
          </Link>

          {whatsappLink && (
            <a
              href={whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                e.stopPropagation();
                statService.trackEvent("property", data.slug, "whatsapp");
              }}
              className="flex items-center justify-center w-8 h-8 rounded-md bg-[#25D366] text-white hover:bg-[#20bd5b] transition shrink-0 font-bold text-xs"
              title="WhatsApp"
            >
              WA
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
