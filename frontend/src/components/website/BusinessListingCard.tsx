"use client";

import React, { useState, useRef } from "react";
import Link from "next/link";
import { isTrustedListing } from "@/utils/listingBadges";
import { MapPin, ChevronLeft, ChevronRight, Building2, Phone, MessageSquare, ShieldCheck } from "lucide-react";
import { BusinessListing } from "@/types";
import { EnquiryModal } from "@/components/common/Modals";
import { useToast } from "@/providers/ToastProvider";
import { useAuth } from "@/providers/AuthProvider";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { slugController } from "@/controllers/slug.controller";
import { statService } from "@/services/stat.service";
import { resolveMediaUrl } from "@/config/env";
import { GoldenStar } from "@/components/common/GoldenStar";

/* ─── Exact AE Badges & SVGs from BusinessCard.js & BusinessCardMobile.js ─── */

function AgVerifiedBadge({ mobile = false }: { mobile?: boolean }) {
  return (
    <span
      className={
        mobile
          ? "inline-flex items-center bg-[#EEF7FF] text-[#FF6E04] gap-1 py-0.5 px-1.5 text-[10px] rounded-full font-semibold border border-blue-100 shrink-0"
          : "flex items-center bg-[#EEF7FF] text-[#FF6E04] gap-1 py-1.5 px-2 text-[12px] rounded-full font-semibold shrink-0"
      }
    >
      <svg width={mobile ? 12 : 14} height={mobile ? 12 : 14} viewBox="0 0 16 16" fill="none">
        <circle cx="8" cy="8" r="8" fill="#FF6E04" />
        <path
          d="M13.7212 4.25825C13.3499 3.91381 12.747 3.91402 12.3752 4.25825L6.31744 9.87088L3.62503 7.37643C3.25325 7.03198 2.65061 7.03198 2.27883 7.37643C1.90706 7.72087 1.90706 8.27921 2.27883 8.62365L5.6442 11.7416C5.82998 11.9137 6.07357 12 6.31718 12C6.5608 12 6.80463 11.9139 6.9904 11.7416L13.7212 5.50546C14.0929 5.16125 14.0929 4.60267 13.7212 4.25825Z"
          fill="white"
        />
      </svg>
      <span>AG</span>
      <span className="text-black">Verified</span>
    </span>
  );
}

function TrustedBadge({ mobile = false }: { mobile?: boolean }) {
  return (
    <span
      className={
        mobile
          ? "inline-flex items-center bg-gradient-to-r from-[#FFF6DE] via-[#FCEAB0] to-[#F9DB7D] text-[#8A6A00] gap-0.5 py-0.5 px-1.5 text-[10px] rounded-full font-bold border border-[#E5C158] shrink-0 shadow-xs"
          : "flex items-center bg-gradient-to-r from-[#FFF6DE] via-[#FCEAB0] to-[#F9DB7D] text-[#8A6A00] gap-1 py-1 px-2.5 text-[12px] rounded-full font-bold border border-[#E5C158] shadow-xs shrink-0"
      }
    >
      <ShieldCheck size={mobile ? 10 : 14} className="text-[#B8860B]" strokeWidth={2.5} />
      <span>Trusted</span>
    </span>
  );
}

function AeStarSvg({ idSuffix, small = false }: { idSuffix: string; small?: boolean }) {
  return (
    <svg
      width={small ? 12 : 17}
      height={small ? 10 : 14}
      viewBox="0 0 17 16"
      fill="none"
      className="shrink-0"
    >
      <path
        d="M0.0107229 6.1024C0.129607 6.1024 0.248025 6.1024 0.36691 6.1024C2.3637 6.10517 4.36049 6.10701 6.35775 6.11345C6.45985 6.11391 6.49994 6.07709 6.52885 5.98872C6.81324 5.10965 7.0995 4.23104 7.38668 3.35289C7.70371 2.38362 8.02213 1.4148 8.33962 0.445979C8.38578 0.305603 8.43053 0.165228 8.48461 0C8.51352 0.0423427 8.53217 0.0602922 8.53916 0.0819238C8.89302 1.16028 9.24687 2.23864 9.59886 3.31746C9.88792 4.20297 10.176 5.08894 10.4614 5.9763C10.4949 6.08031 10.5471 6.11437 10.659 6.11391C12.722 6.10747 14.785 6.10563 16.848 6.10333C16.896 6.10333 16.9441 6.10793 17 6.13738C16.8802 6.22437 16.7608 6.31228 16.6401 6.39834C15.247 7.39293 13.8535 8.38661 12.46 9.3812C12.2493 9.5317 12.0409 9.68496 11.8292 9.83408C11.7737 9.8732 11.7584 9.9091 11.7812 9.97768C12.2134 11.2765 12.6428 12.5762 13.0731 13.8755C13.2983 14.5557 13.5248 15.236 13.7505 15.9162C13.757 15.936 13.7566 15.9586 13.7617 16C13.7169 15.9738 13.6866 15.9595 13.6605 15.9402C11.9798 14.7302 10.2991 13.5202 8.61982 12.3074C8.53357 12.2453 8.47762 12.2333 8.38018 12.3038C7.00952 13.2965 5.63465 14.2833 4.26072 15.2724C3.95675 15.4914 3.65371 15.7123 3.35021 15.9319C3.3199 15.954 3.2868 15.9728 3.23086 15.9807C3.26722 15.8638 3.30219 15.7464 3.34042 15.6304C3.80383 14.229 4.26772 12.8271 4.7316 11.4256C4.88964 10.9488 5.04489 10.4711 5.20714 9.99563C5.23464 9.91508 5.22345 9.87412 5.15352 9.82442C4.09568 9.07191 3.04018 8.31619 1.98374 7.56139C1.3674 7.12139 0.751069 6.68185 0.134736 6.2414C0.0885805 6.20826 0.0447565 6.17236 0 6.13784C0.00372971 6.12588 0.00745939 6.11391 0.0107229 6.1024Z"
        fill="white"
      />
      <defs>
        <linearGradient id={`gold_card_${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFF6B3" />
          <stop offset="35%" stopColor="#FFD700" />
          <stop offset="70%" stopColor="#E5A100" />
          <stop offset="100%" stopColor="#B8860B" />
        </linearGradient>
      </defs>
      <mask id={`mask_star_${idSuffix}`} maskUnits="userSpaceOnUse" x="0" y="0" width="17" height="16">
        <path
          d="M0.0107229 6.1024C0.129607 6.1024 0.248025 6.1024 0.36691 6.1024C2.3637 6.10517 4.36049 6.10701 6.35775 6.11345C6.45985 6.11391 6.49994 6.07709 6.52885 5.98872C6.81324 5.10965 7.0995 4.23104 7.38668 3.35289C7.70371 2.38362 8.02213 1.4148 8.33962 0.445979C8.38578 0.305603 8.43053 0.165228 8.48461 0C8.51352 0.0423427 8.53217 0.0602922 8.53916 0.0819238C8.89302 1.16028 9.24687 2.23864 9.59886 3.31746C9.88792 4.20297 10.176 5.08894 10.4614 5.9763C10.4949 6.08031 10.5471 6.11437 10.659 6.11391C12.722 6.10747 14.785 6.10563 16.848 6.10333C16.896 6.10333 16.9441 6.10793 17 6.13738C16.8802 6.22437 16.7608 6.31228 16.6401 6.39834C15.247 7.39293 13.8535 8.38661 12.46 9.3812C12.2493 9.5317 12.0409 9.68496 11.8292 9.83408C11.7737 9.8732 11.7584 9.9091 11.7812 9.97768C12.2134 11.2765 12.6428 12.5762 13.0731 13.8755C13.2983 14.5557 13.5248 15.236 13.7505 15.9162C13.757 15.936 13.7566 15.9586 13.7617 16C13.7169 15.9738 13.6866 15.9595 13.6605 15.9402C11.9798 14.7302 10.2991 13.5202 8.61982 12.3074C8.53357 12.2453 8.47762 12.2333 8.38018 12.3038C7.00952 13.2965 5.63465 14.2833 4.26072 15.2724C3.95675 15.4914 3.65371 15.7123 3.35021 15.9319C3.3199 15.954 3.2868 15.9728 3.23086 15.9807C3.26722 15.8638 3.30219 15.7464 3.34042 15.6304C3.80383 14.229 4.26772 12.8271 4.7316 11.4256C4.88964 10.9488 5.04489 10.4711 5.20714 9.99563C5.23464 9.91508 5.22345 9.87412 5.15352 9.82442C4.09568 9.07191 3.04018 8.31619 1.98374 7.56139C1.3674 7.12139 0.751069 6.68185 0.134736 6.2414C0.0885805 6.20826 0.0447565 6.17236 0 6.13784C0.00372971 6.12588 0.00745939 6.11391 0.0107229 6.1024Z"
          fill="#E5A100"
        />
      </mask>
      <g mask={`url(#mask_star_${idSuffix})`}>
        <path d="M18 13L4 1L1.5 0L-7 9L6.5 25L18 13Z" fill={`url(#gold_card_${idSuffix})`} />
      </g>
    </svg>
  );
}

/* ─── Exact AE Desktop WhatsApp Box (width=35 height=30, #EDFFE6 fill + #25D366 border) ─── */
function AeWhatsAppBoxSvg() {
  return (
    <svg className="cursor-pointer shrink-0" width="35" height="30" viewBox="0 0 40 40" fill="none">
      <rect x="0.5" y="0.5" width="39" height="39" rx="3.5" fill="#EDFFE6" stroke="#25D366" />
      <path
        d="M24.8671 21.3935C24.6343 21.2681 23.4707 20.6993 23.2476 20.6222C23.0246 20.5451 22.8791 20.5065 22.7143 20.7476C22.5494 20.9886 22.1034 21.5092 21.9676 21.6634C21.8318 21.8177 21.6961 21.8466 21.4536 21.7309C20.7453 21.4499 20.0896 21.0523 19.5142 20.5547C18.9945 20.0809 18.5498 19.5316 18.1954 18.9255C18.0596 18.6941 18.1954 18.5688 18.302 18.4531C18.4087 18.3374 18.5348 18.1735 18.6608 18.0385C18.7588 17.9197 18.8373 17.7863 18.8936 17.6432C18.9275 17.5811 18.9453 17.5115 18.9453 17.4408C18.9453 17.3701 18.9275 17.3005 18.8936 17.2383C18.8354 17.113 18.3602 15.9561 18.1663 15.4837C17.9723 15.0113 17.7784 15.0885 17.6329 15.0788H17.1772C17.058 15.0827 16.9408 15.1103 16.8325 15.16C16.7243 15.2096 16.6271 15.2804 16.5468 15.368C16.2844 15.6166 16.076 15.9158 15.9342 16.2474C15.7925 16.579 15.7204 16.9359 15.7226 17.2962C15.8037 18.1819 16.1405 19.0256 16.6923 19.7256C17.6934 21.2448 19.0732 22.4803 20.6973 23.312C21.2597 23.553 21.667 23.6976 22.0452 23.8133C22.5295 23.9558 23.0398 23.9888 23.5386 23.9097C23.8672 23.8433 24.1784 23.7096 24.4522 23.5171C24.726 23.3245 24.9565 23.0774 25.1289 22.7914C25.2884 22.4413 25.3391 22.0519 25.2744 21.6731C25.2162 21.567 25.061 21.5092 24.8186 21.3838L24.8671 21.3935ZM27.2526 12.765C25.6288 11.1476 23.4688 10.1723 21.1753 10.0207C18.8817 9.86921 16.6109 10.5518 14.7861 11.9414C12.9612 13.3309 11.7068 15.3327 11.2564 17.5736C10.8061 19.8145 11.1905 22.1418 12.3382 24.1218L11 29L16.0135 27.6889C17.4056 28.4312 18.9624 28.8156 20.5421 28.8072C22.4136 28.804 24.2421 28.2498 25.7972 27.2146C27.3522 26.1795 28.564 24.7096 29.2797 22.9905C29.9955 21.2714 30.1831 19.3801 29.8188 17.5551C29.4546 15.7302 28.5549 14.0533 27.2332 12.7361L27.2526 12.765ZM20.5518 27.2261C19.1416 27.2252 17.7578 26.8455 16.5468 26.1271L16.2559 25.9632L13.2789 26.7344L14.074 23.8422L13.9092 23.5819C13.1129 22.3374 12.6922 20.8921 12.697 19.4171C12.6977 17.8693 13.1598 16.3565 14.0251 15.0697C14.8904 13.783 16.1199 12.7801 17.5583 12.1879C18.9967 11.5956 20.5795 11.4406 22.1065 11.7424C23.6335 12.0442 25.0362 12.7892 26.1374 13.8834C26.8757 14.6053 27.4611 15.4668 27.8591 16.4172C28.2572 17.3676 28.4598 18.3877 28.4551 19.4171C28.45 21.4926 27.619 23.4818 26.1437 24.9503C24.6684 26.4189 22.6686 27.2474 20.5809 27.255L20.5518 27.2261Z"
        fill="#25D366"
      />
    </svg>
  );
}

function WhatsAppSolidIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" />
      <path d="M12 2C6.477 2 2 6.477 2 12c0 1.89.525 3.66 1.438 5.168L2 22l4.975-1.302A9.956 9.956 0 0 0 12 22c5.523 0 10-4.477 10-10S17.523 2 12 2zm0 18a7.952 7.952 0 0 1-4.073-1.117l-.292-.174-3.038.796.812-2.967-.19-.305A7.96 7.96 0 0 1 4 12c0-4.418 3.582-8 8-8s8 3.582 8 8-3.582 8-8 8z" />
    </svg>
  );
}

/* ─── AE BusinessCardMobile MiniSlider ─── */
function MobileMiniSlider({
  images,
  businessName,
  logo,
  detailHref,
}: {
  images?: string[];
  businessName: string;
  logo?: string;
  detailHref: string;
}) {
  const [cur, setCur] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const imgs = (images || [])
    .filter(Boolean)
    .map((img) => resolveMediaUrl(img, "/assets/bannerImg.png"));
  const resolvedLogo = logo ? resolveMediaUrl(logo, "") : "";
  const total = imgs.length;

  const goTo = (n: number, e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (total === 0) return;
    setCur((n + total) % total);
  };

  if (total === 0) {
    return (
      <Link
        href={detailHref}
        className="relative w-full h-full min-h-[160px] bg-gray-100 flex items-center justify-center overflow-hidden block"
      >
        {resolvedLogo ? (
          <img src={resolvedLogo} alt={businessName} className="w-full h-full object-contain p-2" />
        ) : (
          <Building2 size={28} className="text-gray-300" />
        )}
      </Link>
    );
  }

  return (
    <div
      className="relative w-full h-full min-h-[160px] overflow-hidden bg-gray-100 group select-none"
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchStartX.current;
        if (Math.abs(dx) > 30) goTo(cur + (dx < 0 ? 1 : -1));
        touchStartX.current = null;
      }}
    >
      <Link href={detailHref} className="block w-full h-full">
        <div
          className="flex h-full w-full transition-transform duration-300 ease-in-out"
          style={{ transform: `translateX(-${cur * 100}%)` }}
        >
          {imgs.map((img, i) => (
            <div key={i} className="relative flex-shrink-0 w-full h-full min-h-[160px]">
              <img
                src={img}
                alt={`${businessName} ${i + 1}`}
                className="w-full h-full object-cover"
              />
            </div>
          ))}
        </div>
      </Link>

      {total > 1 && (
        <div className="absolute top-1.5 left-1/2 -translate-x-1/2 z-10 bg-black/60 text-white pointer-events-none px-2 py-0.5 rounded-full text-[9px] font-medium">
          {cur + 1}/{total}
        </div>
      )}

      {total > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => goTo(cur - 1, e)}
            aria-label="Previous image"
            className="absolute left-1 top-1/2 -translate-y-1/2 z-10 w-5 h-5 rounded-full bg-black/40 hover:bg-black/60 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronLeft size={12} />
          </button>
          <button
            type="button"
            onClick={(e) => goTo(cur + 1, e)}
            aria-label="Next image"
            className="absolute right-1 top-1/2 -translate-y-1/2 z-10 w-5 h-5 rounded-full bg-black/40 hover:bg-black/60 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronRight size={12} />
          </button>
        </>
      )}
    </div>
  );
}

/**
 * Exact 1:1 AE `BusinessCard.js` (Desktop) + `BusinessCardMobile.js` (Mobile)
 */
export function BusinessListingCard({
  listing,
  index = 0,
}: {
  listing: BusinessListing;
  index?: number;
  isFilledCall?: boolean;
}) {
  const [showNumber, setShowNumber] = useState(false);
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const { showToast } = useToast();
  const { canRevealPhone, registerPhoneReveal, openLoginModal } = useAuth();
  const { submitEnquiry } = useClassifieds();

  const catObj = typeof listing.category === "object" ? listing.category : null;
  const categoryName = catObj ? catObj.name : String(listing.category);
  const subCatName =
    typeof listing.subCategory === "object"
      ? listing.subCategory?.name
      : listing.subCategory;
  const isTrusted = isTrustedListing(listing);
  const detailHref = slugController.getBusinessUrl(listing.slug);
  const isFilledCallMobile = index % 2 === 0;

  const phoneFull = `${listing.countryCode || "+91"} ${listing.mobileNumber}`;
  const waMsg = encodeURIComponent(
    `Hi\nI am looking for *${categoryName}*.\nI found your business *${listing.businessName}* on *AddressGuru India*.`
  );
  const toTagLabels = (val: unknown): string[] => {
    if (!Array.isArray(val)) return [];
    return val
      .map((item) => {
        if (typeof item === "string") return item.trim();
        if (item && typeof item === "object") {
          const obj = item as Record<string, unknown>;
          return String(obj.name || obj.label || obj.title || "").trim();
        }
        return "";
      })
      .filter((s) => Boolean(s) && !/^\d+$/.test(s));
  };
  const facilityTags = toTagLabels(listing.facilities);
  const serviceTags = toTagLabels(listing.services);
  const courseTags = toTagLabels(listing.courses);
  const rawLogo =
    listing.logo && listing.logo !== "/assets/addressguru_logo.png"
      ? resolveMediaUrl(listing.logo, "")
      : "";
  const firstImage = listing.images?.[0] ? resolveMediaUrl(listing.images[0], "") : "";
  const cardImage = rawLogo || firstImage || "";
  const businessInitials = (listing.businessName || "AG")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || "")
    .join("");
  const amenities = [...facilityTags, ...serviceTags, ...courseTags].slice(0, 2);

  const handleDesktopShowNumber = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (showNumber) return;
    if (!canRevealPhone()) {
      showToast("Please sign in to reveal more contact numbers.", "error");
      openLoginModal();
      return;
    }
    registerPhoneReveal();
    setShowNumber(true);
    statService.trackEvent("business", listing.slug, "call");
  };

  const handleMobileCall = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!canRevealPhone() && !showNumber) {
      showToast("Please sign in to view business phone numbers.", "error");
      openLoginModal();
      return;
    }
    if (!showNumber) {
      registerPhoneReveal();
      setShowNumber(true);
    }
    statService.trackEvent("business", listing.slug, "call");
    if (typeof window !== "undefined" && listing.mobileNumber) {
      window.location.href = `tel:${listing.countryCode || "+91"}${listing.mobileNumber}`;
    }
  };

  return (
    <>
      {/* ─── MOBILE CARD: exact AE BusinessCardMobile.js ─── */}
      <div className="md:hidden w-full max-w-full bg-white p-2.5 border-b border-gray-100 flex gap-2.5 items-stretch transition-colors">
        <div className="w-[110px] sm:w-[120px] flex-shrink-0 self-stretch rounded-[3px] overflow-hidden bg-gray-100 relative min-h-[160px]">
          <MobileMiniSlider
            images={listing.images}
            businessName={listing.businessName}
            logo={listing.logo}
            detailHref={detailHref}
          />
        </div>

        <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
          <div className="flex flex-col">
            <Link href={detailHref}>
              <h3 className="font-bold text-[14px] text-gray-900 leading-snug line-clamp-1 hover:text-orange-600 transition-colors capitalize">
                {listing.businessName}
              </h3>
            </Link>

            {listing.businessAddress && (
              <div className="flex items-center gap-1 text-[10px] text-gray-500 font-medium uppercase mt-0.5 truncate tracking-wide">
                <MapPin size={10} className="text-gray-500 shrink-0" />
                <span className="truncate">{listing.businessAddress}</span>
              </div>
            )}

            {(listing.rating > 0 || listing.reviewCount > 0 || listing.isVerified) && (
              <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                {listing.rating > 0 && (
                  <>
                    <div className="flex items-center gap-1 bg-[#3D8727] text-white px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0">
                      <span>{listing.rating.toFixed(1)}</span>
                      <AeStarSvg idSuffix={`mob-${listing.id}`} small />
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <GoldenStar key={s} size={11} filled={s <= Math.round(listing.rating)} />
                      ))}
                    </div>
                  </>
                )}
                {listing.reviewCount > 0 && (
                  <span className="text-[10px] text-gray-400 font-normal shrink-0">
                    {listing.reviewCount} Review{listing.reviewCount > 1 ? "s" : ""}
                  </span>
                )}
                {listing.isVerified && <AgVerifiedBadge mobile />}
                {isTrusted && <TrustedBadge mobile />}
              </div>
            )}

            {(subCatName || listing.locality) && (
              <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                {subCatName && (
                  <span className="inline-flex items-center border border-gray-200 rounded-full px-2 py-0.5 text-[10px] text-gray-700 bg-white font-medium shrink-0">
                    {subCatName}
                  </span>
                )}
                {listing.locality && (
                  <span className="inline-flex items-center border border-gray-200 rounded-full px-2 py-0.5 text-[10px] text-gray-600 bg-white shrink-0">
                    {listing.locality}
                  </span>
                )}
              </div>
            )}

            {amenities.length > 0 && (
              <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                {amenities.map((item, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center border border-gray-200 rounded-full px-2 py-0.5 text-[10px] text-gray-700 bg-white truncate max-w-[110px]"
                  >
                    {item}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 mt-2 w-full">
            <button
              type="button"
              onClick={handleMobileCall}
              className={`flex-1 min-w-0 h-[30px] active:scale-95 px-1.5 rounded-[3px] font-bold text-[11px] tracking-wide flex items-center justify-center gap-1 shadow-2xs transition-all uppercase whitespace-nowrap border border-[#FF6200] cursor-pointer ${
                isFilledCallMobile || showNumber
                  ? "bg-[#FF6200] hover:bg-[#e65800] text-white"
                  : "bg-white hover:bg-orange-50 text-[#FF6200]"
              }`}
              aria-label="Call Now"
            >
              <Phone
                size={11}
                fill={isFilledCallMobile || showNumber ? "white" : "#FF6200"}
                stroke="none"
                className="shrink-0"
              />
              <span className="truncate">{showNumber ? phoneFull : "CALL NOW"}</span>
            </button>

            <button
              type="button"
              onClick={() => setEnquiryOpen(true)}
              className="flex-1 min-w-0 h-[30px] bg-white hover:bg-gray-50 active:scale-95 border border-gray-800 text-gray-900 px-1.5 rounded-[3px] font-bold text-[11px] tracking-wide flex items-center justify-center gap-1 transition-all uppercase whitespace-nowrap cursor-pointer"
              aria-label="Enquire Now"
            >
              <MessageSquare size={11} className="text-gray-900 shrink-0" />
              <span className="truncate">ENQUIRE NOW</span>
            </button>

            <a
              href={`https://wa.me/${(listing.countryCode || "+91").replace("+", "")}${listing.mobileNumber || ""}?text=${waMsg}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                e.stopPropagation();
                statService.trackEvent("business", listing.slug, "whatsapp");
              }}
              className="w-[30px] h-[30px] shrink-0 border border-[#25D366] text-[#25D366] bg-white hover:bg-green-50 active:scale-95 rounded-[3px] flex items-center justify-center transition-all shadow-2xs"
              aria-label="WhatsApp"
            >
              <WhatsAppSolidIcon size={14} />
            </a>
          </div>
        </div>
      </div>

      {/* ─── DESKTOP CARD: exact AE BusinessCard.js ─── */}
      <div className="max-md:max-w-full md:px-3 px-2 rounded-lg hidden md:block md:border-none">
        <div className="md:w-[98%] max-md:p-[1px]">
          <div className="relative flex md:gap-4 gap-3">
            {/* Left Image/Logo Box matching AE md:w-[160px] md:h-[185px] 2xl:w-[190px] 2xl:h-[210px] */}
            <Link
              href={detailHref}
              className="md:w-[160px] md:h-[185px] 2xl:w-[190px] 2xl:h-[210px] border border-gray-200 rounded-md overflow-hidden bg-slate-50 shrink-0 flex items-center justify-center"
            >
              {cardImage ? (
                <img
                  src={cardImage}
                  alt={`${listing.businessName} logo`}
                  className={
                    rawLogo
                      ? "w-full h-full object-contain p-2 bg-white"
                      : "w-full h-full object-cover"
                  }
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-orange-50 to-slate-100 text-slate-600 px-3 text-center">
                  <div className="w-12 h-12 rounded-xl bg-white border border-orange-200 shadow-xs flex items-center justify-center text-[#FF6E04] font-bold text-lg mb-2">
                    {businessInitials || "AG"}
                  </div>
                  <span className="text-[11px] font-medium text-slate-500 line-clamp-1">
                    {categoryName || "Business"}
                  </span>
                </div>
              )}
            </Link>

            {/* Center Content matching AE exact spacing & order */}
            <div className="flex flex-col md:gap-2 2xl:gap-2 min-w-0 flex-1">
              {/* Row 1: Title ONLY */}
              <div className="flex justify-between items-center">
                <Link
                  href={detailHref}
                  className="md:whitespace-nowrap text-xl flex items-center gap-2 capitalize leading-5 font-semibold text-black hover:text-[#FF6E04] transition-colors truncate"
                >
                  <span title={listing.businessName} className="truncate">
                    {listing.businessName}
                  </span>
                </Link>
              </div>

              {/* Row 2: Address with gray MapPin */}
              <address className="not-italic text-xs truncate 2xl:text-[12px] text-gray-700 flex items-center gap-1">
                <MapPin size={16} className="text-gray-700 shrink-0" aria-hidden="true" />
                <span title={listing.businessAddress} className="truncate">
                  {listing.businessAddress}
                </span>
              </address>

              {/* Row 3: Green Rating Box + Golden Stars + Count + AG Verified + Trusted */}
              <div className="flex items-center md:gap-3 gap-2 my-1 flex-wrap">
                {listing.rating > 0 && (
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="flex gap-1 bg-[#3D8727] items-center text-white md:px-1.5 px-1 py-[1px] text-xs rounded md:text-sm shrink-0">
                      <span>{listing.rating.toFixed(1)}</span>
                      <AeStarSvg idSuffix={`desk-${listing.id}`} />
                    </div>
                    <div className="flex items-center gap-0.5" title={`${listing.rating.toFixed(1)} out of 5 stars`}>
                      {[1, 2, 3, 4, 5].map((s) => (
                        <GoldenStar key={s} size={14} filled={s <= Math.round(listing.rating)} />
                      ))}
                    </div>
                  </div>
                )}
                {listing.reviewCount > 0 && (
                  <p className="text-xs 2xl:text-[13px] whitespace-nowrap text-gray-500">
                    {listing.reviewCount} Ratings
                  </p>
                )}
                {listing.isVerified && <AgVerifiedBadge />}
                {isTrusted && <TrustedBadge />}
              </div>

              {/* Row 4: Facilities & Services Tags (showing both facilities & services + courses fallback) */}
              {(facilityTags.length > 0 || serviceTags.length > 0 || courseTags.length > 0) && (
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] md:text-[12px] font-medium">
                  {facilityTags.slice(0, 2).map((tag, idx) => (
                    <span
                      key={`fac-${idx}`}
                      title={`Facility: ${tag}`}
                      className="inline-flex items-center gap-1 px-2 py-0.5 border border-emerald-200 bg-emerald-50/70 text-emerald-800 rounded-md truncate max-w-[150px]"
                    >
                      {tag}
                    </span>
                  ))}
                  {serviceTags.slice(0, 2).map((tag, idx) => (
                    <span
                      key={`srv-${idx}`}
                      title={`Service: ${tag}`}
                      className="inline-flex items-center gap-1 px-2 py-0.5 border border-gray-200 bg-gray-50 text-gray-700 rounded-md truncate max-w-[150px]"
                    >
                      {tag}
                    </span>
                  ))}
                  {facilityTags.length === 0 &&
                    serviceTags.length === 0 &&
                    courseTags.slice(0, 3).map((tag, idx) => (
                      <span
                        key={`crs-${idx}`}
                        title={tag}
                        className="inline-flex items-center gap-1 px-2 py-0.5 border border-gray-200 bg-gray-50 text-gray-700 rounded-md truncate max-w-[150px]"
                      >
                        {tag}
                      </span>
                    ))}
                </div>
              )}

              {/* Row 5: Single-line truncated description */}
              <p className="text-[12px] font-[400] truncate text-gray-900 max-w-md max-md:hidden 2xl:text-[12px] 2xl:max-w-lg">
                {listing.description}
              </p>

              {/* Row 6: Action Buttons (150px SHOW NUMBER, 150px ENQUIRE NOW, 35x30 WhatsApp Box) */}
              <div className="flex gap-3 items-center max-md:hidden mt-1">
                <button
                  type="button"
                  onClick={handleDesktopShowNumber}
                  className={`w-[150px] h-[30px] rounded-[4px] border border-[#FF6E04] text-[14px] font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap px-2 ${
                    showNumber
                      ? "bg-[#FF6E04] text-white"
                      : "bg-[#fff] text-[#FF6E04] hover:drop-shadow-lg"
                  }`}
                >
                  <svg width="17" height="17" viewBox="0 0 17 17" fill="none" className="shrink-0">
                    <path
                      d="M15.5541 12.977C15.5541 13.2318 15.4975 13.4938 15.3771 13.7487C15.2568 14.0035 15.101 14.2442 14.8957 14.4708C14.5488 14.8531 14.1665 15.1292 13.7346 15.3062C13.3098 15.4832 12.8497 15.5752 12.3541 15.5752C11.632 15.5752 10.8603 15.4053 10.0461 15.0584C9.23196 14.7115 8.4178 14.2442 7.61072 13.6566C6.79656 13.0619 6.02488 12.4035 5.28859 11.6743C4.55939 10.938 3.90098 10.1664 3.31337 9.35927C2.73283 8.55219 2.26558 7.74511 1.92575 6.94511C1.58593 6.13803 1.41602 5.36634 1.41602 4.63006C1.41602 4.14864 1.50097 3.68847 1.67088 3.26369C1.8408 2.83183 2.10982 2.43536 2.48504 2.08138C2.93814 1.63536 3.43372 1.41589 3.95761 1.41589C4.15585 1.41589 4.35408 1.45837 4.53107 1.54333C4.71514 1.62828 4.87797 1.75572 5.0054 1.93979L6.64789 4.25484C6.77532 4.43183 6.86736 4.59466 6.93107 4.75041C6.99479 4.89909 7.03019 5.04776 7.03019 5.18227C7.03019 5.35219 6.98063 5.5221 6.88152 5.68493C6.78948 5.84776 6.65497 6.01767 6.48505 6.18759L5.947 6.74688C5.86912 6.82476 5.83372 6.91679 5.83372 7.03007C5.83372 7.0867 5.84081 7.13626 5.85496 7.1929C5.8762 7.24954 5.89744 7.29201 5.9116 7.33449C6.03904 7.56812 6.2585 7.87255 6.57001 8.24069C6.88859 8.60883 7.22842 8.98405 7.59656 9.35927C7.97886 9.7345 8.34701 10.0814 8.72223 10.4C9.09037 10.7115 9.3948 10.9239 9.6355 11.0513C9.6709 11.0655 9.71338 11.0867 9.76294 11.108C9.81958 11.1292 9.87621 11.1363 9.93993 11.1363C10.0603 11.1363 10.1523 11.0938 10.2302 11.0159L10.7683 10.4849C10.9452 10.3079 11.1152 10.1734 11.278 10.0885C11.4408 9.98936 11.6036 9.93981 11.7806 9.93981C11.9152 9.93981 12.0567 9.96813 12.2125 10.0318C12.3683 10.0956 12.5311 10.1876 12.7081 10.3079L15.0514 11.9717C15.2355 12.0991 15.363 12.2478 15.4408 12.4248C15.5116 12.6018 15.5541 12.7788 15.5541 12.977Z"
                      fill={showNumber ? "white" : "none"}
                      stroke={showNumber ? "white" : "#FF6E04"}
                      strokeMiterlimit="10"
                    />
                  </svg>
                  <span className="truncate">{showNumber ? phoneFull : "SHOW NUMBER"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setEnquiryOpen(true)}
                  className="w-[150px] h-[38px] rounded-[4px] bg-[#0876FE] hover:bg-blue-700 text-white text-[14px] font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-all hover:drop-shadow-lg whitespace-nowrap px-3"
                >
                  <svg width="16" height="17" viewBox="0 0 18 19" fill="none" className="shrink-0">
                    <path
                      d="M6.375 14.946H6C3 14.946 1.5 14.196 1.5 10.446V6.69604C1.5 3.69604 3 2.19604 6 2.19604H12C15 2.19604 16.5 3.69604 16.5 6.69604V10.446C16.5 13.446 15 14.946 12 14.946H11.625C11.3925 14.946 11.1675 15.0585 11.025 15.246L9.9 16.746C9.405 17.406 8.595 17.406 8.1 16.746L6.975 15.246C6.855 15.081 6.5775 14.946 6.375 14.946Z"
                      stroke="white"
                      strokeWidth="1.5"
                      strokeMiterlimit="10"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path d="M5.25 6.69604H12.75" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M5.25 10.446H9.75" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <span>ENQUIRE NOW</span>
                </button>

                <a
                  href={`https://wa.me/${(listing.countryCode || "+91").replace("+", "")}${listing.mobileNumber || ""}?text=${waMsg}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => statService.trackEvent("business", listing.slug, "whatsapp")}
                  title="WhatsApp"
                >
                  <AeWhatsAppBoxSvg />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      <EnquiryModal
        isOpen={enquiryOpen}
        onClose={() => setEnquiryOpen(false)}
        listingTitle={listing.businessName}
        onSubmit={async (formData) => {
          await submitEnquiry({
            listingId: listing.id,
            listingTitle: listing.businessName,
            listingSlug: listing.slug,
            listingType: "business",
            senderName: formData.name,
            senderEmail: formData.email,
            senderPhone: formData.phone,
            message: formData.message,
          });
        }}
      />
    </>
  );
}
