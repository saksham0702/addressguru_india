"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Flag,
  Layers,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  Share2,
  ShieldCheck,
  Tag,
} from "lucide-react";
import { DetailMobileHeader } from "@/components/website/Header";
import { useWebsiteDetailChrome } from "@/components/website/WebsiteChromeContext";
import { ListingImageGallery } from "@/components/website/ListingImageGallery";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";
import {
  ClaimModal,
  EnquiryModal,
  ReportModal,
  ShareModal,
} from "@/components/common/Modals";
import {
  DetailSectionHeader,
  ListingEnquiryCard,
  ListingTopHeader,
  MobileListingHeaderCard,
  MobileStickyEnquiryBar,
  OrangePinSvg,
  SidebarAdBanner,
  UsefulInformationCard,
  buildDisplayAddress,
  buildMapsUrl,
} from "@/components/website/ListingDetailPrimitives";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { marketplaceService } from "@/services/marketplace.service";
import { catalogService } from "@/services/catalog.service";
import { statService } from "@/services/stat.service";
import { ListingReviewsSection } from "@/components/website/ListingReviewsSection";
import { useAuth } from "@/providers/AuthProvider";
import { useToast } from "@/providers/ToastProvider";
import { SimpleNotFoundContent } from "@/components/common/SimpleNotFoundContent";
import { daysAgo, formatCurrency } from "@/utils/formatters";
import { MarketplaceListing } from "@/types";

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value?: string | number | null;
}) {
  if (value === undefined || value === null || value === "") return null;
  return (
    <div className="p-3 rounded-xl bg-gray-50 border border-gray-100 flex items-center gap-2.5">
      <span className="w-8 h-8 rounded-lg bg-white border border-gray-200 text-[#FF6E04] flex items-center justify-center shrink-0">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-[10.5px] uppercase tracking-wide font-semibold text-gray-500">
          {label}
        </p>
        <p className="text-[13px] font-bold text-[#323232] truncate capitalize">
          {value}
        </p>
      </div>
    </div>
  );
}

function PriceDisplayCard({
  priceText,
  condition,
  isNegotiable,
  isSold,
  className = "",
}: {
  priceText: string;
  condition: string;
  isNegotiable?: boolean;
  isSold?: boolean;
  className?: string;
}) {
  return (
    <div className={`bg-gray-50 rounded-xl p-4 border border-gray-100 ${className}`}>
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
          Asking Price
        </span>
        <span
          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
            isNegotiable
              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
              : "bg-white text-gray-600 border border-gray-200"
          }`}
        >
          {isNegotiable ? "Negotiable" : "Fixed Price"}
        </span>
      </div>

      <div className="flex items-baseline gap-2">
        <span className="text-3xl font-extrabold text-[#323232]">{priceText}</span>
        {isSold && (
          <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-red-600 text-white uppercase">
            SOLD
          </span>
        )}
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        <span className="px-2.5 py-0.5 rounded bg-orange-50 border border-orange-200 text-[#FF6E04] text-[11px] font-semibold capitalize">
          Condition: {condition}
        </span>
      </div>
    </div>
  );
}

export default function MarketplaceDetailPage() {
  useWebsiteDetailChrome(true);

  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const isPreview = searchParams.get("preview") === "true";
  const slug = Array.isArray(params?.slug) ? params.slug[0] : params?.slug;

  const { marketplaceItems, loading, submitEnquiry } = useClassifieds();
  const { authReady, user, canRevealPhone, registerPhoneReveal, openLoginModal } = useAuth();
  const { showToast } = useToast();

  const [phoneRevealed, setPhoneRevealed] = useState(false);
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [claimOpen, setClaimOpen] = useState(false);
  const [fetchedItem, setFetchedItem] = useState<(MarketplaceListing & { address?: string; isClaimed?: boolean }) | null>(null);
  const [fetchingPreview, setFetchingPreview] = useState(false);
  const viewTrackedRef = useRef<string | null>(null);

  const cachedItem = useMemo(() => {
    if (!slug) return undefined;
    return marketplaceItems.find((m) => m.slug === slug || m.id === slug) as
      | (MarketplaceListing & { address?: string; isClaimed?: boolean })
      | undefined;
  }, [marketplaceItems, slug]);

  useEffect(() => {
    if (!authReady || !slug) return;
    if (cachedItem && !isPreview) return;
    let active = true;
    setFetchingPreview(true);
    marketplaceService
      .getItemBySlug(slug, isPreview)
      .then((res) => {
        if (active) {
          setFetchedItem(
            res ? (res as MarketplaceListing & { address?: string; isClaimed?: boolean }) : null
          );
        }
      })
      .catch(() => {
        if (active) setFetchedItem(null);
      })
      .finally(() => {
        if (active) setFetchingPreview(false);
      });
    return () => {
      active = false;
    };
  }, [slug, cachedItem, isPreview, authReady, user?.id]);

  const item = fetchedItem || cachedItem || undefined;

  useEffect(() => {
    if (item?.slug && !isPreview && viewTrackedRef.current !== item.slug) {
      viewTrackedRef.current = item.slug;
      statService.trackEvent("marketplace", item.slug, "view");
    }
  }, [item?.slug, isPreview]);

  if ((!authReady || loading || fetchingPreview) && !item) {
    return (
      <div className="w-full mx-auto bg-white md:px-5 px-3 py-6 space-y-4">
        <div className="h-5 w-64 bg-gray-100 rounded animate-pulse" />
        <div className="h-8 w-3/4 bg-gray-100 rounded animate-pulse" />
        <div className="h-[260px] w-full bg-gray-100 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (!item) {
    return (
      <div className="py-14 px-4">
        <SimpleNotFoundContent
          title="Listing Not Found"
          description="This marketplace listing does not exist, is awaiting approval, or has been removed."
        />
      </div>
    );
  }

  const displayAddress = buildDisplayAddress(item.address, item.locality, item.city);
  const mktPriceType = String((item as any).priceType || "").toLowerCase();
  const priceText =
    (item as any).isFree || mktPriceType === "free"
      ? "Free"
      : mktPriceType === "contact" || mktPriceType === "contact_for_price"
        ? "Contact for Price"
        : formatCurrency(item.price, "₹");
  const digits = (item.phone || "").replace(/\D/g, "");
  const maskedPhone = `${item.countryCode || "+91"} ******${digits.slice(-4) || "0000"}`;
  const fullPhone = `${item.countryCode || "+91"} ${item.phone}`;
  const whatsappNumber = `${(item.countryCode || "+91").replace(/\D/g, "")}${digits}`;
  const whatsappHref = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    `Hi ${item.contactName}, is "${item.title}" listed on AddressGuru India still available?`
  )}`;
  const memberYear = item.createdAt
    ? new Date(item.createdAt).getFullYear()
    : new Date().getFullYear();

  const handleRevealPhone = () => {
    if (phoneRevealed) return;
    if (!canRevealPhone()) {
      openLoginModal();
      return;
    }
    registerPhoneReveal();
    setPhoneRevealed(true);
    if (item?.slug) statService.trackEvent("marketplace", item.slug, "call");
  };

  const breadcrumbs = [
    { label: "Marketplace", href: "/marketplace" },
    { label: item.city, href: `/marketplace?city=${encodeURIComponent(item.city)}` },
    { label: item.title },
  ];

  const defaultMessage = `Hi ${item.contactName}, I am interested in buying "${item.title}" listed at ${priceText}. Is it still available?`;

  const isUnapproved =
    item.status !== "approved" || (item as any).isPublished === false;

  return (
    <>
      {isUnapproved && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 text-center text-xs font-semibold text-amber-900">
          Preview Mode — This marketplace listing is currently{" "}
          <span className="uppercase">{item.status}</span>
          {(item as any).isPublished === false ? " (Unpublished)" : ""} and only visible to you /
          admins until approved &amp; published.
        </div>
      )}
      <DetailMobileHeader onShareClick={() => setShareOpen(true)} />

      {/* Mobile Breadcrumbs */}
      <div className="md:hidden w-[98%] mx-auto my-2 px-2">
        <Breadcrumbs items={breadcrumbs} />
      </div>

      {/* Main AE Container */}
      <div className="w-full mx-auto bg-white md:px-5 px-2 pb-24 md:pb-8 md:pt-2 max-md:mt-1 rounded-sm">
        {/* Desktop Breadcrumbs */}
        <div className="hidden md:block my-3">
          <Breadcrumbs items={breadcrumbs} />
        </div>

        {/* Top Title + Address Header (Desktop) */}
        <ListingTopHeader
          title={item.title}
          address={displayAddress}
          views={item.views}
          isVerified={item.isVerified}
          isClaimed={item.isClaimed}
          isSold={item.isSold}
          soldLabel="SOLD"
        />

        {/* Two-Column Split (AE 64.5% Left / 34% Right) */}
        <div className="flex w-full justify-between max-md:flex-col md:mt-1 gap-5 md:gap-0">
          {/* Left Column */}
          <div className="w-full md:w-[64.5%]">
            <ListingImageGallery
              images={item.images}
              title={item.title}
              mode="slider"
              compact
              className="mb-3"
            />

            {/* Mobile Top Title + Address Card */}
            <MobileListingHeaderCard
              title={item.title}
              address={displayAddress}
              views={item.views}
              isVerified={item.isVerified}
              isClaimed={item.isClaimed}
              isSold={item.isSold}
              onShareClick={() => setShareOpen(true)}
              onReportClick={() => setReportOpen(true)}
              onClaimClick={() => setClaimOpen(true)}
            />

            {/* Mobile Price Display */}
            <PriceDisplayCard
              priceText={priceText}
              condition={item.condition}
              isNegotiable={item.isNegotiable}
              isSold={item.isSold}
              className="md:hidden mb-3"
            />

            {/* Key Details Grid */}
            <DetailSectionHeader title="Key Details" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              <InfoRow
                icon={<Tag className="w-4 h-4" />}
                label="Category"
                value={item.category}
              />
              <InfoRow
                icon={<Layers className="w-4 h-4" />}
                label="Sub Category"
                value={item.subCategory}
              />
              <InfoRow
                icon={<Package className="w-4 h-4" />}
                label="Condition"
                value={item.condition}
              />
              <InfoRow
                icon={<MapPin className="w-4 h-4" />}
                label="Locality"
                value={item.locality}
              />
              <InfoRow
                icon={<MapPin className="w-4 h-4" />}
                label="City"
                value={item.city}
              />
              <InfoRow
                icon={<Calendar className="w-4 h-4" />}
                label="Posted"
                value={daysAgo(item.createdAt)}
              />
              {item.specs &&
                Object.entries(item.specs).map(([k, v]) => (
                  <InfoRow
                    key={k}
                    icon={<CheckCircle2 className="w-4 h-4" />}
                    label={k}
                    value={
                      typeof v === "string" || typeof v === "number"
                        ? String(v)
                        : v && typeof v === "object"
                        ? JSON.stringify(v)
                        : ""
                    }
                  />
                ))}
              {(!item.specs || Object.keys(item.specs).length === 0) &&
                (item as any).additionalFields &&
                typeof (item as any).additionalFields === "object" &&
                !Array.isArray((item as any).additionalFields) &&
                Object.entries((item as any).additionalFields).map(([k, v]) => {
                  const strVal = Array.isArray(v)
                    ? v.join(", ")
                    : typeof v === "string" || typeof v === "number"
                      ? String(v)
                      : "";
                  if (!strVal) return null;
                  return (
                    <InfoRow
                      key={k}
                      icon={<CheckCircle2 className="w-4 h-4" />}
                      label={k}
                      value={strVal}
                    />
                  );
                })}
            </div>

            {/* Description */}
            <DetailSectionHeader title="Description" />
            <div className="bg-gray-50 rounded-xl p-4 border border-gray-100 text-[14.5px] leading-relaxed text-[#4E5157] whitespace-pre-line">
              {item.description}
            </div>

            {/* Location Card */}
            <DetailSectionHeader title="Location" />
            <div className="bg-gray-50 rounded-xl p-4 border border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <OrangePinSvg className="w-4 h-4 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-[#323232]">{displayAddress}</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {item.locality}, {item.city}
                  </p>
                </div>
              </div>
              <a
                href={buildMapsUrl(displayAddress)}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 inline-flex items-center justify-center px-3.5 py-2 rounded-lg bg-white border border-gray-200 text-xs font-bold text-[#FF6E04] hover:border-[#FF6E04] transition-colors"
              >
                View Map
              </a>
            </div>

            {/* Overview */}
            <DetailSectionHeader title="Overview" />
            <p className="text-[13.5px] leading-relaxed text-[#6B6E75]">
              {item.title} is listed in{" "}
              <span className="font-semibold text-[#323232]">{item.category}</span> at{" "}
              {priceText} in{" "}
              <span className="font-semibold text-[#323232]">
                {item.locality}, {item.city}
              </span>
              . Inspect the product carefully and coordinate directly with the seller via
              AddressGuru India Marketplace.
            </p>

            <div className="mt-6">
              <ListingReviewsSection
                listingType="marketplace"
                listingId={item.id}
                listingSlug={item.slug}
                listingTitle={item.title}
                initialRating={item.rating}
                initialReviewCount={item.reviewCount}
              />
            </div>
          </div>

          {/* Right Sidebar (34%) */}
          <div className="w-full md:w-[34%] flex flex-col gap-4">
            {/* Desktop Price Card */}
            <PriceDisplayCard
              priceText={priceText}
              condition={item.condition}
              isNegotiable={item.isNegotiable}
              isSold={item.isSold}
              className="hidden md:block"
            />

            {/* AE SellerCard */}
            <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#323232]">Seller Information</h3>
                {item.isVerified && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <CheckCircle2 className="w-3 h-3" /> Verified Seller
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-full bg-orange-50 border border-orange-200 text-[#FF6E04] font-bold text-base flex items-center justify-center shrink-0 uppercase">
                    {(item.contactName || "S").charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#323232] truncate">
                      {item.contactName}
                    </p>
                    <p className="text-xs text-gray-500">Member since {memberYear}</p>
                  </div>
                </div>
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => statService.trackEvent("marketplace", item.slug, "whatsapp")}
                  aria-label="Chat on WhatsApp"
                  className="w-9 h-9 rounded-full bg-[#EDFFE6] text-[#25D366] flex items-center justify-center shrink-0 hover:scale-105 transition-transform"
                >
                  <MessageCircle className="w-4 h-4" />
                </a>
              </div>

              <div className="bg-gray-50 rounded-lg px-3 py-2.5 border border-gray-100 flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-[#323232]">
                  <Phone className="w-3.5 h-3.5 text-[#FF6E04]" />
                  {phoneRevealed ? (
                    <a href={`tel:${fullPhone}`} className="hover:text-[#FF6E04]">
                      {fullPhone}
                    </a>
                  ) : (
                    <span>{maskedPhone}</span>
                  )}
                </div>
                {!phoneRevealed && (
                  <button
                    type="button"
                    onClick={handleRevealPhone}
                    className="px-2.5 py-1 rounded bg-[#FF6E04] hover:bg-[#e45f00] text-white text-[11px] font-bold transition-colors"
                  >
                    Show Number
                  </button>
                )}
              </div>

              <div className="pt-2 border-t border-gray-100 flex items-center justify-between text-xs font-medium text-gray-600">
                <button
                  type="button"
                  onClick={() => setShareOpen(true)}
                  className="flex items-center gap-1 hover:text-[#FF6E04]"
                >
                  <Share2 className="w-3.5 h-3.5" /> Share
                </button>
                <button
                  type="button"
                  onClick={() => setReportOpen(true)}
                  className="flex items-center gap-1 hover:text-red-600"
                >
                  <Flag className="w-3.5 h-3.5" /> Report Listing
                </button>
                <button
                  type="button"
                  onClick={() => setClaimOpen(true)}
                  className="flex items-center gap-1 hover:text-[#FF6E04]"
                >
                  <ShieldCheck className="w-3.5 h-3.5" /> Claim
                </button>
              </div>
            </div>

            {/* Inline Enquiry Form */}
            <ListingEnquiryCard
              listingId={item.id}
              listingTitle={item.title}
              listingSlug={item.slug}
              listingType="marketplace"
              defaultMessage={defaultMessage}
              disabled={item.isSold}
            />

            {/* Useful Information */}
            <UsefulInformationCard
              tips={[
                "Meet the seller at a safe public location during daylight hours.",
                "Inspect the item thoroughly and verify serial/warranty details before paying.",
                "Avoid sending advance UPI/bank payments without verifying the product in person.",
              ]}
            />

            {/* Ad Banner */}
            <SidebarAdBanner />
          </div>
        </div>
      </div>

      {/* Mobile Fixed Sticky Bar */}
      <MobileStickyEnquiryBar
        priceText={priceText}
        subLabel={item.isNegotiable ? "Negotiable" : "Fixed Price"}
        disabled={item.isSold}
        onEnquire={() => setEnquiryOpen(true)}
        whatsappHref={whatsappHref}
      />

      {/* Modals */}
      <EnquiryModal
        isOpen={enquiryOpen}
        onClose={() => setEnquiryOpen(false)}
        listingTitle={item.title}
        onSubmit={async (data) => {
          await submitEnquiry({
            listingId: item.id,
            listingTitle: item.title,
            listingSlug: item.slug,
            listingType: "marketplace",
            senderName: data.name,
            senderEmail: data.email,
            senderPhone: data.phone,
            message: data.message,
          });
        }}
      />

      <ShareModal
        isOpen={shareOpen}
        onClose={() => setShareOpen(false)}
        title={item.title}
      />

      <ReportModal
        isOpen={reportOpen}
        onClose={() => setReportOpen(false)}
        listingTitle={item.title}
        onSubmit={async (payload) => {
          await catalogService.submitReport("marketplace", item.slug, payload);
          showToast("Thank you. Our moderation team has received your report.");
        }}
      />

      <ClaimModal
        isOpen={claimOpen}
        onClose={() => setClaimOpen(false)}
        listingTitle={item.title}
        onRequireLogin={openLoginModal}
        onSubmit={async (data) => {
          await catalogService.submitClaim({
            listingId: item.id,
            listingTitle: item.title,
            listingSlug: item.slug,
            listingModel: "Marketplace",
            claimantName: data.name,
            claimantEmail: data.email,
            countryCode: data.countryCode,
            claimantPhone: data.phone,
            verificationReason: data.reason,
            idProofImage: data.idProofImage,
          });
          showToast("Claim submitted and pending review! Check your email for 2-step verification instructions.");
        }}
      />
    </>
  );
}
