"use client";

import React from "react";
import Link from "next/link";
import { MapPin, Clock, CheckCircle2 } from "lucide-react";
import { MarketplaceListing } from "@/types";
import { slugController } from "@/controllers/slug.controller";
import { resolveMediaUrl } from "@/config/env";

interface RecentListingCardProps {
  data?: MarketplaceListing;
  href?: string;
  title?: string;
  image?: string;
  priceAmount?: number;
  pricePeriod?: string;
  isNegotiable?: boolean;
  condition?: string;
  city?: string;
  categoryLabel?: string;
  subCategoryLabel?: string;
  createdAt?: string;
  isVerified?: boolean;
  width?: string;
}

function formatTimeAgo(dateString?: string) {
  if (!dateString) return "Recently added";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "Recently added";
  const diffHours = Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60));
  if (diffHours < 1) return "Just now";
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffHours < 48) return "Yesterday";
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`;
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function RecentListingCard({
  data,
  href,
  title,
  image,
  priceAmount,
  pricePeriod,
  isNegotiable,
  condition,
  city,
  categoryLabel,
  subCategoryLabel,
  createdAt,
  isVerified = true,
  width,
}: RecentListingCardProps) {
  const finalHref = href || (data ? slugController.getMarketplaceUrl(data.slug) : "/marketplace");
  const finalTitle = title ?? data?.title ?? "Untitled Listing";
  const finalImage = resolveMediaUrl(
    image ?? data?.images?.[0],
    "/assets/marketPlace.png"
  );
  const finalPrice = priceAmount ?? data?.price;
  const finalCondition = condition ?? data?.condition;
  const finalCity = city ?? data?.city;
  const finalCategory = categoryLabel ?? data?.category;
  const finalCreatedAt = createdAt ?? data?.createdAt;
  const finalVerified = data ? Boolean(data.isVerified) : isVerified;

  const formattedPrice =
    typeof finalPrice === "number" && finalPrice > 0
      ? new Intl.NumberFormat("en-IN").format(finalPrice)
      : null;

  return (
    <Link
      href={finalHref}
      style={width ? { width } : undefined}
      className={`block ${
        width
          ? "min-w-[180px]"
          : data
            ? "w-full"
            : "w-[180px] md:w-[200px] 2xl:min-w-[240px]"
      } h-[355px] rounded-xl shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden flex-shrink-0 bg-white border border-gray-100 group`}
    >
      {/* Image Section matching AE h-[200px] */}
      <div className="w-full h-[195px] bg-gray-100 relative overflow-hidden">
        <img
          src={finalImage}
          alt={finalTitle}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />

        {(data as any)?.paid || (data as any)?.isFeatured ? (
          <span className="absolute top-2 left-2 bg-amber-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full uppercase shadow-2xs">
            Featured
          </span>
        ) : finalCondition ? (
          <span className="absolute top-2 left-2 bg-white/95 backdrop-blur-sm text-[11px] font-semibold text-gray-800 px-2 py-0.5 rounded-full capitalize shadow-2xs">
            {finalCondition}
          </span>
        ) : null}

        {finalCity && (
          <span className="absolute top-2 right-2 bg-black/65 backdrop-blur-sm text-white text-[10px] font-medium px-2 py-0.5 rounded-full flex items-center gap-1">
            <MapPin className="w-2.5 h-2.5" />
            {finalCity}
          </span>
        )}
      </div>

      {/* Content Section matching AE h-[160px] */}
      <div className="h-[160px] px-3 py-3 flex flex-col justify-between">
        <div className="space-y-1.5">
          {formattedPrice ? (
            <div className="flex items-baseline gap-1 flex-wrap">
              <span className="text-sm font-semibold text-gray-400">₹</span>
              <span className="text-lg font-bold text-gray-900 tracking-tight">
                {formattedPrice}
                {pricePeriod === "monthly" ? "/mo" : ""}
              </span>
              {isNegotiable && (
                <span className="text-[10px] text-emerald-600 font-medium bg-emerald-50 px-1.5 py-0.5 rounded">
                  Negotiable
                </span>
              )}
            </div>
          ) : (
            <span className="inline-flex items-center text-xs font-semibold text-orange-600 bg-orange-50 px-2 py-1 rounded-md">
              Enquire for Price
            </span>
          )}

          <h3 className="text-sm font-medium text-gray-800 line-clamp-2 leading-snug group-hover:text-[#FF6E04] transition-colors">
            {finalTitle}
          </h3>

          {finalCategory && (
            <p className="text-xs text-gray-400 font-normal truncate">
              in {finalCategory}
              {subCategoryLabel ? ` › ${subCategoryLabel}` : ""}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-gray-50">
          <div className="flex items-center gap-1 text-gray-400 text-[11px]">
            <Clock className="w-3 h-3" />
            <span>{formatTimeAgo(finalCreatedAt)}</span>
          </div>

          {finalVerified && (
            <span className="text-[10px] text-blue-600 font-semibold flex items-center gap-0.5">
              <CheckCircle2 className="w-3 h-3" />
              Verified
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
