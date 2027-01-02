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
  MessageSquare,
  Heart,
} from "lucide-react";
import { PropertyListing } from "@/types";
import { useAuth } from "@/providers/AuthProvider";
import { useToast } from "@/providers/ToastProvider";
import { slugController } from "@/controllers/slug.controller";
import { formatCurrency, formatDeduplicatedAddress } from "@/utils/formatters";
import { statService } from "@/services/stat.service";
import { resolveMediaUrl } from "@/config/env";

function WhatsAppIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.82 14.01c-.24.68-1.41 1.3-1.95 1.38-.5.07-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.17-4.94-4.37-.14-.19-1.18-1.57-1.18-2.99 0-1.42.74-2.12 1.01-2.41.26-.29.58-.36.77-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.82 2 .89 2.14.07.14.12.31.02.5-.1.19-.14.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.3-.13.59.17.29.74 1.22 1.59 1.98 1.09.97 2.01 1.27 2.3 1.42.29.14.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.39-.24.65-.14.26.1 1.68.79 1.97.94.29.14.48.22.55.34.07.12.07.69-.17 1.37z" />
    </svg>
  );
}

interface CardProps {
  data: PropertyListing & { stateName?: string; paid?: boolean; isFeatured?: boolean };
  isSaved?: boolean;
  onToggleSave?: (id: string) => void;
}

function usePropertyCardState(data: CardProps["data"]) {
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

  const badgeStyle =
    data.listingType === "For Sale"
      ? "bg-[#169B4A] text-white"
      : data.listingType === "For Lease"
        ? "bg-[#2563EB] text-white"
        : "bg-[#EA7B15] text-white";

  const periodSuffix =
    data.pricePeriod === "monthly"
      ? "/month"
      : data.pricePeriod === "yearly"
        ? "/year"
        : "";

  const fullAddress = formatDeduplicatedAddress([
    data.locality || data.address,
    data.city,
    data.stateName,
  ]);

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

  return {
    curImg,
    showNumber,
    images,
    total,
    goTo,
    badgeStyle,
    periodSuffix,
    fullAddress,
    handleShowNumber,
    whatsappLink,
  };
}

export function PropertyCardDesktop({ data, isSaved = false, onToggleSave }: CardProps) {
  const {
    curImg,
    showNumber,
    images,
    total,
    goTo,
    badgeStyle,
    periodSuffix,
    fullAddress,
    handleShowNumber,
    whatsappLink,
  } = usePropertyCardState(data);

  return (
    <article className="w-full bg-white border border-gray-200/80 rounded-2xl shadow-[0_2px_10px_rgba(15,23,42,0.04)] hover:shadow-[0_12px_28px_rgba(15,23,42,0.09)] hover:border-[#E8C16D]/80 transition-all duration-300 overflow-hidden group flex flex-col">
      {/* Image Carousel */}
      <div className="relative w-full overflow-hidden bg-slate-100 aspect-[16/10]">
        {images.length > 0 ? (
          <Link href={slugController.getPropertyUrl(data.slug)} className="block w-full h-full">
            <img
              src={images[curImg]}
              alt={data.title}
              width={420}
              height={262}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500"
            />
          </Link>
        ) : (
          <Link
            href={slugController.getPropertyUrl(data.slug)}
            className="flex items-center justify-center w-full h-full text-slate-300"
          >
            <Building2 className="w-12 h-12" />
          </Link>
        )}

        {/* Top-left Listing Type + Featured/Verified pills (restrained palette) */}
        <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 z-10">
          <span
            className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-900/80 text-white backdrop-blur-xs"
          >
            {data.listingType}
          </span>
          {(data.paid || data.isFeatured) ? (
            <span className="bg-white/95 text-slate-800 text-[10px] font-semibold px-2 py-0.5 rounded-md">
              Featured
            </span>
          ) : data.isVerified ? (
            <span className="bg-white/95 text-[10px] font-semibold text-slate-700 flex items-center gap-0.5 px-2 py-0.5 rounded-md">
              <ShieldCheck className="w-3 h-3 text-slate-600" /> Verified
            </span>
          ) : null}
        </div>

        {/* Top-right Save Heart button */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onToggleSave?.(String(data.id));
          }}
          aria-label={isSaved ? "Remove from saved properties" : "Save property"}
          className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-black/30 hover:bg-black/45 backdrop-blur-xs flex items-center justify-center transition cursor-pointer"
        >
          <Heart
            className={`w-4 h-4 transition ${
              isSaved ? "fill-[#FBBF24] text-[#FBBF24]" : "text-white"
            }`}
          />
        </button>

        {/* Carousel controls */}
        {total > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => goTo(curImg - 1, e)}
              className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/40 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 backdrop-blur-xs hover:bg-black/60 transition cursor-pointer"
              aria-label="Previous image"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={(e) => goTo(curImg + 1, e)}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/40 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 backdrop-blur-xs hover:bg-black/60 transition cursor-pointer"
              aria-label="Next image"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex gap-1.5 items-center bg-black/20 backdrop-blur-[2px] px-2 py-1 rounded-full">
              {images.slice(0, 5).map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={(e) => goTo(i, e)}
                  className={`rounded-full transition-all cursor-pointer ${
                    i === curImg ? "w-2 h-2 bg-white" : "w-1.5 h-1.5 bg-white/55"
                  }`}
                  aria-label={`Slide ${i + 1}`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Card Body */}
      <div className="flex flex-col flex-1 p-2.5 sm:p-3 gap-1.5 min-w-0">
        {/* Price (full-width on mobile so numbers never truncate!) + Category Tag */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-2 min-w-0">
          <div className="flex items-baseline gap-1 min-w-0">
            <span className="text-[15px] sm:text-[17px] font-bold text-[#0F172A] tracking-tight tabular-nums whitespace-nowrap">
              {formatCurrency(data.price)}
            </span>
            {periodSuffix && data.price > 0 && (
              <span className="text-[11px] sm:text-xs font-medium text-gray-500 shrink-0">
                {periodSuffix}
              </span>
            )}
          </div>
          {data.category && (
            <span className="text-[10px] font-medium text-slate-600 bg-slate-100 border border-slate-200 px-1.5 sm:px-2 py-0.5 rounded shrink-0 self-start sm:self-auto max-w-full sm:max-w-[115px] truncate">
              {data.category}
            </span>
          )}
        </div>

        {/* Title */}
        <Link href={slugController.getPropertyUrl(data.slug)}>
          <h3 className="text-[13.5px] font-semibold text-slate-900 line-clamp-1 leading-snug group-hover:text-slate-600 transition-colors">
            {data.title}
          </h3>
        </Link>

        {/* Location */}
        <div className="flex items-center gap-1.5 text-slate-500 text-xs">
          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="truncate" title={fullAddress}>
            {fullAddress || "India"}
          </span>
        </div>

        {/* Specs Row */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 min-h-[20px]">
          {data.areaSqFt > 0 && (
            <span className="flex items-center gap-1 font-medium tabular-nums">
              <Maximize2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              {data.areaSqFt.toLocaleString("en-IN")} sq.ft
            </span>
          )}
          {data.bedrooms != null && data.bedrooms > 0 && (
            <span className="flex items-center gap-1">
              <BedDouble className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              {data.bedrooms} BHK
            </span>
          )}
          {data.bathrooms != null && data.bathrooms > 0 && (
            <span className="flex items-center gap-1">
              <Bath className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              {data.bathrooms} Bath
            </span>
          )}
        </div>

        {/* Action Buttons: stacked cleanly on mobile so Phone Number never squishes; single row on desktop */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 mt-auto pt-2 border-t border-slate-100">
          {data.phone ? (
            <button
              type="button"
              onClick={handleShowNumber}
              aria-label="Show phone number"
              className="flex items-center justify-center gap-1.5 w-full sm:w-auto sm:flex-1 h-8 rounded border border-slate-300 bg-white text-[12px] sm:text-[11px] font-semibold text-slate-700 hover:border-orange-300 hover:text-[#e56200] hover:bg-orange-50/40 transition cursor-pointer px-2 min-w-0 whitespace-nowrap"
            >
              <Phone className="w-3.5 h-3.5 sm:w-3 sm:h-3 shrink-0 text-[#FF6E04]" />
              <span className="tabular-nums truncate">
                {showNumber ? `${data.countryCode} ${data.phone}` : "Show Number"}
              </span>
            </button>
          ) : (
            <Link
              href={slugController.getPropertyUrl(data.slug)}
              className="flex items-center justify-center w-full sm:w-auto sm:flex-1 h-8 rounded border border-slate-300 bg-white text-[12px] sm:text-[11px] font-semibold text-slate-700 hover:bg-slate-50 transition px-2"
            >
              Details
            </Link>
          )}

          <div className="flex items-center gap-1.5 w-full sm:w-auto sm:flex-1">
            <Link
              href={slugController.getPropertyUrl(data.slug)}
              className="flex items-center justify-center gap-1 flex-1 h-8 rounded bg-[#FF6E04] hover:bg-[#e56200] text-white text-[12px] sm:text-[11px] font-semibold transition px-2 whitespace-nowrap"
            >
              <MessageSquare className="w-3 h-3 shrink-0" />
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
                aria-label="WhatsApp"
                title="Chat on WhatsApp"
                className="flex items-center justify-center w-8 h-8 rounded bg-[#25D366] hover:bg-[#1FB857] text-white transition shrink-0"
              >
                <WhatsAppIcon className="w-4 h-4" />
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

export function PropertyCardList({ data, isSaved = false, onToggleSave }: CardProps) {
  const {
    curImg,
    showNumber,
    images,
    badgeStyle,
    periodSuffix,
    fullAddress,
    handleShowNumber,
    whatsappLink,
  } = usePropertyCardState(data);

  return (
    <article className="w-full bg-white border border-gray-200 rounded-xl hover:shadow-md hover:border-gray-300 transition-all overflow-hidden group flex flex-col sm:flex-row">
      <div className="relative w-full sm:w-[240px] h-[168px] shrink-0 bg-slate-100 overflow-hidden">
        {images.length > 0 ? (
          <Link href={slugController.getPropertyUrl(data.slug)} className="block w-full h-full">
            <img
              src={images[curImg]}
              alt={data.title}
              width={240}
              height={168}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
            />
          </Link>
        ) : (
          <Link
            href={slugController.getPropertyUrl(data.slug)}
            className="flex items-center justify-center w-full h-full text-slate-300"
          >
            <Building2 className="w-10 h-10" />
          </Link>
        )}
        <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-900/80 text-white">
            {data.listingType}
          </span>
          {(data.paid || data.isFeatured) && (
            <span className="bg-white/95 text-slate-800 text-[10px] font-semibold px-2 py-0.5 rounded-md">
              Featured
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onToggleSave?.(String(data.id));
          }}
          aria-label={isSaved ? "Remove from saved" : "Save property"}
          className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-black/35 hover:bg-black/50 flex items-center justify-center cursor-pointer"
        >
          <Heart className={`w-3.5 h-3.5 ${isSaved ? "fill-[#FBBF24] text-[#FBBF24]" : "text-white"}`} />
        </button>
      </div>

      <div className="flex-1 min-w-0 p-3.5 flex flex-col justify-between gap-2">
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-baseline gap-1">
              <span className="text-lg font-bold text-[#0F172A] tabular-nums">
                {formatCurrency(data.price)}
              </span>
              {periodSuffix && data.price > 0 && (
                <span className="text-xs text-gray-500 font-medium">{periodSuffix}</span>
              )}
            </div>
            {data.category && (
              <span className="text-[10px] font-semibold text-slate-700 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-md">
                {data.category}
              </span>
            )}
          </div>
          <Link href={slugController.getPropertyUrl(data.slug)}>
            <h3 className="text-base font-semibold text-slate-900 group-hover:text-slate-600 transition-colors line-clamp-1">
              {data.title}
            </h3>
          </Link>
          <div className="flex items-center gap-1.5 text-slate-500 text-xs">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">{fullAddress || "India"}</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 pt-1">
            {data.areaSqFt > 0 && (
              <span className="flex items-center gap-1 font-medium tabular-nums">
                <Maximize2 className="w-3.5 h-3.5 text-slate-400" />
                {data.areaSqFt.toLocaleString("en-IN")} sq.ft
              </span>
            )}
            {data.bedrooms != null && data.bedrooms > 0 && (
              <span className="flex items-center gap-1">
                <BedDouble className="w-3.5 h-3.5 text-slate-400" />
                {data.bedrooms} BHK
              </span>
            )}
            {data.bathrooms != null && data.bathrooms > 0 && (
              <span className="flex items-center gap-1">
                <Bath className="w-3.5 h-3.5 text-slate-400" />
                {data.bathrooms} Bath
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 sm:max-w-[340px] pt-2 border-t border-slate-100">
          {data.phone ? (
            <button
              type="button"
              onClick={handleShowNumber}
              aria-label="Show phone number"
              className="flex items-center justify-center gap-1.5 flex-1 h-8 rounded border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:border-orange-300 hover:text-[#e56200] hover:bg-orange-50/40 transition cursor-pointer px-3"
            >
              <Phone className="w-3.5 h-3.5 text-[#FF6E04]" />
              <span className="truncate tabular-nums">
                {showNumber ? `${data.countryCode} ${data.phone}` : "Show Number"}
              </span>
            </button>
          ) : null}
          <Link
            href={slugController.getPropertyUrl(data.slug)}
            className="flex items-center justify-center gap-1.5 flex-1 h-8 rounded bg-[#FF6E04] hover:bg-[#e56200] text-white text-xs font-semibold transition px-3"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Enquire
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
              aria-label="WhatsApp"
              className="flex items-center justify-center w-8 h-8 rounded bg-[#25D366] hover:bg-[#1FB857] text-white transition shrink-0"
            >
              <WhatsAppIcon className="w-4 h-4" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
