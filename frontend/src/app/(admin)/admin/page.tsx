"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/providers/AuthProvider";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { apiClient } from "@/lib/http/apiClient";
import { QuickLinksPanel } from "@/components/admin/dashboard/QuickLinksPanel";
import { AlertCard } from "@/components/admin/dashboard/AlertCard";
import { SectionCard } from "@/components/admin/dashboard/SectionCard";
import { StatRow } from "@/components/admin/dashboard/StatRow";
import { TrendChip } from "@/components/admin/dashboard/TrendChip";
import { TrendAreaChart } from "@/components/admin/dashboard/TrendAreaChart";
import { ListingsBarChart } from "@/components/admin/dashboard/ListingsBarChart";
import { GoogleListingsDonut } from "@/components/admin/dashboard/GoogleListingsDonut";

interface AdminOverviewData {
  businesses: { total: number; pending: number; approved: number; rejected: number };
  properties: { total: number; pending: number; approved: number; rejected: number };
  marketplace: { total: number; pending: number; approved: number; rejected: number };
  jobs: { total: number; pending: number; approved: number; rejected: number };
  users: number;
  claimsPending: number;
  reviews: number;
  reviewsPending?: number;
  enquiries: number;
  applicationsTotal?: number;
  reportsPending: number;
  plans: number;
  payments: number;
  totalViews: number;
  totalCalls?: number;
  totalWhatsapp?: number;
  totalWebsiteVisits?: number;
}

const EMPTY_OVERVIEW: AdminOverviewData = {
  businesses: { total: 0, pending: 0, approved: 0, rejected: 0 },
  properties: { total: 0, pending: 0, approved: 0, rejected: 0 },
  marketplace: { total: 0, pending: 0, approved: 0, rejected: 0 },
  jobs: { total: 0, pending: 0, approved: 0, rejected: 0 },
  users: 0,
  claimsPending: 0,
  reviews: 0,
  reviewsPending: 0,
  enquiries: 0,
  applicationsTotal: 0,
  reportsPending: 0,
  plans: 0,
  payments: 0,
  totalViews: 0,
  totalCalls: 0,
  totalWhatsapp: 0,
  totalWebsiteVisits: 0,
};

export default function AdminDashboardOverviewPage() {
  const { authReady } = useAuth();
  const { categories, cities } = useClassifieds();
  const [overview, setOverview] = useState<AdminOverviewData>(EMPTY_OVERVIEW);

  useEffect(() => {
    if (!authReady) return;
    let active = true;
    apiClient
      .get<AdminOverviewData>("/stats/admin/overview")
      .then((res) => {
        if (active && res && res.businesses) {
          setOverview(res);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [authReady]);

  const summary = {
    total: overview.businesses.total,
    approved: overview.businesses.approved,
    pending: overview.businesses.pending,
    rejected: overview.businesses.rejected,
    trusted: 0,
    totalViews: overview.totalViews,
  };
  const pendingProps = overview.properties.pending;
  const pendingMkt = overview.marketplace.pending;
  const pendingJobs = overview.jobs.pending;
  const pendingClaims = overview.claimsPending;
  const pendingReviews = overview.reviewsPending ?? 0;

  const totalAllListings =
    overview.businesses.total +
    overview.properties.total +
    overview.marketplace.total +
    overview.jobs.total;
  const totalViews = overview.totalViews;
  const totalLocalities = cities.reduce((acc, c) => acc + (c.localities?.length || 0), 0);

  const barBreakdown = [
    { name: "Businesses", count: overview.businesses.total },
    { name: "Properties", count: overview.properties.total },
    { name: "Marketplace", count: overview.marketplace.total },
    { name: "Jobs", count: overview.jobs.total },
  ];

  const donutData = [
    { name: "Approved", value: Math.max(1, summary.approved) },
    { name: "Pending", value: summary.pending },
    { name: "Rejected", value: summary.rejected },
  ];

  return (
    <div className="space-y-5">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-xl lg:text-2xl font-black text-stone-900 tracking-tight">
            Admin Overview &amp; Operations
          </h1>
          <p className="text-xs text-stone-500">
            Live telemetry across India businesses, real estate, marketplace, jobs &amp; CRM pipelines
          </p>
        </div>
        <TrendChip value={`${overview.reportsPending} Pending Reports`} />
      </div>

      {/* Exact AE QuickLinksPanel */}
      <QuickLinksPanel />

      {/* Exact AE Needs Attention Row */}
      <div>
        <h2 className="text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-2.5">
          Needs Attention
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <AlertCard
            title="Pending Businesses"
            count={summary.pending}
            subtitle="Review Queue"
            href="/admin/business-listings"
            accent="orange"
          />
          <AlertCard
            title="Pending Classifieds"
            count={pendingProps + pendingMkt + pendingJobs}
            subtitle="Prop / Mkt / Jobs"
            href="/admin/property-listings"
            accent="blue"
          />
          <AlertCard
            title="Pending Claims"
            count={pendingClaims}
            subtitle="Ownership Check"
            href="/admin/claims"
            accent="red"
          />
          <AlertCard
            title="Pending Reviews"
            count={pendingReviews}
            subtitle="Approval Queue"
            href="/admin/reviews"
            accent="stone"
          />
        </div>
      </div>

      {/* Exact AE Main 3-Col Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <SectionCard title="Users & Partners" accent="blue" badge={overview.users}>
          <div className="space-y-0.5 mb-3">
            <StatRow label="Registered Accounts" value={overview.users.toLocaleString("en-IN")} accent="blue" />
            <StatRow label="Pending Reports" value={overview.reportsPending} accent="orange" />
            <StatRow label="Pending Claims" value={overview.claimsPending} accent="stone" />
          </div>
          <TrendAreaChart data={barBreakdown.map((b) => ({ label: b.name.slice(0, 4), value: b.count }))} stroke="#3B82F6" height={88} />
        </SectionCard>

        <SectionCard title="Directory Inventory" accent="orange" badge={totalAllListings}>
          <div className="space-y-0.5 mb-3">
            <StatRow label="Businesses" value={overview.businesses.total.toLocaleString("en-IN")} accent="orange" />
            <StatRow label="Properties / Marketplace" value={`${overview.properties.total} / ${overview.marketplace.total}`} accent="red" />
            <StatRow label="Jobs" value={overview.jobs.total.toLocaleString("en-IN")} accent="blue" />
          </div>
          <ListingsBarChart data={barBreakdown} />
        </SectionCard>

        <SectionCard
          title="Engagement"
          accent="stone"
          action={<TrendChip value="Live DB" />}
        >
          <div className="space-y-0.5 mb-3">
            <StatRow label="Total Views (All 4)" value={totalViews.toLocaleString("en-IN")} accent="orange" />
            <StatRow label="Calls / WhatsApp" value={`${(overview.totalCalls || 0).toLocaleString("en-IN")} / ${(overview.totalWhatsapp || 0).toLocaleString("en-IN")}`} accent="blue" />
            <StatRow label="Enquiries / Apps" value={`${overview.enquiries.toLocaleString("en-IN")} / ${(overview.applicationsTotal || 0).toLocaleString("en-IN")}`} accent="stone" />
          </div>
          <TrendAreaChart data={barBreakdown.map((b) => ({ label: b.name.slice(0, 4), value: b.count }))} stroke="#F97316" height={88} />
        </SectionCard>
      </div>

      {/* Row 2 3-Col Grid: Revenue/Plans, Catalogue, Moderation Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <SectionCard title="Revenue & Plans" accent="orange" badge={overview.payments}>
          <StatRow label="Payment Records" value={overview.payments} accent="orange" />
          <StatRow label="Active Plans" value={overview.plans} accent="blue" />
          <StatRow label="Pending Properties" value={overview.properties.pending} accent="stone" />
          <StatRow label="Pending Jobs / Mkt" value={`${overview.jobs.pending} / ${overview.marketplace.pending}`} accent="red" />
        </SectionCard>

        <SectionCard title="Catalogue & Geography" accent="blue" badge="India">
          <StatRow label="Active Categories" value={categories.length} accent="blue" />
          <StatRow label="Cities Preloaded" value={cities.length} accent="orange" />
          <StatRow label="Localities Indexed" value={totalLocalities} accent="stone" />
          <StatRow label="Published Reviews" value={overview.reviews.toLocaleString("en-IN")} accent="blue" />
        </SectionCard>

        <SectionCard title="Listing Status Breakdown" accent="stone" badge="Health">
          <GoogleListingsDonut
            data={donutData}
            centerValue={overview.businesses.total}
            centerLabel="Businesses"
          />
          <div className="grid grid-cols-3 gap-1 text-center text-[10px] font-semibold text-stone-600 mt-1">
            <span>Approved: {summary.approved}</span>
            <span>Pending: {summary.pending}</span>
            <span>Rejected: {summary.rejected}</span>
          </div>
        </SectionCard>
      </div>

      {/* Exact AE Bottom Footer Summary Bar */}
      <div className="bg-white rounded-2xl border border-stone-200 px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 text-xs shadow-2xs">
        <span className="text-stone-500">
          Total Users: <strong className="text-stone-900">{overview.users.toLocaleString("en-IN")}</strong>
        </span>
        <span className="text-stone-500">
          Total Portal Listings: <strong className="text-stone-900">{totalAllListings.toLocaleString("en-IN")}</strong>
        </span>
        <span className="text-stone-500">
          Categories: <strong className="text-stone-900">{categories.length}</strong>
        </span>
        <span className="text-stone-500">
          Cumulative Views: <strong className="text-stone-900">{totalViews.toLocaleString("en-IN")}</strong>
        </span>
        <span className="text-stone-500">
          Enquiries:{" "}
          <strong className="text-emerald-700">
            {overview.enquiries.toLocaleString("en-IN")}
          </strong>
        </span>
      </div>
    </div>
  );
}
