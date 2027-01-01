"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Bath,
  BedDouble,
  Building2,
  Calendar,
  Compass,
  Flag,
  Home,
  Layers,
  MapPin,
  Maximize2,
  MessageCircle,
  Phone,
  Share2,
  ShieldCheck,
  Sofa,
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
  CheckBadgeIcon,
  DetailSectionHeader,
  ListingEnquiryCard,
  ListingTopHeader,
  MobileListingHeaderCard,
  MobileStickyEnquiryBar,
  SidebarAdBanner,
  UsefulInformationCard,
  buildDisplayAddress,
} from "@/components/website/ListingDetailPrimitives";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { propertyService } from "@/services/property.service";
import { catalogService } from "@/services/catalog.service";
import { statService } from "@/services/stat.service";
import { ListingReviewsSection } from "@/components/website/ListingReviewsSection";
import { useAuth } from "@/providers/AuthProvider";
import { useToast } from "@/providers/ToastProvider";
import { SimpleNotFoundContent } from "@/components/common/SimpleNotFoundContent";
import { daysAgo, formatCurrency } from "@/utils/formatters";
import { PropertyListing } from "@/types";

interface DetailTileProps {
  icon: React.ReactNode;
  label: string;
  value?: string | number | null;
}

function DetailTile({ icon, label, value }: DetailTileProps) {
  if (value === undefined || value === null || value === "") return null;
  return (
    <div className="bg-[#FFF9F6] border border-[#FFE9D9] rounded-xl p-3 flex items-center gap-2.5">
      <span className="w-8 h-8 rounded-lg bg-white border border-[#FFE9D9] text-[#FF6E04] flex items-center justify-center shrink-0">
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

export default function PropertyDetailPage() {
  useWebsiteDetailChrome(true);

  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const isPreview = searchParams.get("preview") === "true";
  const slug = Array.isArray(params?.slug) ? params.slug[0] : params?.slug;

  const { properties, loading, submitEnquiry } = useClassifieds();
  const { authReady, user, canRevealPhone, registerPhoneReveal, openLoginModal } = useAuth();
  const { showToast } = useToast();

  const [phoneRevealed, setPhoneRevealed] = useState(false);
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [claimOpen, setClaimOpen] = useState(false);
  const [fetchedProperty, setFetchedProperty] = useState<(PropertyListing & { isClaimed?: boolean }) | null>(null);
  const [fetchingPreview, setFetchingPreview] = useState(false);

  const cachedProperty = useMemo(() => {
    if (!slug) return undefined;
    return properties.find((p) => p.slug === slug || p.id === slug) as
      | (PropertyListing & { isClaimed?: boolean })
      | undefined;
  }, [properties, slug]);
  const viewTrackedRef = useRef<string | null>(null);

  useEffect(() => {
    if (!authReady || !slug) return;
    if (cachedProperty && !isPreview) return;
    let active = true;
    setFetchingPreview(true);
    propertyService
      .getPropertyBySlug(slug, isPreview)
      .then((res) => {
        if (active) setFetchedProperty(res ? (res as PropertyListing & { isClaimed?: boolean }) : null);
      })
      .catch(() => {
        if (active) setFetchedProperty(null);
      })
      .finally(() => {
        if (active) setFetchingPreview(false);
      });
    return () => {
      active = false;
    };
  }, [slug, cachedProperty, isPreview, authReady, user?.id]);

  const property = fetchedProperty || cachedProperty || undefined;

  useEffect(() => {
    if (property?.slug && !isPreview && viewTrackedRef.current !== property.slug) {
      viewTrackedRef.current = property.slug;
      statService.trackEvent("property", property.slug, "view");
    }
  }, [property?.slug, isPreview]);

  if ((!authReady || loading || fetchingPreview) && !property) {
    return (
      <div className="w-full mx-auto bg-white md:px-5 px-3 py-6 space-y-4">
        <div className="h-5 w-64 bg-gray-100 rounded animate-pulse" />
        <div className="h-8 w-3/4 bg-gray-100 rounded animate-pulse" />
        <div className="h-[260px] w-full bg-gray-100 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (!property) {
    return (
      <div className="py-14 px-4">
        <SimpleNotFoundContent
          title="Property Not Found"
          description="This property listing does not exist, is awaiting approval, or has been removed."
        />
      </div>
    );
  }

  const displayAddress = buildDisplayAddress(
    property.address,
    property.locality,
    property.city
  );
  const propPriceType = String((property as any).priceType || "").toLowerCase();
  const priceText =
    propPriceType === "free"
      ? "Free"
      : propPriceType === "contact" || propPriceType === "contact_for_price"
        ? "Contact for Price"
        : formatCurrency(property.price, "₹");
  const displayAreaUnit = (property as any).areaUnit || "Sq. Ft.";
  const showPeriod =
    Boolean(property.pricePeriod) &&
    !["total", "one-time"].includes(String(property.pricePeriod).toLowerCase()) &&
    !["free", "contact", "contact_for_price"].includes(propPriceType);
  const isRent =
    property.listingType === "For Rent" || property.listingType === "For Lease";
  const hasWideCollage = (property.images?.length || 0) >= 5;

  const digits = (property.phone || "").replace(/\D/g, "");
  const maskedPhone = `${property.countryCode || "+91"} ******${digits.slice(-4) || "0000"}`;
  const fullPhone = `${property.countryCode || "+91"} ${property.phone}`;
  const whatsappNumber = `${(property.countryCode || "+91").replace(/\D/g, "")}${digits}`;
  const whatsappHref = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    `Hi ${property.contactName}, I am interested in your property "${property.title}" listed on AddressGuru India.`
  )}`;

  const handleRevealPhone = () => {
    if (phoneRevealed) return;
    if (!canRevealPhone()) {
      openLoginModal();
      return;
    }
    registerPhoneReveal();
    setPhoneRevealed(true);
    if (property?.slug) statService.trackEvent("property", property.slug, "call");
  };

  const breadcrumbs = [
    { label: "Properties", href: "/properties" },
    { label: property.city, href: `/properties?city=${encodeURIComponent(property.city)}` },
    { label: property.title },
  ];

  const defaultMessage = `Hi, I am interested in "${property.title}" at ${displayAddress}. Please share property details and schedule a site visit.`;

  const isUnapproved =
    property.status !== "approved" || (property as any).isPublished === false;

  return (
    <>
      {isUnapproved && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 text-center text-xs font-semibold text-amber-900">
          Preview Mode — This property is currently{" "}
          <span className="uppercase">{property.status}</span>
          {(property as any).isPublished === false ? " (Unpublished)" : ""} and only visible to
          you / admins until approved &amp; published.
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
          title={property.title}
          address={displayAddress}
          views={property.views}
          isVerified={property.isVerified}
          isClaimed={property.isClaimed}
          isSold={property.isSold}
          soldLabel={isRent ? "RENTED" : "SOLD"}
        />

        {/* Desktop Compact 5+ Image Collage Above 2-Column Split */}
        {hasWideCollage && (
          <div className="hidden md:block w-full mt-1 mb-4">
            <ListingImageGallery
              images={property.images}
              title={property.title}
              mode="grid"
              compact
            />
          </div>
        )}

        {/* Two-Column Split (AE 64.5% Left / 34% Right) */}
        <div className="flex w-full justify-between max-md:flex-col md:mt-1 gap-5 md:gap-0">
          {/* Left Column */}
          <div className="w-full md:w-[64.5%]">
            {/* Compact Slider: Desktop when < 5 images, plus always on Mobile */}
            <div className={hasWideCollage ? "md:hidden mb-3" : "mb-3"}>
              <ListingImageGallery
                images={property.images}
                title={property.title}
                mode="slider"
                compact
              />
            </div>

            {/* Mobile Top Title + Address Card */}
            <MobileListingHeaderCard
              title={property.title}
              address={displayAddress}
              views={property.views}
              isVerified={property.isVerified}
              isClaimed={property.isClaimed}
              isSold={property.isSold}
              onShareClick={() => setShareOpen(true)}
              onReportClick={() => setReportOpen(true)}
              onClaimClick={() => setClaimOpen(true)}
            />

            {/* AE Light Purpose / Category / Price / Area Banner */}
            <div className="bg-gradient-to-r from-orange-50/70 to-transparent border border-orange-100 rounded-xl p-3.5 mt-1 mb-3">
              <div className="flex flex-wrap items-center gap-1.5 mb-2">
                <span className="px-2.5 py-0.5 rounded bg-[#FF6E04] text-white text-[11px] font-bold uppercase tracking-wide">
                  {property.listingType}
                </span>
                <span className="px-2.5 py-0.5 rounded bg-white border border-orange-200 text-[#FF6E04] text-[11px] font-semibold">
                  {property.category}
                </span>
                {property.propertySubType && (
                  <span className="px-2.5 py-0.5 rounded bg-white border border-gray-200 text-gray-600 text-[11px] font-medium">
                    {property.propertySubType}
                  </span>
                )}
                {property.furnishing && (
                  <span className="px-2.5 py-0.5 rounded bg-white border border-gray-200 text-gray-600 text-[11px] font-medium capitalize">
                    {property.furnishing}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl font-extrabold text-[#323232]">
                    {priceText}
                  </span>
                  {showPeriod && (
                    <span className="text-xs font-medium text-gray-500">
                      / {property.pricePeriod}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3 text-xs font-semibold text-[#4E5157]">
                  {property.areaSqFt ? (
                    <span>{property.areaSqFt.toLocaleString("en-IN")} {displayAreaUnit}</span>
                  ) : null}
                  {property.bedrooms ? <span>• {property.bedrooms} BHK</span> : null}
                </div>
              </div>
            </div>

            {/* Property Details Grid */}
            <DetailSectionHeader title="Property Details" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              <DetailTile
                icon={<Tag className="w-4 h-4" />}
                label="Purpose"
                value={property.listingType}
              />
              <DetailTile
                icon={<Building2 className="w-4 h-4" />}
                label="Category"
                value={property.propertySubType || property.category}
              />
              <DetailTile
                icon={<Maximize2 className="w-4 h-4" />}
                label="Built-up Area"
                value={property.areaSqFt ? `${property.areaSqFt.toLocaleString("en-IN")} ${displayAreaUnit}` : undefined}
              />
              <DetailTile
                icon={<BedDouble className="w-4 h-4" />}
                label="Bedrooms"
                value={property.bedrooms ? `${property.bedrooms} Bedrooms` : undefined}
              />
              <DetailTile
                icon={<Bath className="w-4 h-4" />}
                label="Bathrooms"
                value={property.bathrooms ? `${property.bathrooms} Bathrooms` : undefined}
              />
              <DetailTile
                icon={<Sofa className="w-4 h-4" />}
                label="Furnishing"
                value={property.furnishing}
              />
              <DetailTile
                icon={<Layers className="w-4 h-4" />}
                label="Floor"
                value={property.floorNumber}
              />
              <DetailTile
                icon={<Compass className="w-4 h-4" />}
                label="Facing"
                value={property.facing}
              />
              <DetailTile
                icon={<MapPin className="w-4 h-4" />}
                label="Location"
                value={`${property.locality}, ${property.city}`}
              />
            </div>

            {/* Description */}
            <DetailSectionHeader title="Description" />
            <div className="text-[14.5px] leading-relaxed text-[#4E5157] whitespace-pre-line">
              {property.description}
            </div>

            {/* Amenities & Facilities */}
            {property.amenities && property.amenities.length > 0 && (
              <>
                <DetailSectionHeader title="Amenities & Facilities" />
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {property.amenities.map((amenity, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2 text-[13px] font-medium text-[#323232]"
                    >
                      <CheckBadgeIcon />
                      <span className="truncate">{amenity}</span>
                    </div>
                  ))}
                </div>
              </>
            )}

            {/* Overview */}
            <DetailSectionHeader title="Overview" />
            <p className="text-[13.5px] leading-relaxed text-[#6B6E75]">
              {property.title} is listed for {isRent ? "rent" : "sale"} in{" "}
              <span className="font-semibold text-[#323232]">
                {property.locality}, {property.city}
              </span>{" "}
              at {priceText}
              {property.pricePeriod ? ` / ${property.pricePeriod}` : ""}. Explore verified
              property specifications, location details, and connect directly with the owner
              or authorized representative via AddressGuru India.
            </p>

            <div className="mt-6">
              <ListingReviewsSection
                listingType="property"
                listingId={property.id}
                listingSlug={property.slug}
                listingTitle={property.title}
                initialRating={property.rating}
                initialReviewCount={property.reviewCount}
              />
            </div>
          </div>

          {/* Right Sidebar (34%) */}
          <div className="w-full md:w-[34%] flex flex-col gap-4">
            {/* AE QuickInformation Card */}
            <div className="rounded-xl border border-gray-200 overflow-hidden bg-white">
              <div className="bg-[#1f2937] text-white px-4 py-3 flex items-center justify-between">
                <h3 className="text-sm font-bold tracking-wide">Quick Information</h3>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-white/10 text-orange-300">
                  {property.isVerified ? "Verified" : "Listed"}
                </span>
              </div>

              <div className="bg-[#F8F8F8] p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-gray-200">
                  <span className="text-gray-500">Contact Person</span>
                  <span className="font-bold text-[#323232]">{property.contactName}</span>
                </div>
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-gray-200">
                  <span className="text-gray-500">Property Type</span>
                  <span className="font-semibold text-[#323232]">{property.category}</span>
                </div>
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-gray-200">
                  <span className="text-gray-500">Posted</span>
                  <span className="font-semibold text-[#323232] flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-gray-400" />
                    {daysAgo(property.createdAt)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-gray-200">
                  <span className="text-gray-500">City</span>
                  <span className="font-semibold text-[#323232]">
                    {property.locality}, {property.city}
                  </span>
                </div>

                {/* Masked Phone + Show Number */}
                <div className="pt-1 flex items-center justify-between gap-2">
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

                {/* WhatsApp + Quick Enquiry CTA */}
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => statService.trackEvent("property", property.slug, "whatsapp")}
                    className="py-2 px-3 rounded-lg bg-[#EDFFE6] hover:bg-[#dcfce7] border border-[#25D366]/30 text-[#128C7E] font-bold text-center flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                  </a>
                  <button
                    type="button"
                    disabled={property.isSold}
                    onClick={() => setEnquiryOpen(true)}
                    className="py-2 px-3 rounded-lg bg-[#FF6E04] hover:bg-[#e45f00] disabled:bg-gray-300 text-white font-bold text-center transition-colors"
                  >
                    Enquire Now
                  </button>
                </div>
              </div>

              <div className="bg-white px-4 py-2.5 border-t border-gray-200 flex items-center justify-between text-xs font-medium text-gray-600">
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
                  <Flag className="w-3.5 h-3.5" /> Report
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
              listingId={property.id}
              listingTitle={property.title}
              listingSlug={property.slug}
              listingType="property"
              defaultMessage={defaultMessage}
              disabled={property.isSold}
            />

            {/* Useful Information */}
            <UsefulInformationCard
              tips={[
                "Always visit the property physically and verify title/RERA documents before paying a booking deposit.",
                "Prefer traceable bank transfers instead of cash payments for token or security deposits.",
                "Confirm society maintenance charges, parking allotment, and utility bills in writing.",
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
        subLabel={isRent ? "Monthly Rent" : "Asking Price"}
        disabled={property.isSold}
        onEnquire={() => setEnquiryOpen(true)}
        whatsappHref={whatsappHref}
      />

      {/* Modals */}
      <EnquiryModal
        isOpen={enquiryOpen}
        onClose={() => setEnquiryOpen(false)}
        listingTitle={property.title}
        onSubmit={async (data) => {
          await submitEnquiry({
            listingId: property.id,
            listingTitle: property.title,
            listingSlug: property.slug,
            listingType: "property",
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
        title={property.title}
      />

      <ReportModal
        isOpen={reportOpen}
        onClose={() => setReportOpen(false)}
        listingTitle={property.title}
        onSubmit={async (payload) => {
          await catalogService.submitReport("property", property.slug, payload);
          showToast("Thank you. Our moderation team has received your report.");
        }}
      />

      <ClaimModal
        isOpen={claimOpen}
        onClose={() => setClaimOpen(false)}
        listingTitle={property.title}
        onRequireLogin={openLoginModal}
        onSubmit={async (data) => {
          await catalogService.submitClaim({
            listingId: property.id,
            listingTitle: property.title,
            listingSlug: property.slug,
            listingModel: "Property",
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
