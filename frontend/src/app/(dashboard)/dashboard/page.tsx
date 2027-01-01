"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Building2, Home, Briefcase, ShoppingBag, ArrowRight } from "lucide-react";
import { useAuth } from "@/providers/AuthProvider";
import { useListings } from "@/providers/ListingsProvider";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { statService } from "@/services/stat.service";
import { DashboardOverview } from "@/components/dashboard/DashboardOverview";
import { DashboardGraph } from "@/components/dashboard/DashboardGraph";
import { CountCard } from "@/components/dashboard/CountCard";
import { MyListingsView } from "@/components/dashboard/MyListingsView";
import { PostAdsModal, PostAdModuleType } from "@/components/dashboard/PostAdsModal";

const MODULE_CARDS = [
  {
    type: "business",
    title: "Business Listings",
    desc: "List your shop, clinic, agency or local service",
    href: "/dashboard/listing-forms",
    icon: Building2,
    tone: "bg-orange-50 text-[#FF6E04] border-orange-200",
  },
  {
    type: "property",
    title: "Properties",
    desc: "Post flats, houses, offices or plots for rent/sale",
    href: "/dashboard/properties-listing",
    icon: Home,
    tone: "bg-blue-50 text-blue-700 border-blue-200",
  },
  {
    type: "job",
    title: "Jobs",
    desc: "Publish job openings & hire verified candidates",
    href: "/dashboard/jobs-listing",
    icon: Briefcase,
    tone: "bg-purple-50 text-purple-700 border-purple-200",
  },
  {
    type: "marketplace",
    title: "Marketplace",
    desc: "Sell electronics, furniture, vehicles & products",
    href: "/dashboard/marketplace-listing",
    icon: ShoppingBag,
    tone: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
] as const;

export default function DashboardOverviewPage() {
  const { user, authReady, isAuthenticated } = useAuth();
  const { myListings } = useListings();
  const { myProperties, myMarketplaceItems, myJobs, enquiries, categories } = useClassifieds();
  const [postAdsOpen, setPostAdsOpen] = useState(false);
  const [postAdsModule, setPostAdsModule] = useState<PostAdModuleType | undefined>(undefined);
  const [overview, setOverview] = useState<{
    totalViews: number;
    totalCalls: number;
    totalWhatsapp: number;
    totalEnquiries: number;
    totalWebsiteVisits: number;
    totalReviews: number;
    totalApplications: number;
    pendingClaims: number;
    dailyTrend: Array<{ date: string; label: string; views: number; calls: number; whatsapp: number; leads: number }>;
  } | null>(null);

  useEffect(() => {
    if (!authReady || !isAuthenticated) return;
    let active = true;
    statService
      .getMyOverview()
      .then((res) => {
        if (active && res) setOverview(res);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [authReady, isAuthenticated]);

  const openPostAds = (mod?: PostAdModuleType) => {
    setPostAdsModule(mod);
    setPostAdsOpen(true);
  };

  const totalViews =
    overview?.totalViews ??
    myListings.reduce((acc, l) => acc + (l.views || 0), 0) +
      myProperties.reduce((acc, l) => acc + (l.views || 0), 0) +
      myMarketplaceItems.reduce((acc, l) => acc + (l.views || 0), 0) +
      myJobs.reduce((acc, l) => acc + (l.views || 0), 0);
  const totalCalls = overview?.totalCalls ?? myListings.reduce((acc, l) => acc + (l.callsCount || 0), 0);
  const totalWhatsapp = overview?.totalWhatsapp ?? 0;
  const totalLeads = overview?.totalEnquiries ?? enquiries.length;
  const totalReviews = overview?.totalReviews ?? 0;
  const websiteVisits = overview?.totalWebsiteVisits ?? 0;

  const totalMyItems =
    myListings.length + myProperties.length + myMarketplaceItems.length + myJobs.length;

  return (
    <div className="space-y-5">
      {/* Hero Banner */}
      <section className="bg-[#D1E9FD] rounded-xl border border-blue-200/70 flex flex-col md:flex-row items-center justify-between px-6 lg:px-8 py-5 gap-4 overflow-hidden">
        <div className="space-y-2.5 max-w-xl">
          <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/80 text-blue-800">
            Welcome back, {user?.name || "Business Partner"}
          </span>
          <h1 className="text-2xl lg:text-3xl font-black text-[#1A1A1A] leading-tight">
            Grow Faster. Sell Smarter.
          </h1>
          <p className="text-xs lg:text-sm text-gray-700">
            Manage your own listings, leads, and enquiries across Business Listings, Properties, Jobs, and Marketplace.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => openPostAds()}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#FF6E04] hover:bg-orange-600 text-white text-xs font-extrabold tracking-wide shadow-sm transition cursor-pointer"
            >
              <Plus size={14} /> Post Ads
            </button>
            <Link
              href="/our-plans"
              className="px-4 py-2.5 rounded-lg bg-white hover:bg-gray-50 text-gray-900 border border-blue-200 text-xs font-bold shadow-2xs transition"
            >
              View Plans
            </Link>
          </div>
        </div>

        <div className="w-52 lg:w-64 shrink-0 hidden sm:block">
          <img
            src="/assets/illustrator.png"
            alt="Grow Your Business on AddressGuru India"
            className="w-full h-auto object-contain"
          />
        </div>
      </section>

      {/* If the user has NO listings yet: show Post Ads module cards launching the unified popup */}
      {totalMyItems === 0 && (
        <section className="bg-white rounded-xl border border-orange-200 p-5 lg:p-6 space-y-4 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-black text-gray-900">
                You haven&apos;t posted any listings yet
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Choose a module below (Business Listings, Properties, Jobs, or Marketplace) to select your category &amp; sub-category and post your ad.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openPostAds()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#FF6E04] hover:bg-orange-600 text-white text-xs font-bold cursor-pointer w-fit"
            >
              <Plus size={14} /> Post Ads
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {MODULE_CARDS.map((mod) => {
              const Icon = mod.icon;
              const count = categories.filter(
                (c) =>
                  String(c.type || "business").toLowerCase() === mod.type &&
                  (c as typeof c & { parentId?: number | string | null }).parentId == null &&
                  !/\btest\b/i.test(c.name || "")
              ).length;
              return (
                <button
                  key={mod.type}
                  type="button"
                  onClick={() => openPostAds(mod.type)}
                  className="text-left p-4 rounded-xl border border-gray-200 hover:border-[#FF6E04] hover:shadow-sm transition bg-white flex flex-col justify-between gap-3 cursor-pointer"
                >
                  <div className="flex items-center justify-between w-full">
                    <div className={`w-9 h-9 rounded-lg border flex items-center justify-center ${mod.tone}`}>
                      <Icon size={17} />
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                      {count} {count === 1 ? "Category" : "Categories"}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-gray-900 flex items-center justify-between">
                      <span>{mod.title}</span>
                      <ArrowRight size={14} className="text-[#FF6E04]" />
                    </p>
                    <p className="text-[11px] text-gray-500 mt-1">{mod.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* User-Scoped TOTAL OVERVIEW */}
      <DashboardOverview
        totalViews={totalViews}
        totalCalls={totalCalls}
        totalWhatsapp={totalWhatsapp}
        totalLeads={totalLeads}
        totalReviews={totalReviews}
        websiteVisits={websiteVisits}
      />

      {/* User-Scoped Graph Card */}
      <DashboardGraph
        dailyTrend={overview?.dailyTrend || []}
        totalViews={totalViews}
        totalCalls={totalCalls}
        totalLeads={totalLeads}
        listingsCount={myListings.length}
        propertiesCount={myProperties.length}
        marketplaceCount={myMarketplaceItems.length}
        jobsCount={myJobs.length}
      />

      {/* User-Scoped Row of 5 Pill CountCards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <CountCard
          label="My Listings"
          count={myListings.length}
          img="/assets/count-listings.png"
          href="/dashboard/listings"
        />
        <CountCard
          label="Products"
          count={myMarketplaceItems.length}
          img="/assets/count-products.png"
          href="/dashboard/marketplace"
        />
        <CountCard
          label="Active Jobs"
          count={myJobs.length}
          img="/assets/count-jobs.png"
          href="/dashboard/jobs"
        />
        <CountCard
          label="Properties"
          count={myProperties.length}
          img="/assets/count-properties.png"
          href="/dashboard/properties"
        />
        <CountCard
          label="Reviews"
          count={totalReviews}
          img="/assets/count-reviews.png"
          href="/dashboard/my-reviews"
        />
      </div>

      {/* User-Scoped MyListings Preview */}
      <MyListingsView limit={4} onOpenPostAds={() => openPostAds()} />

      <PostAdsModal
        isOpen={postAdsOpen}
        onClose={() => {
          setPostAdsOpen(false);
          setPostAdsModule(undefined);
        }}
        initialModule={postAdsModule}
      />
    </div>
  );
}
