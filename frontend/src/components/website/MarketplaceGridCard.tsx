"use client";

import React from "react";
import Link from "next/link";
import { BadgeCheck, Clock, Heart, ImageIcon, MapPin, MessageSquare } from "lucide-react";
import type { MarketplaceListing } from "@/types";
import { slugController } from "@/controllers/slug.controller";
import { resolveMediaUrl } from "@/config/env";

interface MarketplaceGridCardProps {
  data: MarketplaceListing;
  isSaved?: boolean;
  onToggleSave?: (id: string) => void;
}

function formatCompactDate(dateString?: string): string {
  if (!dateString) return "";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "";
  const diffHours = Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60));
  if (diffHours < 1) return "Just now";
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffHours < 48) return "Yesterday";
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function formatConditionLabel(raw?: string): { label: string; tone: string } | null {
  if (!raw) return null;
  const c = raw.toLowerCase().trim();
  if (c === "new" || c === "brand new") {
    return {
      label: "New",
      tone: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
    };
  }
  return {
    label: "Used",
    tone: "bg-slate-100 text-slate-700 border-slate-200/90",
  };
}

/**
 * Polished, readable Marketplace card combining OLX / Facebook Marketplace clarity
 * with subtle AddressGuru India accents and crisp low-radius action buttons.
 */
export function MarketplaceGridCard({
  data,
  isSaved = false,
  onToggleSave,
}: MarketplaceGridCardProps) {
  const href = slugController.getMarketplaceUrl(data.slug);
  const images = Array.isArray(data.images) ? data.images.filter(Boolean) : [];
  const imageSrc = resolveMediaUrl(images[0], "/assets/marketPlace.png");
  const isFeatured = Boolean((data as any).paid || (data as any).isFeatured);
  const hasPrice = typeof data.price === "number" && data.price > 0;
  const formattedPrice = hasPrice ? `₹ ${new Intl.NumberFormat("en-IN").format(data.price)}` : "";
  const dateLabel = formatCompactDate(data.createdAt);
  const conditionBadge = formatConditionLabel(data.condition);

  return (
    <article className="group bg-white rounded-lg border border-slate-200 hover:border-slate-300 hover:shadow-[0_6px_18px_rgba(15,23,42,0.07)] transition-all overflow-hidden flex flex-col">
      {/* Crisp 4:3 Image Frame */}
      <div className="relative aspect-[4/3] w-full bg-slate-100 overflow-hidden">
        <Link href={href} className="block w-full h-full">
          <img
            src={imageSrc}
            alt={data.title}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
          />
        </Link>

        {isFeatured && (
          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-white/95 text-slate-800 border border-slate-200/80 text-[10px] font-semibold tracking-wide uppercase shadow-2xs pointer-events-none">
            Featured
          </span>
        )}

        {onToggleSave && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onToggleSave(String(data.id));
            }}
            aria-label={isSaved ? "Remove saved item" : "Save item"}
            className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/90 hover:bg-white border border-slate-200/60 flex items-center justify-center shadow-2xs transition cursor-pointer"
          >
            <Heart
              className={`w-4 h-4 transition ${
                isSaved ? "fill-[#FF6E04] text-[#FF6E04]" : "text-slate-600 group-hover:text-slate-900"
              }`}
            />
          </button>
        )}

        {images.length > 1 && (
          <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-900/65 text-white text-[10px] font-medium backdrop-blur-[2px] pointer-events-none">
            <ImageIcon className="w-3 h-3" />
            {images.length}
          </span>
        )}
      </div>

      {/* Readable Metadata Stack */}
      <div className="flex flex-col flex-1 p-2.5 sm:p-3.5 gap-1.5 sm:gap-2 min-w-0">
        {/* Price (full-width on mobile so numbers never truncate) + Condition */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-2 min-w-0">
          {hasPrice ? (
            <span className="text-[15px] sm:text-[17px] font-bold text-slate-900 tabular-nums leading-tight whitespace-nowrap">
              {formattedPrice}
            </span>
          ) : (
            <span className="text-[13px] sm:text-[13.5px] font-semibold text-slate-700 leading-tight truncate">
              Price on request
            </span>
          )}
          {conditionBadge && (
            <span
              className={`text-[10px] sm:text-[10.5px] font-semibold px-1.5 sm:px-2 py-0.5 rounded border shrink-0 self-start sm:self-auto ${conditionBadge.tone}`}
            >
              {conditionBadge.label}
            </span>
          )}
        </div>

        {/* Readable 2-line Title */}
        <Link href={href} className="block">
          <h3 className="text-[13px] sm:text-[14px] font-semibold text-slate-800 group-hover:text-[#e56200] transition-colors line-clamp-2 leading-[1.35] min-h-[2.45rem] sm:min-h-[2.7rem]">
            {data.title}
          </h3>
        </Link>

        {/* Category & Verification Row */}
        <div className="flex items-center justify-between gap-1.5 text-[11px] sm:text-[11.5px] text-slate-500 min-w-0">
          <span className="truncate">{data.category || "Marketplace"}</span>
          {data.isVerified && (
            <span
              className="hidden sm:inline-flex items-center gap-0.5 text-[11px] font-medium text-slate-600 shrink-0"
              title="Verified seller"
            >
              <BadgeCheck className="w-3.5 h-3.5 text-[#0876FE]" />
              Verified
            </span>
          )}
        </div>

        {/* Location & Date */}
        <div className="flex items-center justify-between gap-1.5 text-[11px] sm:text-[11.5px] text-slate-500 min-w-0">
          <span className="inline-flex items-center gap-1 truncate min-w-0">
            <MapPin className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">{data.city || "India"}</span>
          </span>
          {dateLabel && (
            <span className="hidden sm:inline-flex items-center gap-1 shrink-0 tabular-nums">
              <Clock className="w-3 h-3 text-slate-400 shrink-0" />
              {dateLabel}
            </span>
          )}
        </div>

        {/* Crisp Action Row (stacked cleanly on mobile so buttons never truncate) */}
        <div className="mt-auto pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2">
          <Link
            href={href}
            className="hidden sm:inline-flex flex-1 items-center justify-center h-8 px-2.5 rounded border border-slate-200 bg-slate-50 hover:border-slate-300 hover:bg-slate-100 text-[12px] font-semibold text-slate-800 transition whitespace-nowrap"
          >
            View Details
          </Link>
          <Link
            href={href}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded bg-[#FF6E04] hover:bg-[#e56200] text-white text-[12px] font-semibold transition whitespace-nowrap shrink-0"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Enquire
          </Link>
        </div>
      </div>
    </article>
  );
}
