"use client";

import React from "react";
import { useListings } from "@/providers/ListingsProvider";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { adminController } from "@/controllers/admin.controller";
import { MOCK_USERS, MOCK_PLANS, MOCK_REVIEWS, MOCK_PAYMENTS } from "@/data/mock";
import { formatCurrency } from "@/utils/formatters";
import { QuickLinksPanel } from "@/components/admin/dashboard/QuickLinksPanel";
import { AlertCard } from "@/components/admin/dashboard/AlertCard";
import { SectionCard } from "@/components/admin/dashboard/SectionCard";
import { StatRow } from "@/components/admin/dashboard/StatRow";
import { TrendChip } from "@/components/admin/dashboard/TrendChip";
import { TrendAreaChart } from "@/components/admin/dashboard/TrendAreaChart";
import { ListingsBarChart } from "@/components/admin/dashboard/ListingsBarChart";
import { GoogleListingsDonut } from "@/components/admin/dashboard/GoogleListingsDonut";

export default function AdminDashboardOverviewPage() {
  const { listings } = useListings();
  const {
    properties,
    marketplaceItems,
    jobs,
    categories,
    cities,
    enquiries,
    claims,
  } = useClassifieds();

  const summary = adminController.computeListingSummary(listings);
  const pendingProps = properties.filter((p) => p.status === "pending").length;
  const pendingMkt = marketplaceItems.filter((m) => m.status === "pending").length;
  const pendingJobs = jobs.filter((j) => j.status === "pending").length;
  const pendingClaims = claims.filter((c) => c.status === "pending").length;
  const pendingReviews = MOCK_REVIEWS.filter((r) => r.status === "pending").length;

  const onlineUsers = MOCK_USERS.filter((u) => u.isOnline).length;
  const totalAllListings =
    listings.length + properties.length + marketplaceItems.length + jobs.length;
  const totalCalls = listings.reduce((acc, l) => acc + (l.callsCount || 0), 0);
  const totalViews =
    summary.totalViews +
    properties.reduce((a, p) => a + (p.views || 0), 0) +
    marketplaceItems.reduce((a, m) => a + (m.views || 0), 0) +
    jobs.reduce((a, j) => a + (j.views || 0), 0);
  const paidRevenue = MOCK_PAYMENTS.filter((p) => p.status === "paid").reduce(
    (acc, p) => acc + p.amount,
    0
  );
  const totalLocalities = cities.reduce((acc, c) => acc + (c.localities?.length || 0), 0);

  const userTrend = [
    { label: "D1", value: 14 },
    { label: "D2", value: 19 },
    { label: "D3", value: 16 },
    { label: "D4", value: 24 },
    { label: "D5", value: 28 },
    { label: "D6", value: 25 },
    { label: "D7", value: 34 },
  ];

  const viewsTrend = [
    { label: "Mon", value: 820 },
    { label: "Tue", value: 960 },
    { label: "Wed", value: 890 },
    { label: "Thu", value: 1210 },
    { label: "Fri", value: 1340 },
    { label: "Sat", value: 1580 },
    { label: "Sun", value: 1190 },
  ];

  const barBreakdown = [
    { name: "Businesses", count: listings.length },
    { name: "Properties", count: properties.length },
    { name: "Marketplace", count: marketplaceItems.length },
    { name: "Jobs", count: jobs.length },
  ];

  const donutData = [
    { name: "Approved", value: Math.max(1, summary.approved) },
    { name: "Pending", value: summary.pending },
    { name: "Trusted", value: summary.trusted },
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
        <TrendChip value="+18.4% Weekly Growth" />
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
            subtitle="Moderation"
            href="/admin/reviews"
            accent="stone"
          />
        </div>
      </div>

      {/* Exact AE Main 3-Col Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <SectionCard title="Users & Partners" accent="blue" badge={MOCK_USERS.length}>
          <div className="space-y-0.5 mb-3">
            <StatRow label="Registered Accounts" value={MOCK_USERS.length} accent="blue" />
            <StatRow label="Active Online Now" value={onlineUsers} accent="orange" />
            <StatRow
              label="Admins & Editors"
              value={MOCK_USERS.filter((u) => u.role === "admin" || u.role === "editor").length}
              accent="stone"
            />
          </div>
          <TrendAreaChart data={userTrend} stroke="#3B82F6" height={88} />
        </SectionCard>

        <SectionCard title="Directory Inventory" accent="orange" badge={totalAllListings}>
          <div className="space-y-0.5 mb-3">
            <StatRow label="Approved Live" value={summary.approved} accent="orange" />
            <StatRow label="Pending Approval" value={summary.pending} accent="red" />
            <StatRow label="AG Trusted Verified" value={summary.trusted} accent="blue" />
          </div>
          <ListingsBarChart data={barBreakdown} />
        </SectionCard>

        <SectionCard
          title="Engagement"
          accent="stone"
          action={<TrendChip value="+24%" />}
        >
          <div className="space-y-0.5 mb-3">
            <StatRow label="Cumulative Views" value={totalViews.toLocaleString("en-IN")} accent="orange" />
            <StatRow label="Phone Reveals & Calls" value={totalCalls} accent="blue" />
            <StatRow label="Customer Leads" value={enquiries.length} accent="stone" />
          </div>
          <TrendAreaChart data={viewsTrend} stroke="#F97316" height={88} />
        </SectionCard>
      </div>

      {/* Row 2 3-Col Grid: Revenue/Plans, Catalogue, Moderation Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <SectionCard title="Revenue & CRM" accent="orange" badge={formatCurrency(paidRevenue)}>
          <StatRow label="Paid Plan Orders" value={MOCK_PAYMENTS.length} accent="orange" />
          <StatRow label="Verified Revenue" value={formatCurrency(paidRevenue)} accent="blue" />
          <StatRow label="Available Tiers" value={MOCK_PLANS.length} accent="stone" />
          <StatRow
            label="Follow-ups Logged"
            value={listings.reduce((acc, l) => acc + (l.followUps?.length || 0), 0)}
            accent="red"
          />
        </SectionCard>

        <SectionCard title="Catalogue & Geography" accent="blue" badge="India">
          <StatRow label="Active Categories" value={categories.length} accent="blue" />
          <StatRow label="Indian Metros Covered" value={cities.length} accent="orange" />
          <StatRow label="Localities Indexed" value={totalLocalities} accent="stone" />
          <StatRow label="Published Reviews" value={MOCK_REVIEWS.length} accent="blue" />
        </SectionCard>

        <SectionCard title="Listing Status Breakdown" accent="stone" badge="Health">
          <GoogleListingsDonut
            data={donutData}
            centerValue={listings.length}
            centerLabel="Businesses"
          />
          <div className="grid grid-cols-4 gap-1 text-center text-[10px] font-semibold text-stone-600 mt-1">
            <span>Approved: {summary.approved}</span>
            <span>Pending: {summary.pending}</span>
            <span>Trusted: {summary.trusted}</span>
            <span>Rejected: {summary.rejected}</span>
          </div>
        </SectionCard>
      </div>

      {/* AE 7-Day Trend Sparklines Row */}
      <div>
        <h2 className="text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-2.5">
          7-Day Platform Activity Trends
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { title: "Directory Searches", metric: "14,820", delta: "+12%", color: "#F97316", pts: [40, 52, 48, 65, 70, 88, 76] },
            { title: "Profile Impressions", metric: totalViews.toLocaleString("en-IN"), delta: "+19%", color: "#3B82F6", pts: [50, 62, 58, 74, 81, 95, 84] },
            { title: "Phone & WhatsApp", metric: `${totalCalls + 142}`, delta: "+9%", color: "#10B981", pts: [22, 26, 29, 31, 35, 39, 37] },
            { title: "Direct Leads", metric: `${enquiries.length + 38}`, delta: "+15%", color: "#8B5CF6", pts: [10, 14, 12, 18, 21, 25, 23] },
          ].map((spark) => (
            <div
              key={spark.title}
              className="bg-white rounded-xl border border-stone-200 p-3.5 shadow-2xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-stone-500">
                  {spark.title}
                </span>
                <TrendChip value={spark.delta} />
              </div>
              <p className="text-lg font-black text-stone-900 mt-1">{spark.metric}</p>
              <TrendAreaChart
                data={spark.pts.map((v, i) => ({ label: `D${i + 1}`, value: v }))}
                stroke={spark.color}
                height={65}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Exact AE Bottom Footer Summary Bar */}
      <div className="bg-white rounded-2xl border border-stone-200 px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 text-xs shadow-2xs">
        <span className="text-stone-500">
          Total Users: <strong className="text-stone-900">{MOCK_USERS.length}</strong>
        </span>
        <span className="text-stone-500">
          Total Portal Listings: <strong className="text-stone-900">{totalAllListings}</strong>
        </span>
        <span className="text-stone-500">
          Categories: <strong className="text-stone-900">{categories.length}</strong>
        </span>
        <span className="text-stone-500">
          Cumulative Views: <strong className="text-stone-900">{totalViews.toLocaleString("en-IN")}</strong>
        </span>
        <span className="text-stone-500">
          7d CRM Actions:{" "}
          <strong className="text-emerald-700">
            {listings.reduce((a, l) => a + (l.followUps?.length || 0), 0) + enquiries.length}
          </strong>
        </span>
      </div>
    </div>
  );
}
