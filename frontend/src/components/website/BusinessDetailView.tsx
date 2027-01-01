"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { Check, CircleCheck, ExternalLink, Eye, Globe, Share2, ShieldCheck, Star, X } from "lucide-react";
import { BusinessListing, Review } from "@/types";
import { ClaimModal, ReportModal, ShareModal } from "@/components/common/Modals";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";
import { GoldenStar } from "@/components/common/GoldenStar";
import { DetailMobileHeader } from "@/components/website/Header";
import { useWebsiteDetailChrome } from "@/components/website/WebsiteChromeContext";
import { BusinessHours } from "@/components/website/BusinessHours";
import { ListingImageGallery } from "@/components/website/ListingImageGallery";
import { InfoSection, FAQSection } from "@/components/website/InfoAndFaqSections";
import { CustomerReviewsSection } from "@/components/website/CustomerReviewsSection";
import { useToast } from "@/providers/ToastProvider";
import { useAuth } from "@/providers/AuthProvider";
import { isTrustedListing } from "@/utils/listingBadges";
import { useListings } from "@/providers/ListingsProvider";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { catalogService } from "@/services/catalog.service";
import { statService } from "@/services/stat.service";
import { slugController } from "@/controllers/slug.controller";
import { useCanonicalCategoryMap } from "@/hooks/useCanonicalCategoryMap";
import { resolveMediaUrl } from "@/config/env";
import { generateBusinessFAQs } from "@/lib/seo/structuredData";
import CountryCodePhoneInput from "@/components/common/CountryCodePhoneInput";
import { DEFAULT_COUNTRY_CODE, validatePhoneDigits } from "@/utils/phone";

/* ─── Exact AE Icons matching TitleAndLogo.js & QuickInformation.js ─── */

function WhatsAppFaIcon({ className = "w-4 h-4 text-white shrink-0" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" />
      <path d="M12 2C6.477 2 2 6.477 2 12c0 1.89.525 3.66 1.438 5.168L2 22l4.975-1.302A9.956 9.956 0 0 0 12 22c5.523 0 10-4.477 10-10S17.523 2 12 2zm0 18a7.952 7.952 0 0 1-4.073-1.117l-.292-.174-3.038.796.812-2.967-.19-.305A7.96 7.96 0 0 1 4 12c0-4.418 3.582-8 8-8s8 3.582 8 8-3.582 8-8 8z" />
    </svg>
  );
}

function AgVerifiedSvg({ size = 13 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" className="shrink-0">
      <circle cx="8" cy="8" r="8" fill="#FF6E04" />
      <path
        d="M13.7212 4.25825C13.3499 3.91381 12.747 3.91402 12.3752 4.25825L6.31744 9.87088L3.62503 7.37643C3.25325 7.03198 2.65061 7.03198 2.27883 7.37643C1.90706 7.72087 1.90706 8.27921 2.27883 8.62365L5.6442 11.7416C5.82998 11.9137 6.07357 12 6.31718 12C6.5608 12 6.80463 11.9139 6.9904 11.7416L13.7212 5.50546C14.0929 5.16125 14.0929 4.60267 13.7212 4.25825Z"
        fill="white"
      />
    </svg>
  );
}

function LocationPinSvg({
  width = 11,
  height = 14,
  fill = "#4b5563",
}: {
  width?: number;
  height?: number;
  fill?: string;
}) {
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 13 18"
      fill="none"
      className="flex-shrink-0"
      aria-hidden="true"
    >
      <path
        d="M6.29303 0.00275534C6.7548 -0.0155547 7.20809 0.0599183 7.65512 0.154148C7.95924 0.218456 8.2531 0.333229 8.54695 0.438623C8.75818 0.514543 8.96808 0.598947 9.16681 0.702555C9.38698 0.817328 9.60044 0.948177 9.80453 1.08975C10.0403 1.25364 10.2708 1.42736 10.4878 1.61493C10.6723 1.77391 10.8455 1.94898 11.0036 2.13386C11.1943 2.35671 11.3707 2.5934 11.5409 2.83277C11.6454 2.9797 11.728 3.14181 11.8169 3.29945C11.8691 3.39189 11.9138 3.48836 11.9615 3.58303C12.1022 3.8626 12.1978 4.15868 12.2974 4.45477C12.4899 5.02551 12.5591 5.61545 12.5814 6.2103C12.5908 6.45815 12.5412 6.70913 12.5055 6.95699C12.4465 7.36695 12.3313 7.76308 12.1862 8.15071C12.0951 8.39366 12.0156 8.64151 11.9147 8.88043C11.7936 9.16759 11.6547 9.4476 11.5243 9.73118C11.4681 9.8531 11.4172 9.97725 11.3587 10.0978C11.3055 10.2068 11.2448 10.3117 11.1885 10.4189C11.1452 10.5015 11.105 10.5864 11.0612 10.669C10.8964 10.9776 10.7357 11.2889 10.5633 11.593C10.3601 11.9516 10.1471 12.3049 9.93628 12.6594C9.7764 12.9278 9.61697 13.1967 9.45084 13.4611C9.28158 13.7308 9.10339 13.9952 8.93057 14.2627C8.79882 14.4672 8.67289 14.6762 8.53802 14.879C8.3375 15.1804 8.13207 15.4783 7.92798 15.7775C7.75381 16.0325 7.58009 16.2884 7.40235 16.5412C7.27507 16.722 7.14065 16.8984 7.01114 17.078C6.88699 17.2503 6.76507 17.4245 6.64137 17.5973C6.55607 17.717 6.47032 17.8363 6.38279 17.9542C6.33724 18.0158 6.24257 18.0153 6.19746 17.9524C5.9965 17.6733 5.79821 17.3924 5.5968 17.1137C5.51106 16.9949 5.41817 16.8806 5.33242 16.7613C5.23641 16.6269 5.14575 16.4885 5.05107 16.3532C4.94925 16.2076 4.84341 16.0642 4.74248 15.9177C4.62191 15.7427 4.50445 15.5658 4.38656 15.3894C4.24454 15.1768 4.10119 14.9656 3.96141 14.7513C3.79081 14.4896 3.62379 14.2252 3.45498 13.9626C3.32993 13.7683 3.20176 13.5758 3.07985 13.3798C2.93783 13.1516 2.80118 12.9202 2.66273 12.6898C2.53546 12.4781 2.40639 12.2673 2.28269 12.0539C2.1447 11.8163 2.01027 11.5765 1.87764 11.3358C1.745 11.0951 1.61504 10.853 1.48643 10.6096C1.39488 10.4363 1.30645 10.2608 1.21937 10.0853C1.1171 9.87855 1.01707 9.67044 0.917477 9.46233C0.873265 9.36944 0.8295 9.27566 0.79154 9.18009C0.695971 8.93894 0.601741 8.69733 0.511084 8.45439C0.413728 8.19359 0.308781 7.93501 0.230628 7.6684C0.160514 7.42903 0.122108 7.17984 0.0698575 6.93511C-0.0105279 6.5573 -0.0149938 6.17502 0.0234126 5.79319C0.0631587 5.39751 0.11407 5.00139 0.226609 4.61911C0.344061 4.22031 0.48027 3.82598 0.675428 3.45754C0.88309 3.06589 1.10683 2.68227 1.40426 2.34912C1.61415 2.11332 1.8169 1.86859 2.04689 1.65423C2.25857 1.45684 2.50062 1.29205 2.7333 1.11788C2.86325 1.02052 2.99901 0.930761 3.13612 0.843677C3.22007 0.790533 3.30805 0.741855 3.3996 0.704342C3.7198 0.572599 4.04268 0.447555 4.36333 0.318045C4.75365 0.1604 5.16719 0.10413 5.57849 0.042948C5.81474 0.00811427 6.055 0.0148132 6.29303 0.00275534ZM9.43476 6.59258C9.41556 4.86875 8.01864 3.44727 6.26534 3.46156C4.51562 3.47585 3.09324 4.92726 3.15264 6.71092C3.20668 8.33649 4.56117 9.78432 6.38681 9.73207C8.06955 9.68474 9.41467 8.31148 9.43476 6.59258Z"
        fill={fill}
      />
    </svg>
  );
}

function PhoneSvg({ fill = "none", stroke = "#FF6E04" }: { fill?: string; stroke?: string }) {
  return (
    <svg width="14" height="14" viewBox="0 0 17 17" fill="none" className="shrink-0">
      <path
        d="M15.5541 12.977C15.5541 13.2318 15.4975 13.4938 15.3771 13.7487C15.2568 14.0035 15.101 14.2442 14.8957 14.4708C14.5488 14.8531 14.1665 15.1292 13.7346 15.3062C13.3098 15.4832 12.8497 15.5752 12.3541 15.5752C11.632 15.5752 10.8603 15.4053 10.0461 15.0584C9.23196 14.7115 8.4178 14.2442 7.61072 13.6566C6.79656 13.0619 6.02488 12.4035 5.28859 11.6743C4.55939 10.938 3.90098 10.1664 3.31337 9.35927C2.73283 8.55219 2.26558 7.74511 1.92575 6.94511C1.58593 6.13803 1.41602 5.36634 1.41602 4.63006C1.41602 4.14864 1.50097 3.68847 1.67088 3.26369C1.8408 2.83183 2.10982 2.43536 2.48504 2.08138C2.93814 1.63536 3.43372 1.41589 3.95761 1.41589C4.15585 1.41589 4.35408 1.45837 4.53107 1.54333C4.71514 1.62828 4.87797 1.75572 5.0054 1.93979L6.64789 4.25484C6.77532 4.43183 6.86736 4.59466 6.93107 4.75041C6.99479 4.89909 7.03019 5.04776 7.03019 5.18227C7.03019 5.35219 6.98063 5.5221 6.88152 5.68493C6.78948 5.84776 6.65497 6.01767 6.48505 6.18759L5.947 6.74688C5.86912 6.82476 5.83372 6.91679 5.83372 7.03007C5.83372 7.0867 5.84081 7.13626 5.85496 7.1929C5.8762 7.24954 5.89744 7.29201 5.9116 7.33449C6.03904 7.56812 6.2585 7.87255 6.57001 8.24069C6.88859 8.60883 7.22842 8.98405 7.59656 9.35927C7.97886 9.7345 8.34701 10.0814 8.72223 10.4C9.09037 10.7115 9.3948 10.9239 9.6355 11.0513C9.6709 11.0655 9.71338 11.0867 9.76294 11.108C9.81958 11.1292 9.87621 11.1363 9.93993 11.1363C10.0603 11.1363 10.1523 11.0938 10.2302 11.0159L10.7683 10.4849C10.9452 10.3079 11.1152 10.1734 11.278 10.0885C11.4408 9.98936 11.6036 9.93981 11.7806 9.93981C11.9152 9.93981 12.0567 9.96813 12.2125 10.0318C12.3683 10.0956 12.5311 10.1876 12.7081 10.3079L15.0514 11.9717C15.2355 12.0991 15.363 12.2478 15.4408 12.4248C15.5116 12.6018 15.5541 12.7788 15.5541 12.977Z"
        fill={fill}
        stroke={stroke}
        strokeMiterlimit="10"
      />
    </svg>
  );
}

function ChatSvg({ stroke = "white" }: { stroke?: string }) {
  return (
    <svg width="14" height="14" viewBox="0 0 18 19" fill="none" className="shrink-0">
      <path
        d="M6.375 14.946H6C3 14.946 1.5 14.196 1.5 10.446V6.69604C1.5 3.69604 3 2.19604 6 2.19604H12C15 2.19604 16.5 3.69604 16.5 6.69604V10.446C16.5 13.446 15 14.946 12 14.946H11.625C11.3925 14.946 11.1675 15.0585 11.025 15.246L9.9 16.746C9.405 17.406 8.595 17.406 8.1 16.746L6.975 15.246C6.855 15.081 6.5775 14.946 6.375 14.946Z"
        stroke={stroke}
        strokeWidth="1.5"
        strokeMiterlimit="10"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M5.25 6.69604H12.75" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5.25 10.446H9.75" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CategoryGridIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="shrink-0">
      <rect x="3" y="3" width="8" height="8" rx="1.5" stroke="#000000" strokeWidth="2" />
      <rect x="13" y="3" width="8" height="8" rx="1.5" stroke="#000000" strokeWidth="2" />
      <rect x="3" y="13" width="8" height="8" rx="1.5" stroke="#000000" strokeWidth="2" />
      <rect x="13" y="13" width="8" height="8" rx="1.5" stroke="#000000" strokeWidth="2" />
    </svg>
  );
}

/* ─── Exact AE UserInformation Card (components/SeeDetails/UserInformation.js) ─── */
function UserInformationCard() {
  return (
    <div className="max-w-lg mx-auto px-3 md:mt-10 py-2 border border-gray-100 rounded-md shadow-sm bg-white">
      <div className="flex items-center gap-5 p-2 mb-2">
        <svg width="28" height="25" viewBox="0 0 28 25" fill="none" aria-hidden="true">
          <path
            d="M14.7035 14.6951C14.7035 17.7416 14.7035 20.7892 14.7035 23.8358C14.7035 24.7165 14.2221 25.1305 13.3561 24.9535C13.039 24.8882 12.704 24.7881 12.4407 24.6101C10.3222 23.17 7.94668 22.4158 5.46582 21.9417C4.70101 21.7953 3.92673 21.7047 3.15772 21.5814C1.39003 21.297 0.0194987 19.7621 0.013178 17.9755C-0.00367712 13.0643 -0.00683754 8.15315 0.0184452 3.24304C0.0279262 1.34578 1.73662 -0.221744 3.52853 0.0258155C4.96016 0.223863 6.38969 0.485118 7.79393 0.823274C9.786 1.30365 11.6664 2.0832 13.3698 3.25041C13.6205 3.42213 13.8702 3.42634 14.123 3.25568C16.7524 1.48273 19.7168 0.649456 22.8034 0.176458C23.4028 0.0848085 24.0244 -0.0279102 24.6175 0.0374035C26.2292 0.215436 27.4449 1.60072 27.4881 3.23145C27.5134 4.18271 27.4965 5.13608 27.4976 6.08735C27.4987 9.05385 27.4997 12.0204 27.4965 14.9869C27.4955 15.6779 26.9814 16.1267 26.3536 15.9876C25.968 15.9023 25.7183 15.659 25.6351 15.2692C25.6024 15.1143 25.6014 14.951 25.6003 14.7909C25.5982 11.0828 25.6003 7.37466 25.5951 3.66547C25.5951 3.3979 25.5782 3.11873 25.5013 2.86591C25.3022 2.21593 24.7176 1.8388 24.0455 1.91886C21.9249 2.17169 19.8538 2.63099 17.8596 3.41475C16.7746 3.8414 15.7801 4.43554 14.8046 5.0634C14.733 5.10869 14.7066 5.26776 14.7066 5.37416C14.7014 7.32831 14.7024 9.28245 14.7024 11.2376C14.7035 12.3901 14.7035 13.5426 14.7035 14.6951ZM12.7978 22.5C12.7978 22.3989 12.7978 22.2799 12.7978 22.1608C12.7978 16.5976 12.7978 11.0343 12.7978 5.47213C12.7978 5.40155 12.8126 5.32781 12.7936 5.2625C12.7715 5.1856 12.7378 5.08447 12.6777 5.05075C11.7812 4.54721 10.909 3.98888 9.97351 3.57172C7.89506 2.64468 5.68388 2.18327 3.43267 1.91886C2.76373 1.83985 2.18538 2.23279 1.9926 2.88908C1.92097 3.13348 1.90622 3.40211 1.90517 3.66021C1.8999 7.27879 1.90201 10.8974 1.90201 14.516C1.90201 15.6189 1.89569 16.7208 1.90411 17.8238C1.91149 18.7656 2.49931 19.4882 3.4137 19.6958C3.59806 19.7379 3.78873 19.7558 3.9773 19.779C6.0568 20.0371 8.09522 20.4795 10.0473 21.2517C10.9711 21.6162 11.8613 22.0713 12.7978 22.5Z"
            fill="black"
          />
          <path
            d="M20.4792 21.451C20.4792 20.6409 20.4771 19.8297 20.4803 19.0196C20.4824 18.3939 20.8627 17.9746 21.4252 17.9715C21.9898 17.9683 22.3838 18.3876 22.3849 19.0059C22.388 20.6567 22.388 22.3074 22.3849 23.9582C22.3838 24.5671 21.974 25.0064 21.4252 25C20.8742 24.9948 20.4834 24.5587 20.4813 23.9413C20.4782 23.1112 20.4792 22.2811 20.4792 21.451Z"
            fill="black"
          />
          <path
            d="M20.171 15.0394C20.1794 14.343 20.7504 13.7837 21.4436 13.7921C22.1547 13.8005 22.7046 14.3715 22.694 15.091C22.6845 15.7863 22.1136 16.3456 21.4215 16.3393C20.7167 16.3341 20.1615 15.7568 20.171 15.0394Z"
            fill="black"
          />
          <path
            d="M3.84571 7.68984C3.84781 7.1136 4.35347 6.66273 4.92128 6.75332C6.70897 7.03565 8.46402 7.44965 10.158 8.10068C10.7352 8.32296 10.9954 8.83809 10.7953 9.36166C10.6025 9.86626 10.0631 10.0959 9.50377 9.88417C7.93835 9.29318 6.32236 8.9013 4.67161 8.64005C4.17227 8.56104 3.84465 8.17442 3.84571 7.68984Z"
            fill="black"
          />
          <path
            d="M8.29165 13.3382C8.29375 13.9408 7.75544 14.3948 7.16656 14.2779C6.31433 14.1094 5.4642 13.9334 4.61301 13.7575C4.1042 13.6522 3.79554 13.2192 3.85242 12.6977C3.90404 12.2184 4.34122 11.8139 4.83739 11.894C5.79182 12.0478 6.74097 12.2458 7.68381 12.4628C8.05989 12.5503 8.28954 12.9442 8.29165 13.3382Z"
            fill="black"
          />
        </svg>
        <h2 className="text-lg font-semibold text-black">Useful Information</h2>
      </div>
      <ol className="list-decimal list-inside text-xs w-full text-gray-700 space-y-1">
        <li>Avoid any scams while paying directly in advance.</li>
        <li>Make advance payments or transfers strictly at your own risk.</li>
        <li>Always verify GSTIN and business registration before large orders.</li>
        <li>
          AddressGuru India is not responsible for any transaction or payments,
          shipping guarantee, seller or buyer protections.
        </li>
        <li>All trademarks, logos &amp; brand names mentioned belong to their respective owners.</li>
        <li>
          AddressGuru India is not responsible for any losses, damages, &amp; disputes
          arising from user interactions, including financial transactions or service agreements.
        </li>
      </ol>
    </div>
  );
}

export function BusinessDetailView({ listing }: { listing: BusinessListing }) {
  useWebsiteDetailChrome(true);
  const { showToast } = useToast();
  const { isAdmin, canRevealPhone, registerPhoneReveal, openLoginModal } = useAuth();
  const { approveListing, rejectListing } = useListings();
  const { submitEnquiry } = useClassifieds();

  const [showNumber, setShowNumber] = useState(false);
  const [claimOpen, setClaimOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [ratePopOpen, setRatePopOpen] = useState(false);
  const [externalUrl, setExternalUrl] = useState<string | null>(null);
  const [thanksType, setThanksType] = useState<"claim" | "report" | "rate" | "enquiry" | null>(null);

  const openWebsitePopup = (rawUrl: string) => {
    const trimmed = String(rawUrl || "").trim();
    if (!trimmed) return;
    const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    setExternalUrl(normalized);
  };
  const [showStickyBar, setShowStickyBar] = useState(false);
  const desktopTitleRef = useRef<HTMLDivElement>(null);
  const mobileTitleRef = useRef<HTMLDivElement>(null);
  const viewTrackedRef = useRef<string | null>(null);

  const [reviews, setReviews] = useState<Review[]>(() => {
    const initial = (listing as BusinessListing & { reviews?: Review[] }).reviews;
    return Array.isArray(initial) ? initial : [];
  });
  const [revName, setRevName] = useState("");
  const [revEmail, setRevEmail] = useState("");
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState("");

  const [enquirePopOpen, setEnquirePopOpen] = useState(false);
  const [popName, setPopName] = useState("");
  const [popEmail, setPopEmail] = useState("");
  const [popCountryCode, setPopCountryCode] = useState(DEFAULT_COUNTRY_CODE);
  const [popPhone, setPopPhone] = useState("");
  const [popMsg, setPopMsg] = useState(
    `I want to enquire about ${listing.businessName}. Please share more details.`
  );

  // Embedded GetMoreInfo form
  const [leadName, setLeadName] = useState("");
  const [leadEmail, setLeadEmail] = useState("");
  const [leadCountryCode, setLeadCountryCode] = useState(DEFAULT_COUNTRY_CODE);
  const [leadPhone, setLeadPhone] = useState("");
  const [leadMsg, setLeadMsg] = useState(
    `I want to enquire about ${listing.businessName}. Please share more details.`
  );

  useEffect(() => {
    const initial = (listing as BusinessListing & { reviews?: Review[] }).reviews;
    if (Array.isArray(initial) && initial.length > 0) return;
    catalogService.getReviews(listing.id, listing.slug).then(setReviews).catch(() => { });
  }, [listing.id, listing.slug]);

  useEffect(() => {
    if (listing.slug && viewTrackedRef.current !== listing.slug) {
      viewTrackedRef.current = listing.slug;
      statService.trackEvent("business", listing.slug, "view");
    }
  }, [listing.slug]);

  useEffect(() => {
    const checkScroll = () => {
      const isDesktop = window.innerWidth >= 768;
      const target = isDesktop ? desktopTitleRef.current : mobileTitleRef.current;
      if (!target) return;
      const rect = target.getBoundingClientRect();
      const threshold = isDesktop ? 76 : 64;
      setShowStickyBar(rect.bottom < threshold);
    };

    checkScroll();
    window.addEventListener("scroll", checkScroll, { passive: true });
    window.addEventListener("resize", checkScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", checkScroll);
      window.removeEventListener("resize", checkScroll);
    };
  }, []);

  const catObj = typeof listing.category === "object" ? listing.category : null;
  const catName = catObj ? catObj.name : String(listing.category);
  const catSlug = catObj ? catObj.slug : String(listing.category).toLowerCase().replace(/\s+/g, "-");
  const subCatName =
    typeof listing.subCategory === "object"
      ? listing.subCategory?.name
      : listing.subCategory;
  const citySlug = listing.city.toLowerCase().replace(/\s+/g, "-");
  const { getCanonicalCategoryUrl } = useCanonicalCategoryMap(citySlug, "business");
  const isTrusted = isTrustedListing(listing);

  const phoneFull = `${listing.countryCode || "+91"} ${listing.mobileNumber}`;
  const ctaLabel = (catObj?.ctaButtonText || "ENQUIRE NOW").toUpperCase();
  const waMsg = encodeURIComponent(
    `Hi,\n*${listing.businessName}*, I am looking for *${catName}*\nI found your business on *AddressGuru India*`
  );
  const hasDesktopFullGrid = (listing.images?.length ?? 0) >= 5;

  const baseRating = Number(listing.rating ?? 0) || 0;
  const avgRatingNum =
    reviews.length > 0
      ? Number((reviews.reduce((a, b) => a + (Number(b.rating ?? 0) || 0), 0) / reviews.length).toFixed(1))
      : Number(baseRating.toFixed(1));
  const avgRating = avgRatingNum.toFixed(1);
  const totalReviews = reviews.length > 0 ? reviews.length : Number(listing.reviewCount ?? 0) || 0;

  const handleRevealPhone = () => {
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

  const handleCallMobile = () => {
    if (!listing.mobileNumber) return;
    if (!canRevealPhone() && !showNumber) {
      showToast("Please sign in to reveal more contact numbers.", "error");
      openLoginModal();
      return;
    }
    if (!showNumber) {
      registerPhoneReveal();
      setShowNumber(true);
    }
    statService.trackEvent("business", listing.slug, "call");
    if (typeof window !== "undefined") {
      window.location.href = `tel:${listing.countryCode || "+91"}${listing.mobileNumber}`;
    }
  };

  const handleGetMoreInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    const phoneErr = validatePhoneDigits(leadPhone, leadCountryCode, "Mobile number");
    if (!leadName.trim()) {
      showToast("Please enter your full name.", "error");
      return;
    }
    if (!leadEmail.trim()) {
      showToast("Please enter your email address.", "error");
      return;
    }
    if (phoneErr) {
      showToast(phoneErr, "error");
      return;
    }
    await submitEnquiry({
      listingId: listing.id,
      listingTitle: listing.businessName,
      listingSlug: listing.slug,
      listingType: "business",
      senderName: leadName.trim(),
      senderEmail: leadEmail.trim(),
      senderPhone: `${leadCountryCode} ${leadPhone}`,
      message: leadMsg.trim() || `Enquiry for ${listing.businessName}`,
    });
    setLeadName("");
    setLeadEmail("");
    setLeadPhone("");
    setThanksType("enquiry");
  };

  const handlePopupEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    const phoneErr = validatePhoneDigits(popPhone, popCountryCode, "Mobile number");
    if (!popName.trim()) {
      showToast("Please enter your full name.", "error");
      return;
    }
    if (!popEmail.trim()) {
      showToast("Please enter your email address.", "error");
      return;
    }
    if (phoneErr) {
      showToast(phoneErr, "error");
      return;
    }
    try {
      await submitEnquiry({
        listingId: listing.id,
        listingTitle: listing.businessName,
        listingSlug: listing.slug,
        listingType: "business",
        senderName: popName.trim(),
        senderEmail: popEmail.trim(),
        senderPhone: `${popCountryCode} ${popPhone}`,
        message: popMsg.trim(),
      });
      setEnquirePopOpen(false);
      setPopName("");
      setPopEmail("");
      setPopPhone("");
      setThanksType("enquiry");
    } catch (err: any) {
      showToast(err?.message || "Failed to send enquiry.", "error");
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revName.trim() || !revEmail.trim() || !revComment.trim()) {
      showToast("Please fill in your name, email, and review comment.", "error");
      return;
    }
    try {
      await catalogService.submitReview({
        listingId: listing.id,
        listingSlug: listing.slug,
        listingType: "business",
        listingTitle: listing.businessName,
        reviewerName: revName.trim(),
        reviewerEmail: revEmail.trim(),
        rating: revRating,
        comment: revComment.trim(),
      });
      setRatePopOpen(false);
      setRevName("");
      setRevEmail("");
      setRevComment("");
      setRevRating(5);
      setThanksType("rate");
      showToast("Review submitted! It will appear publicly after admin approval.", "success");
    } catch (err: any) {
      showToast(err?.message || "Failed to submit review.", "error");
    }
  };

  return (
    <>
      <div className="md:hidden sticky top-0 z-40 bg-white">
        <DetailMobileHeader onShareClick={() => setShareOpen(true)} />
      </div>

      {/* Mobile Breadcrumbs matching AE */}
      <div className="md:hidden my-1.5 max-w-xs ml-[4%]">
        <Breadcrumbs
          items={[
            { label: listing.city, href: `/${citySlug}` },
            { label: catName, href: getCanonicalCategoryUrl(catSlug, citySlug) },
            { label: listing.businessName },
          ]}
        />
      </div>

      {/* Admin Floating Ribbon matching AE Admin Side Panel */}
      {isAdmin && (
        <div className="hidden lg:flex fixed right-0 top-1/2 -translate-y-1/2 z-40">
          <div className="bg-[#f0f0f0] border border-gray-200 shadow-lg rounded-l-xl w-56 overflow-hidden">
            <div className="px-3 py-2 bg-green-50 border-b border-gray-200 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wide text-green-700">
                {listing.status}
              </span>
              <span className="text-[11px] font-semibold text-gray-600">{listing.views} views</span>
            </div>
            <div className="p-3 space-y-2 text-xs">
              {listing.status !== "approved" && (
                <button
                  type="button"
                  onClick={() => approveListing(listing.id)}
                  className="w-full py-1.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                >
                  Approve Listing
                </button>
              )}
              {listing.status !== "rejected" && (
                <button
                  type="button"
                  onClick={() => rejectListing(listing.id, "Policy review")}
                  className="w-full py-1.5 rounded bg-red-50 hover:bg-red-100 text-red-600 font-bold border border-red-200 cursor-pointer"
                >
                  Reject Listing
                </button>
              )}
              <Link
                href="/admin/business-listings"
                className="block w-full py-1.5 text-center rounded bg-slate-900 text-white font-semibold"
              >
                Admin Panel
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* ─── MAIN CONTENT aligned inside max-w-7xl ─── */}
      <div className="h-auto flex flex-col items-center w-full bg-white md:mt-2">
        <div className="flex flex-col w-full relative bg-white md:px-6 px-3 pb-24 md:pb-8">
          {/* Breadcrumbs (desktop) matching AE max-md:hidden mt-2 mb-4 md:mb-5 */}
          <div className="max-md:hidden mt-2 mb-4 md:mb-5">
            <Breadcrumbs
              items={[
                { label: listing.city, href: `/${citySlug}` },
                { label: catName, href: getCanonicalCategoryUrl(catSlug, citySlug) },
                { label: listing.businessName },
              ]}
            />
          </div>

          {/* ─── DESKTOP TitleAndLogo (exact AE TitleAndLogo.js) ─── */}
          <div ref={desktopTitleRef} className="max-md:hidden w-full mb-1">
            <div className="flex gap-4 md:gap-5 items-start">
              {/* LOGO */}
              <div className="w-[110px] h-[110px] md:w-[132px] md:h-[132px] border border-gray-200 flex-shrink-0 rounded-lg overflow-hidden bg-white shadow-2xs">
                <img
                  src={resolveMediaUrl(listing.logo || listing.images?.[0], "/assets/bannerImg.png")}
                  alt={listing.businessName}
                  className="w-full h-full object-cover"
                />
              </div>

              {/* CONTENT */}
              <div className="flex-1 w-full min-w-0 flex flex-col justify-center gap-1.5 md:gap-2">
                {/* Row 1: Business Title */}
                <div className="flex gap-2.5 items-center flex-wrap">
                  <h1 className="text-xl md:text-[24px] font-semibold text-black leading-snug capitalize">
                    {listing.businessName}
                  </h1>
                </div>

                {/* Row 2: Ratings + AG Verified + Trusted + Views + Est */}
                <div className="flex items-center gap-2.5 flex-wrap text-xs md:text-sm">
                  {(avgRatingNum > 0 || totalReviews > 0) && (
                    <div className="flex items-center gap-2">
                      {avgRatingNum > 0 && (
                        <div className="flex items-center gap-1 bg-[#3D8727] text-white px-1.5 py-0.5 rounded text-xs md:text-sm font-semibold shrink-0">
                          <span>{avgRating}</span>
                          <Star size={12} className="fill-[#FFD700] text-[#FFD700] shrink-0" />
                        </div>
                      )}
                      {/* <div className="flex items-center gap-0.5" title={`${avgRating} out of 5 stars`}>
                        {[1, 2, 3, 4, 5].map((starIdx) => (
                          <GoldenStar
                            key={starIdx}
                            size={15}
                            filled={starIdx <= Math.round(avgRatingNum)}
                          />
                        ))}
                      </div> */}
                      {totalReviews > 0 && (
                        <span className="text-[12px] text-gray-500 font-normal">
                          ({totalReviews} {totalReviews === 1 ? "Rating" : "Ratings"})
                        </span>
                      )}
                    </div>
                  )}

                  {listing.isVerified && (
                    <span className="flex items-center bg-[#EEF7FF] text-[#FF6E04] gap-1 py-0.5 px-2 rounded-full text-[11px] font-bold shrink-0">
                      <AgVerifiedSvg size={13} />
                      <span>AG</span>
                      <span className="text-black">Verified</span>
                    </span>
                  )}
                  {isTrusted && (
                    <span className="inline-flex items-center bg-gradient-to-r from-[#FFF6DE] via-[#FCEAB0] to-[#F9DB7D] text-[#8A6A00] gap-1 py-0.5 px-2.5 rounded-full text-[11px] font-bold border border-[#E5C158] shadow-xs shrink-0">
                      <ShieldCheck size={13} className="text-[#B8860B]" strokeWidth={2.5} />
                      <span>Trusted</span>
                    </span>
                  )}

                  <span className="text-gray-300">•</span>

                  <div className="flex items-center gap-1.5 text-xs md:text-[13px] text-gray-600 font-medium">
                    <Eye className="w-3.5 h-3.5 text-gray-500" />
                    <span>{Number(listing.views || 0).toLocaleString()} views</span>
                  </div>

                  {listing.establishedYear && (
                    <div className="flex items-center gap-1 text-xs md:text-[13px]">
                      <Check className="text-green-600 mr-0.5" size={13} />
                      <span className="font-medium text-black">Est:</span>
                      <span className="font-semibold text-[#FF6E04]">{listing.establishedYear}</span>
                    </div>
                  )}
                </div>

                {/* Row 3: Location */}
                <address className="text-[12px] md:text-[13px] not-italic text-[#4b5563] font-normal flex items-center gap-1.5 max-w-full overflow-hidden">
                  <LocationPinSvg width={11} height={14} fill="#4b5563" />
                  <span
                    className="truncate max-w-[280px] md:max-w-[500px] lg:max-w-[700px] xl:max-w-[900px]"
                    title={listing.businessAddress}
                  >
                    {listing.businessAddress}
                  </span>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      listing.businessAddress
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#0876FE] text-xs whitespace-nowrap hover:underline font-medium"
                  >
                    (View Map)
                  </a>
                </address>

                {/* Row 4: Action Buttons — Exact AE TitleAndLogo.js buttons */}
                <div className="flex flex-wrap gap-1.5 sm:gap-2 lg:gap-2.5 items-center pt-0.5">
                  <button
                    type="button"
                    onClick={handleRevealPhone}
                    className={`inline-flex items-center justify-center gap-1.5 h-[34px] min-w-[152px] px-[12px] rounded-[4px] border border-[#FF6E04] text-[12px] font-medium whitespace-nowrap cursor-pointer transition-colors ${showNumber
                      ? "bg-[#FF6E04] text-white"
                      : "bg-white text-[#FF6E04] hover:bg-orange-50"
                      }`}
                  >
                    <PhoneSvg
                      fill={showNumber ? "white" : "none"}
                      stroke={showNumber ? "white" : "#FF6E04"}
                    />
                    <span className="mt-[1px]">{showNumber ? phoneFull : "SHOW NUMBER"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setEnquirePopOpen(true)}
                    className="inline-flex items-center justify-center gap-1.5 h-[34px] min-w-[152px] px-[12px] rounded-[4px] bg-[#0876FE] hover:bg-blue-700 text-white text-[12px] font-medium whitespace-nowrap cursor-pointer transition-colors"
                  >
                    <ChatSvg stroke="white" />
                    <span className="mt-[1px]">{ctaLabel}</span>
                  </button>

                  <a
                    href={`https://wa.me/${`${listing.countryCode || "+91"}${listing.mobileNumber || ""}`.replace(/\D/g, "")}?text=${waMsg}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => statService.trackEvent("business", listing.slug, "whatsapp")}
                    className="inline-flex items-center gap-1.5 h-[32px] px-3 rounded bg-[#00a884] hover:bg-[#009272] text-white text-[12px] font-semibold transition-colors cursor-pointer shadow-xs whitespace-nowrap shrink-0"
                  >
                    <WhatsAppFaIcon />
                    <span>WhatsApp</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => setShareOpen(true)}
                    className="inline-flex items-center gap-1.5 h-[32px] px-3 rounded border border-gray-300 bg-white hover:bg-gray-50 text-black text-[12px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <svg
                      className="shrink-0"
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#000000"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <circle cx="18" cy="5" r="3" />
                      <circle cx="6" cy="12" r="3" />
                      <circle cx="18" cy="19" r="3" />
                      <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                      <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                    </svg>
                    <span>Share</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRatePopOpen(true)}
                    className="inline-flex items-center gap-1.5 h-[32px] px-[10px] rounded-[4px] border border-[#D1D1D1] bg-white hover:bg-gray-50 text-black text-[12px] font-medium whitespace-nowrap cursor-pointer transition-colors"
                  >
                    <GoldenStar size={15} filled />
                    <span className="mt-[1px]">RATE US</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* ─── DESKTOP FULL-WIDTH GALLERY ABOVE 2-COL SPLIT (AE FullWidthGallery) ─── */}
          {hasDesktopFullGrid && (
            <div className="hidden md:block w-full mt-1 mb-4">
              <ListingImageGallery
                images={listing.images}
                title={listing.businessName}
                mode="grid"
              />
            </div>
          )}

          {/* ─── TWO-COLUMN BODY (AE flex w-full justify-between max-md:flex-col md:mt-1) ─── */}
          <div className="flex w-full justify-between max-md:flex-col md:mt-1">
            {/* ── LEFT COLUMN (64.5%) ── */}
            <div className="w-full md:w-[64.5%] min-w-0">
              {/* Desktop Bank Branch & IFSC Details Card */}
              {(listing as any).bankDetail && (
                <div className="hidden md:block bg-gradient-to-br from-blue-50/80 via-white to-orange-50/40 border border-blue-200/80 rounded-xl p-5 mb-4 shadow-2xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">
                        Bank Branch &amp; IFSC Details
                      </h2>
                      {(listing as any).bankDetail.bankName && (
                        <p className="text-xs text-slate-600 mt-0.5">
                          {(listing as any).bankDetail.bankName}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {(listing as any).bankDetail.bankCategory?.name && (
                        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800">
                          {(listing as any).bankDetail.bankCategory.name}
                        </span>
                      )}
                      {(listing as any).bankDetail.bankType?.name && (
                        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-orange-100 text-[#FF6E04]">
                          {(listing as any).bankDetail.bankType.name}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                    {(listing as any).bankDetail.ifsc && (
                      <div className="bg-white rounded-lg p-3 border border-blue-100">
                        <p className="text-[10px] uppercase font-bold text-slate-400">IFSC Code</p>
                        <p className="text-sm font-bold text-slate-900 tracking-wide mt-0.5">
                          {(listing as any).bankDetail.ifsc}
                        </p>
                      </div>
                    )}
                    {(listing as any).bankDetail.branchCode && (
                      <div className="bg-white rounded-lg p-3 border border-blue-100">
                        <p className="text-[10px] uppercase font-bold text-slate-400">Branch Code</p>
                        <p className="text-sm font-semibold text-slate-900 mt-0.5">
                          {(listing as any).bankDetail.branchCode}
                        </p>
                      </div>
                    )}
                    {(listing as any).bankDetail.branchName && (
                      <div className="bg-white rounded-lg p-3 border border-blue-100">
                        <p className="text-[10px] uppercase font-bold text-slate-400">Branch Name</p>
                        <p className="text-sm font-semibold text-slate-900 mt-0.5 truncate" title={(listing as any).bankDetail.branchName}>
                          {(listing as any).bankDetail.branchName}
                        </p>
                      </div>
                    )}
                    {(listing as any).bankDetail.micr && (
                      <div className="bg-white rounded-lg p-3 border border-blue-100">
                        <p className="text-[10px] uppercase font-bold text-slate-400">MICR Code</p>
                        <p className="text-sm font-semibold text-slate-900 mt-0.5">
                          {(listing as any).bankDetail.micr}
                        </p>
                      </div>
                    )}
                    {(listing as any).bankDetail.pincode && (
                      <div className="bg-white rounded-lg p-3 border border-blue-100">
                        <p className="text-[10px] uppercase font-bold text-slate-400">Pincode</p>
                        <p className="text-sm font-semibold text-slate-900 mt-0.5">
                          {(listing as any).bankDetail.pincode}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Mobile SliderCard OR desktop SliderCard if < 3 images */}
              <div className={hasDesktopFullGrid ? "md:hidden w-full mb-4" : "w-full mb-4"}>
                <ListingImageGallery
                  images={listing.images}
                  title={listing.businessName}
                  mode="slider"
                />
              </div>

              {/* ─── MOBILE TitleAndLogoMobile (exact AE TitleAndLogoMobile.js) ─── */}
              <div ref={mobileTitleRef} className="md:hidden mx-auto w-full">
                <section className="mt-2 h-full space-y-1.5">
                  <h2 className="font-semibold text-lg md:text-xl text-black leading-snug capitalize">
                    {listing.businessName}
                  </h2>

                  <div
                    title={listing.businessAddress}
                    className="text-gray-800 font-normal flex items-center w-full gap-1.5 text-sm py-0.5"
                  >
                    <LocationPinSvg width={13} height={18} fill="#6B7280" />
                    <span className="truncate text-sm flex-1">{listing.businessAddress}</span>
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                        listing.businessAddress
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="uppercase font-semibold text-sm relative whitespace-nowrap text-[#0876FE] shrink-0"
                    >
                      (view map)
                    </a>
                  </div>

                  <div className="flex justify-between items-center gap-2 py-2 border-y border-gray-100 mt-1">
                    <h6 className="font-semibold truncate text-sm text-[#FF6E04] min-w-0 flex-1">
                      {catName}
                      {subCatName ? ` • ${subCatName}` : ""}
                    </h6>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {listing.isVerified && (
                        <span className="inline-flex items-center justify-center bg-[#EEF7FF] text-[#FF6E04] gap-1 py-0.5 px-2.5 rounded-full text-[13px] font-bold whitespace-nowrap shrink-0">
                          <AgVerifiedSvg size={13} />
                          <span>AG</span>
                          <span className="text-black">Verified</span>
                        </span>
                      )}
                      {isTrusted && (
                        <span className="inline-flex items-center justify-center gap-1 py-0.5 px-2.5 rounded-full text-[13px] font-bold bg-gradient-to-r from-[#FFF6DE] via-[#FCEAB0] to-[#F9DB7D] text-[#8A6A00] border border-[#E5C158] shadow-xs whitespace-nowrap shrink-0">
                          <ShieldCheck size={13} className="text-[#B8860B]" strokeWidth={2.5} />
                          <span>Trusted</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Structured rating, review CTA, location & views block */}
                  <div className="border-b border-gray-100 pb-2 pt-1 space-y-2">
                    <div className="flex justify-between items-center gap-2 text-sm">
                      {avgRatingNum > 0 || totalReviews > 0 ? (
                        <div className="flex items-center gap-2 min-w-0">
                          {avgRatingNum > 0 && (
                            <span className="inline-flex items-center gap-1 bg-[#3D8727] text-white px-2 py-0.5 rounded text-sm font-semibold shrink-0 leading-tight">
                              <span>{avgRating}</span>
                              <Star size={12} className="fill-[#FFD700] text-[#FFD700] shrink-0" />
                            </span>
                          )}
                          <div className="flex items-center gap-0.5 shrink-0">
                            {[1, 2, 3, 4, 5].map((starIdx) => (
                              <GoldenStar
                                key={starIdx}
                                size={16}
                                filled={starIdx <= Math.round(avgRatingNum)}
                              />
                            ))}
                          </div>
                          {totalReviews > 0 && (
                            <span className="text-sm text-gray-600 font-normal truncate">
                              ({totalReviews} {totalReviews === 1 ? "Rating" : "Ratings"})
                            </span>
                          )}
                        </div>
                      ) : (
                        <div />
                      )}

                      <button
                        type="button"
                        onClick={() => setRatePopOpen(true)}
                        className="inline-flex items-center gap-1.5 bg-[#FFF8F3] text-[#FF6E04] px-3 py-1 rounded-full text-sm font-semibold shrink-0 hover:bg-orange-100/70 transition cursor-pointer"
                      >
                        <GoldenStar size={16} filled />
                        <span>Rate us</span>
                      </button>
                    </div>

                    {/* Sub-row 2: City / Location & Views */}
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-gray-100 text-sm">
                      <span className="inline-flex items-center gap-1.5 min-w-0 font-medium text-gray-800">
                        <LocationPinSvg width={12} height={16} fill="#6B7280" />
                        <span className="truncate">{listing.locality || listing.city}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 shrink-0 text-gray-700 font-medium">
                        <Eye className="w-4 h-4 text-gray-500" />
                        <span>{Number(listing.views || 0).toLocaleString()} views</span>
                      </span>
                    </div>

                    {/* Sub-row 3: Business Hours */}
                    <div className="pt-2 border-t border-gray-100">
                      <BusinessHours openingHours={listing.workingHours} mobile={true} />
                    </div>
                  </div>

                  <div className="pt-1" />

                  {/* Bank Branch Details (shown when listing is a Bank with bankDetail metadata) */}
                  {(listing as any).bankDetail && (
                    <div className="bg-blue-50/60 border border-blue-200/80 rounded-xl p-4 my-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <h3 className="text-sm font-bold text-slate-900">
                          Bank Branch &amp; IFSC Details
                        </h3>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {(listing as any).bankDetail.bankCategory?.name && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800">
                              {(listing as any).bankDetail.bankCategory.name}
                            </span>
                          )}
                          {(listing as any).bankDetail.bankType?.name && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-orange-100 text-[#FF6E04]">
                              {(listing as any).bankDetail.bankType.name}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                        {(listing as any).bankDetail.ifsc && (
                          <div className="bg-white rounded-lg p-2.5 border border-blue-100">
                            <p className="text-[10px] uppercase font-bold text-slate-400">IFSC Code</p>
                            <p className="font-bold text-slate-900 tracking-wide mt-0.5">
                              {(listing as any).bankDetail.ifsc}
                            </p>
                          </div>
                        )}
                        {(listing as any).bankDetail.branchCode && (
                          <div className="bg-white rounded-lg p-2.5 border border-blue-100">
                            <p className="text-[10px] uppercase font-bold text-slate-400">Branch Code</p>
                            <p className="font-semibold text-slate-900 mt-0.5">
                              {(listing as any).bankDetail.branchCode}
                            </p>
                          </div>
                        )}
                        {(listing as any).bankDetail.branchName && (
                          <div className="bg-white rounded-lg p-2.5 border border-blue-100">
                            <p className="text-[10px] uppercase font-bold text-slate-400">Branch</p>
                            <p className="font-semibold text-slate-900 mt-0.5 truncate">
                              {(listing as any).bankDetail.branchName}
                            </p>
                          </div>
                        )}
                        {(listing as any).bankDetail.micr && (
                          <div className="bg-white rounded-lg p-2.5 border border-blue-100">
                            <p className="text-[10px] uppercase font-bold text-slate-400">MICR Code</p>
                            <p className="font-semibold text-slate-900 mt-0.5">
                              {(listing as any).bankDetail.micr}
                            </p>
                          </div>
                        )}
                        {(listing as any).bankDetail.pincode && (
                          <div className="bg-white rounded-lg p-2.5 border border-blue-100">
                            <p className="text-[10px] uppercase font-bold text-slate-400">Pincode</p>
                            <p className="font-semibold text-slate-900 mt-0.5">
                              {(listing as any).bankDetail.pincode}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Mobile CTA buttons */}
                  <div className="flex justify-between gap-1.5 sm:gap-2 items-center w-full md:hidden">
                    <button
                      type="button"
                      onClick={handleCallMobile}
                      className={`flex-1 min-w-0 h-[36px] px-2 rounded-[4px] border border-[#FF6E04] font-bold text-[13px] flex items-center justify-center gap-1.5 cursor-pointer ${showNumber ? "bg-[#FF6E04] text-white" : "bg-white text-[#FF6E04]"
                        }`}
                    >
                      <PhoneSvg
                        fill={showNumber ? "white" : "#FF6E04"}
                        stroke={showNumber ? "white" : "#FF6E04"}
                      />
                      <span className="truncate">{showNumber ? phoneFull : "CALL NOW"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setEnquirePopOpen(true)}
                      className="flex-1 min-w-0 h-[36px] px-2 rounded-[4px] border border-black bg-white text-black font-bold text-[13px] flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <ChatSvg stroke="black" />
                      <span className="truncate">{ctaLabel}</span>
                    </button>

                    <a
                      href={`https://wa.me/${`${listing.countryCode || "+91"}${listing.mobileNumber || ""}`.replace(/\D/g, "")}?text=${waMsg}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => statService.trackEvent("business", listing.slug, "whatsapp")}
                      className="w-[36px] h-[36px] rounded bg-[#00a884] hover:bg-[#009272] text-white flex items-center justify-center shrink-0 shadow-xs transition"
                      title="WhatsApp"
                    >
                      <WhatsAppFaIcon className="w-5 h-5 text-white" />
                    </a>

                    {listing.websiteLink && (
                      <button
                        type="button"
                        onClick={() => openWebsitePopup(listing.websiteLink!)}
                        className="border border-[#EEEEEE] text-[#838383] px-2 h-[35px] rounded flex items-center justify-center hover:bg-gray-50 transition shrink-0 cursor-pointer"
                        title="Visit Website"
                        aria-label="Visit Website"
                      >
                        <Globe className="w-4 h-4 text-[#838383]" />
                      </button>
                    )}
                  </div>

                  <hr className="text-gray-200 my-2" />

                  <div className="flex justify-between items-center bg-white text-xs rounded-b-lg">
                    <button
                      type="button"
                      onClick={() => setReportOpen(true)}
                      className="text-[#E06C5E] px-3 py-1 rounded cursor-pointer"
                    >
                      Report Ad
                    </button>
                    {listing.isClaimed ? (
                      <span className="inline-flex items-center gap-1 font-semibold bg-emerald-50 text-emerald-700 border border-emerald-300 px-2.5 py-1 text-xs rounded shadow-xs">
                        <CircleCheck className="w-3.5 h-3.5 text-emerald-600" />
                        Claimed
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setClaimOpen(true)}
                        className="text-gray-700 bg-gray-100 hover:bg-gray-200 px-3 py-1 rounded font-medium text-xs cursor-pointer transition"
                      >
                        Claim this Business
                      </button>
                    )}
                  </div>
                </section>
              </div>

              {/* ─── ABOUT US (exact AE [slug].js line 1007) ─── */}
              <div className="mt-5 md:pl-2 px-1">
                <h2 className="font-semibold uppercase text-lg md:text-xl text-black tracking-tight">
                  About Us
                </h2>
                <p className="text-[14px] text-black leading-relaxed font-normal mt-2 whitespace-pre-line">
                  {listing.description}
                </p>
              </div>

              {/* COURSES */}
              {listing.courses && listing.courses.length > 0 && (
                <InfoSection
                  title="COURSES"
                  description={`${listing.businessName} provides the following courses:`}
                  items={listing.courses}
                />
              )}

              {/* SERVICES */}
              {listing.services && listing.services.length > 0 && (
                <InfoSection
                  title="SERVICES"
                  description={`${listing.businessName} provides the following services:`}
                  items={listing.services}
                />
              )}

              {/* FACILITIES */}
              {listing.facilities && listing.facilities.length > 0 && (
                <InfoSection
                  title="FACILITIES"
                  description={`${listing.businessName} provides the following facilities:`}
                  items={listing.facilities}
                />
              )}

              {/* PAYMENT MODES */}
              {listing.paymentModes && listing.paymentModes.length > 0 && (
                <InfoSection
                  title="Payment Modes"
                  description={`${listing.businessName} accepts the following payment methods:`}
                  items={listing.paymentModes}
                />
              )}

              {/* FAQ SECTION */}
              <FAQSection
                faqs={
                  listing.faqs && listing.faqs.length > 0
                    ? listing.faqs
                    : generateBusinessFAQs(listing)
                }
              />

              {/* ─── OVERVIEW (exact AE [slug].js line 1108) ─── */}
              <div className="max-w-5xl mt-5 md:pl-2 px-1">
                <h2 className="font-semibold uppercase text-lg md:text-xl text-black tracking-tight">
                  Overview
                </h2>
                <div className="text-[14px] text-black leading-relaxed font-normal flex flex-col gap-4 mt-2 max-w-4xl">
                  <p>
                    {`${listing.businessName} is located at ${listing.businessAddress}, ${listing.city}.`}
                    {listing.services && listing.services.length > 0 && (
                      <span>
                        {" Their services include: "}
                        {listing.services.slice(0, 5).join(", ")}.
                      </span>
                    )}
                    {listing.paymentModes && listing.paymentModes.length > 0 && (
                      <span>
                        {" They accept payments: "}
                        {listing.paymentModes.slice(0, 5).join(", ")}.
                      </span>
                    )}
                  </p>
                  <p>
                    Scroll to the top for more details about {listing.businessName}.
                  </p>
                  <p>
                    Found this listing helpful? Tell {listing.businessName} you discovered them on{" "}
                    <strong className="text-[#FF6E04]">AddressGuru India</strong>.
                  </p>
                </div>
              </div>

              {/* ─── REVIEWS SECTION (AE-matched ReviewSection UI) ─── */}
              <div className="mt-5 md:pl-2 px-1">
                <CustomerReviewsSection
                  reviews={reviews}
                  avgRating={avgRating}
                  avgRatingNum={avgRatingNum}
                  totalReviews={totalReviews}
                  onWriteReview={() => setRatePopOpen(true)}
                />
              </div>
            </div>

            {/* ── RIGHT COLUMN (md:w-[34%] — exact AE [slug].js) ── */}
            <aside className="md:w-[34%] max-md:hidden h-auto mb-10 flex flex-col gap-5">
              <div className="sticky top-24">
                {/* 1. AE QuickInformation */}
                <div className="w-full max-md:hidden mb-3 rounded-lg border border-gray-300/80 shadow-xs bg-white">
                  <div className="bg-[#1f2937] text-white text-center py-2 font-semibold text-[15px] tracking-wide rounded-t-[7px]">
                    Quick Information
                  </div>

                  <div className="bg-[#F8F8F8] relative px-4 py-2 text-[14px] space-y-1.5 border-b border-gray-200">
                    <div className="flex items-center gap-2 text-[14px]">
                      <CategoryGridIcon />
                      <span className="font-semibold text-black">Category:</span>
                      <span className="font-medium text-[#FF6E04]">{catName}</span>
                    </div>

                    {subCatName && (
                      <div className="flex items-center gap-2 text-[14px]">
                        <CategoryGridIcon />
                        <span className="font-semibold text-black">Subcategory:</span>
                        <span className="font-medium text-[#FF6E04]">{subCatName}</span>
                      </div>
                    )}

                    {listing.workingHours && (
                      <div>
                        <BusinessHours openingHours={listing.workingHours} mobile={false} />
                      </div>
                    )}

                    {listing.establishedYear && (
                      <div className="flex items-start gap-1.5 py-0.5 text-[14px]">
                        <span className="font-semibold text-[14px] text-black shrink-0">
                          Established Year:
                        </span>
                        <span className="font-medium text-[14px] text-[#FF6E04]">
                          {listing.establishedYear}
                        </span>
                      </div>
                    )}

                    {listing.gstNumber && (
                      <div className="flex items-start gap-1.5 py-0.5 text-[14px]">
                        <span className="font-semibold text-[14px] text-black shrink-0">
                          GSTIN:
                        </span>
                        <span className="font-medium text-[14px] text-[#FF6E04]">
                          {listing.gstNumber}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap justify-between items-center bg-white p-2 px-3 border-t border-gray-200 gap-2 rounded-b-[7px]">
                    {listing.websiteLink && (
                      <button
                        type="button"
                        onClick={() => openWebsitePopup(listing.websiteLink!)}
                        className="bg-white border border-gray-300 text-black px-3 py-1.5 text-xs font-semibold rounded hover:bg-gray-50 transition-colors cursor-pointer"
                      >
                        Visit Website
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setReportOpen(true)}
                      className="font-semibold text-red-600 hover:text-red-700 px-2.5 py-1.5 text-xs cursor-pointer rounded transition-colors"
                    >
                      Report Ad
                    </button>
                    {listing.isClaimed ? (
                      <span className="inline-flex items-center gap-1 font-semibold bg-emerald-50 text-emerald-700 border border-emerald-300 px-2.5 py-1 text-xs rounded shadow-xs">
                        <CircleCheck className="w-3.5 h-3.5 text-emerald-600" />
                        Claimed
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setClaimOpen(true)}
                        className="font-semibold bg-gray-200 hover:bg-gray-300 text-black px-3 py-1.5 text-xs rounded cursor-pointer transition"
                      >
                        Claim this Business
                      </button>
                    )}
                  </div>
                </div>

                {/* 2. AE GetMoreInfo Embedded Card */}
                <div
                  id="lead-form"
                  className="bg-white w-full border border-gray-300 rounded-lg shadow-xs overflow-hidden mb-3.5"
                >
                  <div className="px-4 py-3 border-b border-gray-200">
                    <h3 className="font-semibold text-[15px] text-center text-black">
                      Get More Information From{" "}
                      <strong className="text-[#FF6E04]">{listing.businessName}</strong>
                    </h3>
                  </div>

                  <form onSubmit={handleGetMoreInfo} className="p-4 space-y-3">
                    <input
                      type="text"
                      placeholder="Full Name"
                      value={leadName}
                      onChange={(e) => setLeadName(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 focus:border-[#FF6E04] rounded-lg text-sm outline-hidden transition"
                    />
                    <input
                      type="email"
                      placeholder="Email Address"
                      value={leadEmail}
                      onChange={(e) => setLeadEmail(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 focus:border-[#FF6E04] rounded-lg text-sm outline-hidden transition"
                    />
                    <CountryCodePhoneInput
                      countryCode={leadCountryCode}
                      setCountryCode={setLeadCountryCode}
                      value={leadPhone}
                      onValueChange={setLeadPhone}
                      placeholder="Mobile Number"
                    />
                    <textarea
                      rows={2}
                      placeholder="Type your message..."
                      value={leadMsg}
                      onChange={(e) => setLeadMsg(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 focus:border-[#FF6E04] rounded-lg text-sm resize-none outline-hidden transition"
                    />
                    <button
                      type="submit"
                      className="w-full rounded-lg text-white font-semibold py-3 bg-[#FF6E04] hover:bg-[#FF5504] transition-all cursor-pointer text-sm"
                    >
                      Send Enquiry →
                    </button>
                  </form>
                </div>

                {/* 3. AE Useful Information */}
                <UserInformationCard />
              </div>
            </aside>
          </div>

          {/* Mobile UserInformation */}
          <div className="md:hidden mt-10">
            <UserInformationCard />
          </div>
        </div>
      </div>

      {/* ─── ENQUIRE POPUP (exact AE GetMoreInfo popup) ─── */}
      {enquirePopOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 md:p-6 bg-black/60 backdrop-blur-xs overflow-y-auto"
          onClick={() => setEnquirePopOpen(false)}
        >
          <div
            className="relative w-full max-w-lg md:max-w-2xl mx-auto bg-white rounded-xl shadow-2xl overflow-hidden border border-gray-100 flex flex-col md:flex-row max-h-[88vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setEnquirePopOpen(false)}
              className="absolute top-2.5 right-2.5 z-30 bg-white/90 hover:bg-white text-gray-500 hover:text-gray-900 rounded-full p-1 shadow-xs cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="hidden md:flex md:w-[38%] bg-gradient-to-b from-orange-50/70 via-white to-gray-50 p-6 flex-col justify-between border-r border-gray-100">
              <div>
                <div className="w-20 h-20 rounded-xl overflow-hidden border-2 border-orange-100 bg-white mb-4 shadow-xs flex items-center justify-center">
                  <img
                    src={resolveMediaUrl(listing.logo || listing.images?.[0], "/assets/bannerImg.png")}
                    alt={listing.businessName}
                    className="object-cover w-full h-full"
                  />
                </div>
                <h2 className="font-bold text-lg text-gray-900 leading-tight">
                  {listing.businessName}
                </h2>
                <p className="text-xs text-gray-500 mt-2 line-clamp-3 leading-relaxed">
                  {listing.businessAddress}
                </p>
                <div className="mt-5 bg-orange-100/60 border border-orange-200/80 rounded-xl p-3.5">
                  <p className="text-xs text-orange-950 font-medium">{ctaLabel}</p>
                  <p className="text-[11px] text-gray-600 mt-1 leading-normal">
                    Send your questions and {listing.businessName} will get back to you directly.
                  </p>
                </div>
              </div>
              <div className="pt-4 text-[11px] text-gray-400">Powered by AddressGuru India</div>
            </div>

            <div className="w-full md:w-[62%] flex flex-col min-h-0 overflow-y-auto">
              <div className="px-6 pt-5 pb-3 border-b border-gray-100">
                <h3 className="font-bold text-base text-gray-900">Send an Enquiry</h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Fill in the form below and we will connect you shortly.
                </p>
              </div>
              <form onSubmit={handlePopupEnquiry} className="p-4 sm:p-5 space-y-3">
                <input
                  type="text"
                  required
                  placeholder="Enter your full name *"
                  value={popName}
                  onChange={(e) => setPopName(e.target.value)}
                  className="w-full px-3 py-2 text-xs md:text-sm rounded-[3px] border border-gray-200 outline-none focus:border-orange-500"
                />
                <input
                  type="email"
                  required
                  placeholder="your.email@example.com *"
                  value={popEmail}
                  onChange={(e) => setPopEmail(e.target.value)}
                  className="w-full px-3 py-2 text-xs md:text-sm rounded-[3px] border border-gray-200 outline-none focus:border-orange-500"
                />
                <CountryCodePhoneInput
                  countryCode={popCountryCode}
                  setCountryCode={setPopCountryCode}
                  value={popPhone}
                  onValueChange={setPopPhone}
                  placeholder="Mobile number *"
                  rounded="rounded-[3px]"
                />
                <textarea
                  rows={2}
                  value={popMsg}
                  onChange={(e) => setPopMsg(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-[3px] border border-gray-200 outline-none focus:border-orange-500 resize-none"
                />
                <button
                  type="submit"
                  className="w-full rounded-[3px] text-white font-bold py-2.5 text-xs shadow-xs tracking-wider uppercase bg-[#FF6200] hover:bg-[#e65800] cursor-pointer"
                >
                  Send Enquiry →
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ─── RATE US POPUP ─── */}
      {ratePopOpen && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
          onClick={() => setRatePopOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 relative shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setRatePopOpen(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 cursor-pointer"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-xl font-bold text-gray-900 mb-1">Rate &amp; Review</h3>
            <p className="text-xs text-gray-500 mb-4">{listing.businessName}</p>
            <form onSubmit={handleReviewSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Select Rating
                </label>
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setRevRating(s)}
                      className="p-1 cursor-pointer"
                    >
                      <GoldenStar size={26} filled={s <= revRating} />
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="text"
                placeholder="Your Full Name *"
                value={revName}
                onChange={(e) => setRevName(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg outline-none focus:border-[#FF6E04]"
              />
              <input
                type="email"
                placeholder="Your Email"
                value={revEmail}
                onChange={(e) => setRevEmail(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg outline-none focus:border-[#FF6E04]"
              />
              <textarea
                rows={3}
                placeholder="Share your experience *"
                value={revComment}
                onChange={(e) => setRevComment(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg outline-none focus:border-[#FF6E04] resize-none"
              />
              <button
                type="submit"
                className="w-full py-2.5 bg-[#FF6E04] hover:bg-orange-600 text-white rounded-lg text-sm font-semibold cursor-pointer"
              >
                Submit Review
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ─── THANKS POPUP ─── */}
      {thanksType && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/55 p-4"
          onClick={() => setThanksType(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-sm w-full p-6 text-center shadow-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center text-xl font-bold">
              ✓
            </div>
            <h3 className="text-lg font-bold text-gray-900">
              {thanksType === "enquiry"
                ? "Enquiry Sent!"
                : thanksType === "rate"
                  ? "Thank You for Reviewing!"
                  : thanksType === "claim"
                    ? "Claim Submitted!"
                    : "Report Submitted"}
            </h3>
            <p className="text-xs text-gray-600">
              {thanksType === "claim"
                ? `Your claim request for ${listing.businessName} is now pending review. Check your email for 2-step verification instructions (reply from the listing email or WhatsApp from the listing phone).`
                : thanksType === "rate"
                  ? `Your review for ${listing.businessName} has been submitted and will appear after admin approval.`
                  : thanksType === "report"
                    ? `Your report for ${listing.businessName} has been sent to our moderation team for review.`
                    : `Your enquiry for ${listing.businessName} has been sent to the listing owner.`}
            </p>
            <button
              type="button"
              onClick={() => setThanksType(null)}
              className="px-5 py-2 bg-[#FF6E04] text-white text-xs font-bold rounded-lg cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* External Website Redirect Confirmation Popup (AE parity) */}
      {externalUrl && (
        <div
          className="fixed inset-0 z-[1000] bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setExternalUrl(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-100 space-y-4 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-full bg-orange-50 border border-orange-200 text-[#FF6E04] flex items-center justify-center mx-auto">
              <ExternalLink className="w-5 h-5" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-base font-bold text-gray-900">
                Leaving AddressGuru India
              </h3>
              <p className="text-xs text-gray-600 leading-relaxed">
                You are visiting an external website outside AddressGuru India. Please verify the link before sharing any personal information.
              </p>
            </div>
            <div className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-[11px] font-mono text-gray-700 break-all">
              {externalUrl}
            </div>
            <div className="flex items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setExternalUrl(null)}
                className="flex-1 py-2.5 px-4 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-xs font-semibold text-gray-700 cursor-pointer transition"
              >
                Stay Here
              </button>
              <a
                href={externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  statService.trackEvent("business", listing.slug, "website_visit");
                  setExternalUrl(null);
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-lg bg-[#FF6E04] hover:bg-orange-600 text-xs font-bold text-white shadow-xs transition"
              >
                Continue <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}

      <ClaimModal
        isOpen={claimOpen}
        onClose={() => setClaimOpen(false)}
        listingTitle={listing.businessName}
        onRequireLogin={openLoginModal}
        onSubmit={async (data) => {
          await catalogService.submitClaim({
            listingId: listing.id,
            listingTitle: listing.businessName,
            listingSlug: listing.slug,
            listingModel: "Business",
            claimantName: data.name,
            claimantEmail: data.email,
            countryCode: data.countryCode,
            claimantPhone: data.phone,
            verificationReason: data.reason,
            idProofImage: data.idProofImage,
          });
          setThanksType("claim");
        }}
      />

      <ReportModal
        isOpen={reportOpen}
        onClose={() => setReportOpen(false)}
        listingTitle={listing.businessName}
        onSubmit={async (payload) => {
          await catalogService.submitReport("business", listing.slug, payload);
          setThanksType("report");
        }}
      />

      <ShareModal
        isOpen={shareOpen}
        onClose={() => setShareOpen(false)}
        title={listing.businessName}
      />

      {/* ─── CENTERED 80%-WIDTH STICKY ACTION BAR (attached to bottom, appears after Title & Logo scrolls out) ─── */}
      <div
        aria-hidden={!showStickyBar}
        className={`fixed left-1/2 -translate-x-1/2 bottom-16 md:bottom-0 z-40 w-[92%] md:w-[80%] max-w-[1152px] transition-all duration-300 ease-out ${showStickyBar
          ? "translate-y-0 opacity-100 pointer-events-auto"
          : "translate-y-full opacity-0 pointer-events-none"
          }`}
      >
        <div className="w-full bg-white/75 backdrop-blur-lg border border-b-0 border-gray-200/80 rounded-t-2xl rounded-b-none shadow-[0_-8px_32px_-6px_rgba(15,23,42,0.18)]">
          <div className="px-4 py-3.5 md:px-6 md:py-4">
            {/* Desktop Layout */}
            <div className="hidden md:flex items-center justify-between gap-6">
              {/* Left: Logo + Title + Trust/Rating Badges */}
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-14 h-14 rounded-xl border border-gray-200/90 bg-white shrink-0 overflow-hidden shadow-2xs">
                  <img
                    src={resolveMediaUrl(listing.logo || listing.images?.[0], "/assets/bannerImg.png")}
                    alt={listing.businessName}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <h2 className="text-[20px] font-bold text-gray-900 truncate capitalize leading-tight">
                    {listing.businessName}
                  </h2>
                  <div className="flex items-center gap-2.5 mt-1.5 flex-wrap">
                    {(avgRatingNum > 0 || totalReviews > 0) && (
                      <div className="flex items-center gap-1.5">
                        {avgRatingNum > 0 && (
                          <span className="inline-flex items-center gap-0.5 bg-[#3D8727] text-white px-2 py-0.5 rounded text-xs font-semibold leading-none">
                            <span>{avgRating}</span>
                            <Star size={11} className="fill-[#FFD700] text-[#FFD700]" />
                          </span>
                        )}
                        {totalReviews > 0 && (
                          <span className="text-[13px] text-gray-600 font-medium">
                            {totalReviews} {totalReviews === 1 ? "Rating" : "Ratings"}
                          </span>
                        )}
                      </div>
                    )}
                    {listing.isVerified && (
                      <span className="inline-flex items-center bg-[#EEF7FF] text-[#FF6E04] gap-1 py-0.5 px-2.5 rounded-full text-xs font-bold">
                        <AgVerifiedSvg size={13} />
                        <span>AG</span>
                        <span className="text-black">Verified</span>
                      </span>
                    )}
                    {isTrusted && (
                      <span className="inline-flex items-center bg-gradient-to-r from-[#FFF6DE] via-[#FCEAB0] to-[#F9DB7D] text-[#8A6A00] gap-1 py-0.5 px-2.5 rounded-full text-xs font-bold border border-[#E5C158]">
                        <ShieldCheck size={13} className="text-[#B8860B]" strokeWidth={2.5} />
                        <span>Trusted</span>
                      </span>
                    )}
                    {listing.isClaimed && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                        <CircleCheck className="w-3.5 h-3.5 text-emerald-600" />
                        Claimed
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Right: AddressGuru Action Buttons */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleRevealPhone}
                  className={`inline-flex items-center justify-center gap-1.5 h-[36px] px-3.5 rounded-md border border-[#FF6E04] text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${showNumber
                    ? "bg-[#FF6E04] text-white"
                    : "bg-white/90 text-[#FF6E04] hover:bg-orange-50"
                    }`}
                >
                  <PhoneSvg
                    fill={showNumber ? "white" : "none"}
                    stroke={showNumber ? "white" : "#FF6E04"}
                  />
                  <span>{showNumber ? phoneFull : "Show Number"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setEnquirePopOpen(true)}
                  className="inline-flex items-center justify-center gap-1.5 h-[36px] px-4 rounded-md bg-[#0876FE] hover:bg-blue-700 text-white text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors shadow-xs"
                >
                  <ChatSvg stroke="white" />
                  <span>{ctaLabel}</span>
                </button>

                <a
                  href={`https://wa.me/${`${listing.countryCode || "+91"}${listing.mobileNumber || ""}`.replace(/\D/g, "")}?text=${waMsg}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => statService.trackEvent("business", listing.slug, "whatsapp")}
                  className="inline-flex items-center justify-center gap-1.5 h-[36px] px-3.5 rounded-md bg-[#00a884] hover:bg-[#009272] text-white text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors shadow-xs"
                >
                  <WhatsAppFaIcon className="w-4 h-4 text-white shrink-0" />
                  <span>WhatsApp</span>
                </a>

                <button
                  type="button"
                  onClick={() => setShareOpen(true)}
                  title="Share"
                  aria-label="Share listing"
                  className="inline-flex items-center justify-center w-[36px] h-[36px] rounded-md border border-gray-300 bg-white/90 hover:bg-gray-50 text-gray-700 cursor-pointer transition-colors"
                >
                  <Share2 className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setRatePopOpen(true)}
                  title="Rate Us"
                  aria-label="Rate this business"
                  className="inline-flex items-center justify-center w-[36px] h-[36px] rounded-md border border-gray-300 bg-white/90 hover:bg-orange-50 cursor-pointer transition-colors"
                >
                  <GoldenStar size={16} filled />
                </button>
              </div>
            </div>

            {/* Mobile Layout */}
            <div className="flex md:hidden flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-lg border border-gray-200 bg-white shrink-0 overflow-hidden">
                    <img
                      src={resolveMediaUrl(listing.logo || listing.images?.[0], "/assets/bannerImg.png")}
                      alt={listing.businessName}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <span className="text-sm font-bold text-gray-900 truncate capitalize">
                    {listing.businessName}
                  </span>
                </div>
                {avgRatingNum > 0 && (
                  <span className="inline-flex items-center gap-0.5 bg-[#3D8727] text-white px-2 py-0.5 rounded text-xs font-semibold shrink-0">
                    <span>{avgRating}</span>
                    <Star size={10} className="fill-[#FFD700] text-[#FFD700]" />
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCallMobile}
                  className={`flex-1 min-w-0 h-9 px-3 rounded-md border border-[#FF6E04] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${showNumber ? "bg-[#FF6E04] text-white" : "bg-white/90 text-[#FF6E04]"
                    }`}
                >
                  <PhoneSvg
                    fill={showNumber ? "white" : "#FF6E04"}
                    stroke={showNumber ? "white" : "#FF6E04"}
                  />
                  <span className="truncate">{showNumber ? phoneFull : "Call Now"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setEnquirePopOpen(true)}
                  className="flex-1 min-w-0 h-9 px-3 rounded-md bg-[#0876FE] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ChatSvg stroke="white" />
                  <span className="truncate">Enquire</span>
                </button>

                <a
                  href={`https://wa.me/${`${listing.countryCode || "+91"}${listing.mobileNumber || ""}`.replace(/\D/g, "")}?text=${waMsg}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => statService.trackEvent("business", listing.slug, "whatsapp")}
                  aria-label="WhatsApp"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-[#00a884] text-white shrink-0"
                >
                  <WhatsAppFaIcon className="w-4 h-4 text-white" />
                </a>

                <button
                  type="button"
                  onClick={() => setShareOpen(true)}
                  aria-label="Share"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-md border border-gray-300 bg-white/90 text-gray-700 shrink-0"
                >
                  <Share2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
