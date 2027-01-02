"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Eye,
  Flag,
  Info,
  MessageCircle,
  Share2,
  ShieldCheck,
} from "lucide-react";
import CountryCodePhoneInput from "@/components/common/CountryCodePhoneInput";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { useToast } from "@/providers/ToastProvider";
import { DEFAULT_COUNTRY_CODE, validatePhoneDigits } from "@/utils/phone";

/**
 * Joins address, locality, and city without duplicating segments already present in `address`.
 */
export function buildDisplayAddress(
  address?: string,
  locality?: string,
  city?: string
): string {
  const parts: string[] = [];
  const pushUnique = (segment?: string) => {
    const clean = segment?.trim();
    if (!clean) return;
    const lower = clean.toLowerCase();
    const alreadyPresent = parts.some((p) => p.toLowerCase().includes(lower));
    if (!alreadyPresent) {
      parts.push(clean);
    }
  };
  pushUnique(address);
  pushUnique(locality);
  pushUnique(city);
  return parts.join(", ");
}

export function buildMapsUrl(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function OrangePinSvg({ className = "w-4 h-4 shrink-0" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="#FF6E04"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 0 1 0-5 2.5 2.5 0 0 1 0 5z" />
    </svg>
  );
}

/**
 * AE-style section heading with trailing hairline divider.
 */
export function DetailSectionHeader({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-3 mt-6 mb-3">
      <h2 className="text-[18px] md:text-[20px] font-bold text-[#323232] whitespace-nowrap">
        {title}
      </h2>
      <div className="h-[1px] flex-1 bg-gray-200" />
    </div>
  );
}

export function CheckBadgeIcon() {
  return (
    <span className="w-5 h-5 rounded-full bg-[#FFE9D9] text-[#FF6E04] flex items-center justify-center shrink-0">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 20 20"
        fill="currentColor"
        className="w-3.5 h-3.5"
        aria-hidden="true"
      >
        <path
          fillRule="evenodd"
          d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z"
          clipRule="evenodd"
        />
      </svg>
    </span>
  );
}

/**
 * Desktop top header matching AE listings: Title + verification badges + address with (View Map) + Views counter.
 */
export function ListingTopHeader({
  title,
  address,
  views,
  isVerified,
  isClaimed,
  isSold,
  soldLabel = "SOLD",
}: {
  title: string;
  address: string;
  views?: number;
  isVerified?: boolean;
  isClaimed?: boolean;
  isSold?: boolean;
  soldLabel?: string;
}) {
  return (
    <div className="hidden md:block pl-1 mt-1 mb-3 w-full">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[22px] md:text-[25px] font-bold text-[#323232] leading-tight">
              {title}
            </h1>
            {isVerified && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <CheckCircle2 className="w-3 h-3" /> Verified
              </span>
            )}
            {isClaimed && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                <ShieldCheck className="w-3 h-3" /> Claimed
              </span>
            )}
            {isSold && (
              <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-red-600 text-white uppercase tracking-wide">
                {soldLabel}
              </span>
            )}
          </div>
          {address && (
            <div className="flex flex-wrap items-center gap-1.5 mt-1.5 text-[13.5px] text-[#6B6E75]">
              <OrangePinSvg className="w-4 h-4 shrink-0" />
              <span>{address}</span>
              <a
                href={buildMapsUrl(address)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#FF6E04] font-semibold hover:underline ml-0.5"
              >
                (View Map)
              </a>
            </div>
          )}
        </div>

        <div className="shrink-0 flex items-center gap-2 pt-0.5">
          <span className="border border-gray-300 rounded-sm px-2.5 py-1 text-xs font-medium text-gray-600 bg-gray-50 flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5 text-gray-500" />
            {views || 0} Views
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * Mobile title & address header shown directly under the mobile image slider.
 */
export function MobileListingHeaderCard({
  title,
  address,
  views,
  isVerified,
  isClaimed,
  isSold,
  onShareClick,
  onReportClick,
  onClaimClick,
}: {
  title: string;
  address: string;
  views?: number;
  isVerified?: boolean;
  isClaimed?: boolean;
  isSold?: boolean;
  onShareClick: () => void;
  onReportClick: () => void;
  onClaimClick: () => void;
}) {
  return (
    <div className="md:hidden mb-3 p-3.5 bg-white border border-gray-200 rounded-xl">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-lg font-bold text-[#323232] leading-snug">{title}</h1>
        {isVerified && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3" /> Verified
          </span>
        )}
        {isClaimed && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
            <ShieldCheck className="w-3 h-3" /> Claimed
          </span>
        )}
        {isSold && (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-red-600 text-white uppercase">
            SOLD
          </span>
        )}
      </div>

      {address && (
        <div className="flex flex-wrap items-center gap-1.5 mt-1.5 text-xs text-[#6B6E75]">
          <OrangePinSvg className="w-3.5 h-3.5 shrink-0" />
          <span>{address}</span>
          <a
            href={buildMapsUrl(address)}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#FF6E04] font-semibold hover:underline"
          >
            (View Map)
          </a>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-2.5 border-t border-gray-100 text-xs text-gray-600">
        <span className="inline-flex items-center gap-1 border border-gray-200 rounded-sm px-2 py-0.5 bg-gray-50 font-medium">
          <Eye className="w-3.5 h-3.5 text-gray-500" />
          {views || 0} Views
        </span>

        <div className="flex items-center gap-3 font-medium">
          <button
            type="button"
            onClick={onShareClick}
            className="flex items-center gap-1 hover:text-[#FF6E04]"
          >
            <Share2 className="w-3.5 h-3.5" /> Share
          </button>
          <button
            type="button"
            onClick={onReportClick}
            className="flex items-center gap-1 hover:text-red-600"
          >
            <Flag className="w-3.5 h-3.5" /> Report
          </button>
          <button
            type="button"
            onClick={onClaimClick}
            className="flex items-center gap-1 hover:text-[#FF6E04]"
          >
            <ShieldCheck className="w-3.5 h-3.5" /> Claim
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * AE-style GetMoreInfo sidebar card with India (+91) phone validation.
 */
export function ListingEnquiryCard({
  listingId,
  listingTitle,
  listingSlug,
  listingType,
  defaultMessage,
  submitLabel = "Send Enquiry",
  disabled = false,
}: {
  listingId: string;
  listingTitle: string;
  listingSlug?: string;
  listingType: "property" | "marketplace";
  defaultMessage: string;
  submitLabel?: string;
  disabled?: boolean;
}) {
  const { submitEnquiry } = useClassifieds();
  const { showToast } = useToast();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [countryCode, setCountryCode] = useState(DEFAULT_COUNTRY_CODE);
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState(defaultMessage);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (disabled) return;
    if (!name.trim() || !email.trim()) {
      showToast("Please enter your name and email address", "error");
      return;
    }
    const err = validatePhoneDigits(phone, countryCode, "Phone number");
    if (err) {
      setPhoneError(err);
      showToast(err, "error");
      return;
    }
    setPhoneError(null);

    await submitEnquiry({
      listingId,
      listingTitle,
      listingSlug,
      listingType,
      senderName: name.trim(),
      senderEmail: email.trim(),
      senderPhone: `${countryCode} ${phone}`,
      message: message.trim() || defaultMessage,
    });
    setName("");
    setEmail("");
    setPhone("");
    setSubmitted(true);
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/70">
        <h3 className="text-[15px] font-bold text-[#323232]">Get More Information</h3>
        <p className="text-[11.5px] text-gray-500 mt-0.5">
          Send a direct enquiry and receive a quick callback.
        </p>
      </div>

      {submitted ? (
        <div className="p-5 text-center space-y-2">
          <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <p className="text-sm font-bold text-[#323232]">Enquiry Sent!</p>
          <p className="text-xs text-gray-500">
            Your enquiry has been shared with the contact person.
          </p>
          <button
            type="button"
            onClick={() => setSubmitted(false)}
            className="text-xs font-semibold text-[#FF6E04] hover:underline pt-1"
          >
            Send another message
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="p-4 space-y-3">
          <div>
            <label className="block text-[11px] font-semibold text-gray-600 mb-1">
              Your Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Rahul Sharma"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg outline-none focus:border-[#FF6E04]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-gray-600 mb-1">
              Email Address <span className="text-red-500">*</span>
            </label>
            <input
              type="email"
              required
              placeholder="e.g. rahul@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg outline-none focus:border-[#FF6E04]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-gray-600 mb-1">
              Phone Number <span className="text-red-500">*</span>
            </label>
            <CountryCodePhoneInput
              countryCode={countryCode}
              setCountryCode={setCountryCode}
              value={phone}
              onValueChange={(val) => {
                setPhone(val);
                if (phoneError) setPhoneError(null);
              }}
              error={phoneError || undefined}
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-gray-600 mb-1">
              Message
            </label>
            <textarea
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg outline-none focus:border-[#FF6E04] resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={disabled}
            className="w-full py-2.5 px-4 rounded-lg bg-[#FF6E04] hover:bg-[#e45f00] disabled:bg-gray-300 disabled:cursor-not-allowed text-white text-xs font-bold transition-colors"
          >
            {submitLabel}
          </button>
        </form>
      )}
    </div>
  );
}

export function UsefulInformationCard({
  title = "Useful Information",
  tips,
}: {
  title?: string;
  tips: string[];
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      <div className="flex items-center gap-2 mb-2.5">
        <span className="w-6 h-6 rounded-full bg-[#FFE9D9] text-[#FF6E04] flex items-center justify-center shrink-0">
          <Info className="w-3.5 h-3.5" />
        </span>
        <h3 className="text-sm font-bold text-[#323232]">{title}</h3>
      </div>
      <ul className="space-y-1.5 text-[12px] text-[#6B6E75] list-disc pl-4">
        {tips.map((tip, idx) => (
          <li key={idx} className="leading-relaxed">
            {tip}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SidebarAdBanner() {
  return (
    <div className="rounded-xl overflow-hidden border border-gray-200 bg-gray-50">
      <img
        src="/assets/ads-img-small.webp"
        alt="Featured Promotion on AddressGuru India"
        width={500}
        height={220}
        loading="lazy"
        decoding="async"
        className="w-full h-auto object-cover"
      />
    </div>
  );
}

export function MobileStickyEnquiryBar({
  priceText,
  subLabel,
  ctaLabel = "Enquire Now",
  disabled = false,
  onEnquire,
  whatsappHref,
}: {
  priceText: string;
  subLabel?: string;
  ctaLabel?: string;
  disabled?: boolean;
  onEnquire: () => void;
  whatsappHref: string;
}) {
  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-gray-200 px-3 py-2.5 flex items-center justify-between gap-2.5 shadow-[0_-4px_16px_rgba(0,0,0,0.08)]">
      <div className="min-w-0">
        {subLabel && (
          <p className="text-[10px] uppercase tracking-wide text-gray-500 font-semibold leading-none mb-0.5">
            {subLabel}
          </p>
        )}
        <p className="text-base font-extrabold text-[#323232] truncate">{priceText}</p>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat on WhatsApp"
          className="w-10 h-10 rounded-lg bg-[#EDFFE6] border border-[#25D366]/30 text-[#128C7E] flex items-center justify-center"
        >
          <MessageCircle className="w-4 h-4" />
        </a>
        <button
          type="button"
          disabled={disabled}
          onClick={onEnquire}
          className="px-4 py-2.5 rounded-lg bg-[#FF6E04] hover:bg-[#e45f00] disabled:bg-gray-300 text-white text-xs font-bold"
        >
          {ctaLabel}
        </button>
      </div>
    </div>
  );
}
