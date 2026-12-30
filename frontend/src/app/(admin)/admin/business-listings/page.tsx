"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  PhoneCall,
  Mail,
  MapPin,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Trash2,
  ArrowUpRight,
  ExternalLink,
  RotateCw,
  MessageCircle,
  Send,
  Pencil,
  BarChart3,
} from "lucide-react";
import { BusinessListing, LeadStatus, Plan } from "@/types";
import { useAuth } from "@/providers/AuthProvider";
import { useListings } from "@/providers/ListingsProvider";
import { useToast } from "@/providers/ToastProvider";
import { businessService } from "@/services/business.service";
import { apiClient } from "@/lib/http/apiClient";
import {
  BusinessListingsAnalytics,
  type BusinessAdminAnalyticsData,
} from "@/components/admin/BusinessListingsAnalytics";
import { slugController } from "@/controllers/slug.controller";
import { fmtDate } from "@/utils/formatters";
import { resolveMediaUrl } from "@/config/env";
import { ConfirmModal } from "@/components/common/Modals";
import { AdminFollowUpModal } from "@/components/admin/AdminFollowUpModal";
import { AdminRejectModal } from "@/components/admin/AdminRejectModal";
import { ProposalActionsModal } from "@/components/admin/ProposalActionsModal";
import { UpgradePlanModal } from "@/components/admin/UpgradePlanModal";
import WhatsappMessageModal, {
  WhatsappMessageConfirmPayload,
} from "@/components/admin/WhatsappMessageModal";
import {
  AdminPaginationBar,
  ListingThumb,
  TD,
  TH_Cell,
  TableCheckbox,
  getRoleBadge,
} from "@/components/admin/AdminTablePrimitives";

const ROLE_FILTER_BTNS = [
  { key: "all", label: "All" },
  { key: "user", label: "User" },
  { key: "agent", label: "Agent" },
  { key: "editor", label: "Editor" },
  { key: "admin", label: "Admin" },
];

const LEAD_FILTERS: { key: string; label: string }[] = [
  { key: "all", label: "All" },
  { key: "hot", label: "🔥 Hot" },
  { key: "warm", label: "🌤 Warm" },
  { key: "cold", label: "🧊 Cold" },
  { key: "new", label: "✨ New" },
];

const FOLLOWUP_FILTERS = [
  { key: "all", label: "All" },
  { key: "overdue", label: "Overdue" },
  { key: "today", label: "Today" },
  { key: "has_followups", label: "Has Follow-ups" },
  { key: "none", label: "None" },
];

const LEAD_SELECT_STYLES: Record<string, string> = {
  new: "border-sky-200 bg-sky-50 text-sky-700",
  hot: "border-red-200 bg-red-50 text-red-700",
  warm: "border-amber-200 bg-amber-50 text-amber-700",
  cold: "border-slate-200 bg-slate-100 text-slate-600",
  converted: "border-emerald-200 bg-emerald-50 text-emerald-700",
  lost: "border-rose-200 bg-rose-50 text-rose-600",
};

function daysAgo(iso: string) {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (diff <= 0) return "Today";
  if (diff === 1) return "1d ago";
  return `${diff}d ago`;
}

export default function AdminBusinessListingsPage() {
  const { authReady } = useAuth();
  const {
    listings,
    approveListing,
    rejectListing,
    updateStatus,
    updateLeadStatus,
    updateListing,
    deleteListing,
  } = useListings();
  const { showToast } = useToast();

  const [completionFilter, setCompletionFilter] = useState<"all" | "completed" | "incomplete" | "deleted">("all");
  const [dateFilter, setDateFilter] = useState<"all" | "today">("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [planFilter, setPlanFilter] = useState<"all" | "paid" | "admin_assigned" | "expired" | "free">("all");
  const [leadFilter, setLeadFilter] = useState<string>("all");
  const [followUpFilter, setFollowUpFilter] = useState<string>("all");
  const [onlineOnly, setOnlineOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [entriesPerPage, setEntriesPerPage] = useState<number>(25);
  const [page, setPage] = useState<number>(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showCharts, setShowCharts] = useState(true);
  const [analyticsData, setAnalyticsData] = useState<BusinessAdminAnalyticsData | null>(null);
  const [serverListings, setServerListings] = useState<BusinessListing[] | null>(null);
  const [serverTotal, setServerTotal] = useState<number>(0);
  const [serverTotalPages, setServerTotalPages] = useState<number>(1);
  const [serverStatusCounts, setServerStatusCounts] = useState<{
    pending: number;
    approved: number;
    rejected: number;
  }>({ pending: 0, approved: 0, rejected: 0 });
  const [serverTotalAll, setServerTotalAll] = useState<number>(0);
  const [serverCompletedCount, setServerCompletedCount] = useState<number>(0);
  const [serverIncompleteCount, setServerIncompleteCount] = useState<number>(0);
  const [serverDeletedCount, setServerDeletedCount] = useState<number>(0);
  const [serverTodayCount, setServerTodayCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const fetchAnalytics = useCallback(() => {
    if (!apiClient.hasAuthToken()) return;
    businessService
      .getAdminCompletedListings({
        page: 1,
        limit: 1,
        viewType: "completed",
        includeAnalytics: true,
      })
      .then((res) => {
        if (res?.analytics) setAnalyticsData(res.analytics);
        if (typeof res?.totalAll === "number") setServerTotalAll(res.totalAll);
        if (typeof res?.completedCount === "number") setServerCompletedCount(res.completedCount);
        if (typeof res?.incompleteCount === "number") setServerIncompleteCount(res.incompleteCount);
        if (typeof res?.deletedCount === "number") setServerDeletedCount(res.deletedCount);
        if (typeof res?.todayCount === "number") setServerTodayCount(res.todayCount);
      })
      .catch(() => {});
  }, []);

  const fetchAdminListings = useCallback(() => {
    if (!apiClient.hasAuthToken()) return;
    setLoading(true);
    setLoadError(null);
    businessService
      .getAdminCompletedListings({
        page,
        limit: entriesPerPage,
        viewType: completionFilter,
        dateFilter: dateFilter === "today" ? "today" : undefined,
        status: statusFilter !== "all" ? statusFilter : undefined,
        role: roleFilter !== "all" ? roleFilter : undefined,
        planFilter: planFilter !== "all" ? planFilter : undefined,
        leadStatus: leadFilter !== "all" ? leadFilter : undefined,
        search: search.trim() || undefined,
      })
      .then((res) => {
        if (Array.isArray(res?.listings)) {
          setServerListings(res.listings);
          setServerTotal(Number(res.pagination?.total ?? res.listings.length));
          setServerTotalPages(Math.max(1, Number(res.pagination?.totalPages ?? 1)));
          if (res.statusCounts) setServerStatusCounts(res.statusCounts);
          if (typeof res.totalAll === "number") setServerTotalAll(res.totalAll);
          if (typeof res.completedCount === "number") setServerCompletedCount(res.completedCount);
          if (typeof res.incompleteCount === "number") setServerIncompleteCount(res.incompleteCount);
          if (typeof res.deletedCount === "number") setServerDeletedCount(res.deletedCount);
          if (typeof res.todayCount === "number") setServerTodayCount(res.todayCount);
        }
      })
      .catch((err: any) => {
        if (err?.status === 401) return;
        const msg = err?.message || "Failed to load business listings";
        setLoadError(msg);
        showToast(msg, "error");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [page, entriesPerPage, completionFilter, dateFilter, statusFilter, roleFilter, planFilter, leadFilter, search, showToast]);

  useEffect(() => {
    if (!authReady || !apiClient.hasAuthToken()) return;
    fetchAnalytics();
  }, [authReady, fetchAnalytics]);

  useEffect(() => {
    if (!authReady || !apiClient.hasAuthToken()) return;
    const t = setTimeout(() => {
      fetchAdminListings();
    }, 250);
    return () => clearTimeout(t);
  }, [authReady, fetchAdminListings]);

  const [followUpTarget, setFollowUpTarget] = useState<BusinessListing | null>(null);
  const [rejectReasonTarget, setRejectReasonTarget] = useState<BusinessListing | null>(null);
  const [proposalTarget, setProposalTarget] = useState<BusinessListing | null>(null);
  const [planTarget, setPlanTarget] = useState<BusinessListing | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BusinessListing | null>(null);
  const [waModalState, setWaModalState] = useState<{
    listing: BusinessListing;
    actionType: "approved" | "rejected" | "pitch_plans";
    pendingReason?: string;
  } | null>(null);

  const tabCounts = useMemo(() => {
    if (serverListings !== null) {
      const allCount =
        serverStatusCounts.pending +
        serverStatusCounts.approved +
        serverStatusCounts.rejected;
      return {
        allTotal: serverTotalAll || allCount,
        completed: serverCompletedCount || serverTotalAll || allCount,
        incomplete: serverIncompleteCount,
        deleted: serverDeletedCount,
        today: serverTodayCount,
        all: allCount,
        pending: serverStatusCounts.pending,
        approved: serverStatusCounts.approved,
        rejected: serverStatusCounts.rejected,
      };
    }
    const isCompletedItem = (l: BusinessListing) =>
      (l.stepCompleted ?? 4) >= 4 || (l as any).postStatus === "published";
    const active = listings.filter((l) => !l.isDeleted && isCompletedItem(l));
    const incomplete = listings.filter((l) => !l.isDeleted && !isCompletedItem(l));
    const deleted = listings.filter((l) => Boolean(l.isDeleted));
    const base =
      completionFilter === "incomplete"
        ? incomplete
        : completionFilter === "deleted"
        ? deleted
        : completionFilter === "all"
        ? listings.filter((l) => !l.isDeleted)
        : active;
    return {
      allTotal: listings.filter((l) => !l.isDeleted).length,
      completed: active.length,
      incomplete: incomplete.length,
      deleted: deleted.length,
      today: 0,
      all: base.length,
      pending: base.filter((l) => l.status === "pending").length,
      approved: base.filter((l) => l.status === "approved").length,
      rejected: base.filter((l) => l.status === "rejected").length,
    };
  }, [
    listings,
    completionFilter,
    serverListings,
    serverStatusCounts,
    serverTotalAll,
    serverCompletedCount,
    serverIncompleteCount,
    serverDeletedCount,
    serverTodayCount,
  ]);

  const filtered = useMemo(() => {
    const sourceList = serverListings !== null ? serverListings : listings;
    const q = search.trim().toLowerCase();
    const todayStr = new Date().toISOString().slice(0, 10);

    return sourceList.filter((item) => {
      if (serverListings === null) {
        const isIncomplete = (item.stepCompleted ?? 4) < 4 && (item as any).postStatus !== "published";
        if (completionFilter === "deleted" && !item.isDeleted) return false;
        if (completionFilter === "incomplete" && (item.isDeleted || !isIncomplete)) return false;
        if (completionFilter === "completed" && (item.isDeleted || isIncomplete)) return false;

        if (statusFilter !== "all" && item.status !== statusFilter) return false;
        if (leadFilter !== "all" && item.leadStatus !== leadFilter) return false;
        if (roleFilter !== "all" && (item.createdBy?.role || "user") !== roleFilter) return false;
      }
      if (onlineOnly && !item.createdBy?.isOnline) return false;

      if (followUpFilter !== "all") {
        const fups = item.followUps || [];
        if (followUpFilter === "none" && fups.length > 0) return false;
        if (followUpFilter === "has_followups" && fups.length === 0) return false;
        if (followUpFilter === "today") {
          const hitToday = fups.some((f) => f.nextFollowUpDate?.slice(0, 10) === todayStr);
          if (!hitToday) return false;
        }
        if (followUpFilter === "overdue") {
          const hitOverdue = fups.some(
            (f) => f.nextFollowUpDate && f.nextFollowUpDate.slice(0, 10) < todayStr
          );
          if (!hitOverdue) return false;
        }
      }

      if (q && serverListings === null) {
        const catName =
          typeof item.category === "object" ? item.category.name : item.category;
        const hit =
          item.businessName.toLowerCase().includes(q) ||
          item.slug.toLowerCase().includes(q) ||
          item.city.toLowerCase().includes(q) ||
          catName.toLowerCase().includes(q) ||
          (item.mobileNumber || "").toLowerCase().includes(q) ||
          (item.contactPersonName || "").toLowerCase().includes(q) ||
          (item.email || "").toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [
    serverListings,
    listings,
    completionFilter,
    statusFilter,
    leadFilter,
    roleFilter,
    onlineOnly,
    followUpFilter,
    search,
  ]);

  const totalPages = serverListings !== null ? serverTotalPages : Math.max(1, Math.ceil(filtered.length / entriesPerPage));
  const safePage = Math.min(page, totalPages);
  const paginated =
    serverListings !== null
      ? filtered
      : filtered.slice((safePage - 1) * entriesPerPage, safePage * entriesPerPage);

  const activeFollowUpListing = followUpTarget
    ? listings.find((l) => l.id === followUpTarget.id) || followUpTarget
    : null;

  const allOnPageSelected =
    paginated.length > 0 && paginated.every((l) => selectedIds.includes(l.id));
  const someSelected = selectedIds.length > 0 && !allOnPageSelected;

  const toggleSelectAllPage = () => {
    if (allOnPageSelected) {
      setSelectedIds((prev) => prev.filter((id) => !paginated.some((p) => p.id === id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...paginated.map((p) => p.id)])));
    }
  };

  const toggleSelectRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleBulkApprove = async () => {
    for (const id of selectedIds) {
      await approveListing(id);
    }
    showToast(`Approved ${selectedIds.length} business listing(s)`);
    setSelectedIds([]);
    fetchAdminListings();
    fetchAnalytics();
  };

  const handleWaConfirm = async (payload: WhatsappMessageConfirmPayload) => {
    if (!waModalState) return;
    const { listing, actionType, pendingReason } = waModalState;

    if (actionType === "approved") {
      await approveListing(listing.id);
      await updateListing(listing.id, { approvedByName: "Saksham Jain (Admin)" });
      fetchAdminListings();
      fetchAnalytics();
    } else if (actionType === "rejected") {
      await rejectListing(listing.id, pendingReason || "Policy verification required");
      await updateListing(listing.id, { rejectedByName: "Saksham Jain (Admin)" });
      fetchAdminListings();
      fetchAnalytics();
    }

    const channels = [
      payload.sendWhatsapp ? "WhatsApp" : null,
      payload.sendEmail ? "Email" : null,
    ]
      .filter(Boolean)
      .join(" & ");

    showToast(
      actionType === "pitch_plans"
        ? `Growth plan pitch sent via ${channels || "log"} to ${listing.businessName}`
        : `Listing ${actionType}${channels ? ` & notified via ${channels}` : ""}`
    );
    setWaModalState(null);
  };

  const handlePlanAssign = async (plan: Plan) => {
    if (!planTarget) return;
    await updateListing(planTarget.id, {
      plan,
      isTrusted: Boolean(plan.flags?.trustedBadge),
      isVerified: true,
    });
    showToast(`Upgraded ${planTarget.businessName} to ${plan.name}`);
    setPlanTarget(null);
    fetchAdminListings();
    fetchAnalytics();
  };

  const handleQuickFilter = (key: string) => {
    setPage(1);
    if (key === "total") {
      setStatusFilter("all");
      setRoleFilter("all");
      setPlanFilter("all");
      setLeadFilter("all");
      setFollowUpFilter("all");
      setOnlineOnly(false);
      setSearch("");
    } else if (key === "approved") {
      setStatusFilter("approved");
    } else if (key === "pending") {
      setStatusFilter("pending");
    } else if (key === "paid") {
      setPlanFilter((prev) => (prev === "paid" ? "all" : "paid"));
      setStatusFilter("all");
    } else if (key === "free") {
      setPlanFilter((prev) => (prev === "free" ? "all" : "free"));
      setStatusFilter("all");
    } else if (key === "agents") {
      setRoleFilter((prev) => (prev === "agent" ? "all" : "agent"));
      setStatusFilter("all");
    } else if (key.startsWith("lead:")) {
      const lead = key.split(":")[1];
      setLeadFilter((prev) => (prev === lead ? "all" : lead));
      setStatusFilter("all");
    }
  };

  return (
    <div className="space-y-4">
      <BusinessListingsAnalytics
        analytics={analyticsData}
        totallistings={serverTotalAll || tabCounts.completed}
        approvedlisting={analyticsData ? (serverStatusCounts.approved || tabCounts.approved) : tabCounts.approved}
        pendinglistsing={analyticsData ? (serverStatusCounts.pending || tabCounts.pending) : tabCounts.pending}
        rejectedlisting={analyticsData ? (serverStatusCounts.rejected || tabCounts.rejected) : tabCounts.rejected}
        showCharts={showCharts}
        activeFilters={{
          planFilter,
          statusFilter,
          roleFilter,
          leadFilter,
        }}
        onQuickFilter={handleQuickFilter}
      />

      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-4 lg:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-lg font-extrabold text-slate-900">
              Business Listings
            </h1>
            <span className="px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-700 border border-orange-200 text-xs font-bold">
              {tabCounts.all} {completionFilter}
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs">
              {(
                [
                  { key: "all", label: `All (${tabCounts.allTotal})` },
                  { key: "completed", label: `Completed (${tabCounts.completed})` },
                  { key: "incomplete", label: `Incomplete (${tabCounts.incomplete})` },
                  { key: "deleted", label: `Deleted (${tabCounts.deleted})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setCompletionFilter(tab.key);
                    setPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-lg font-bold transition cursor-pointer ${
                    completionFilter === tab.key
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setDateFilter((prev) => (prev === "today" ? "all" : "today"));
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition cursor-pointer ${
                dateFilter === "today"
                  ? "bg-orange-500 border-orange-500 text-white shadow-xs"
                  : "bg-orange-50 border-orange-200 text-orange-700 hover:bg-orange-100"
              }`}
            >
              Today ({tabCounts.today})
            </button>

            <button
              type="button"
              onClick={() => setShowCharts((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition cursor-pointer ${
                showCharts
                  ? "bg-white border-slate-300 text-slate-800 shadow-xs"
                  : "bg-slate-100 border-slate-200 text-slate-500"
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              {showCharts ? "Hide Analytics" : "Show Analytics"}
            </button>

            <button
              type="button"
              onClick={() => {
                setCompletionFilter("all");
                setDateFilter("all");
                setStatusFilter("all");
                setRoleFilter("all");
                setPlanFilter("all");
                setLeadFilter("all");
                setFollowUpFilter("all");
                setOnlineOnly(false);
                setSearch("");
                setPage(1);
                fetchAdminListings();
                fetchAnalytics();
                showToast("Listing feed refreshed");
              }}
              className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer"
              title="Reset Filters & Refresh"
            >
              <RotateCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="bg-slate-50/80 border border-slate-200 rounded-xl p-3.5 space-y-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-400 uppercase tracking-wider text-[10px]">
                Users:
              </span>
              <button
                type="button"
                onClick={() => setOnlineOnly((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg font-bold border transition cursor-pointer ${
                  onlineOnly
                    ? "bg-emerald-600 border-emerald-600 text-white"
                    : "bg-white border-slate-200 text-slate-700 hover:bg-slate-100"
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    onlineOnly ? "bg-white animate-pulse" : "bg-emerald-500"
                  }`}
                />
                Online Only
              </button>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-bold text-slate-400 uppercase tracking-wider text-[10px] mr-1">
                Role:
              </span>
              {ROLE_FILTER_BTNS.map((r) => (
                <button
                  key={r.key}
                  type="button"
                  onClick={() => {
                    setRoleFilter(r.key);
                    setPage(1);
                  }}
                  className={`px-2.5 py-1 rounded-lg font-bold border transition cursor-pointer ${
                    roleFilter === r.key
                      ? "bg-slate-800 border-slate-800 text-white"
                      : "bg-white border-slate-200 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <span className="font-bold text-slate-400 uppercase tracking-wider text-[10px]">
                Plan:
              </span>
              <select
                value={planFilter}
                onChange={(e) => {
                  setPlanFilter(e.target.value as any);
                  setPage(1);
                }}
                className="bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-700 focus:outline-none focus:border-blue-400 cursor-pointer"
              >
                <option value="all">All Plans</option>
                <option value="paid">Paid (Active)</option>
                <option value="admin_assigned">Admin Assigned</option>
                <option value="expired">Expired</option>
                <option value="free">Free Only</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-bold text-slate-400 uppercase tracking-wider text-[10px] mr-1">
                Lead:
              </span>
              {LEAD_FILTERS.map((lf) => (
                <button
                  key={lf.key}
                  type="button"
                  onClick={() => {
                    setLeadFilter(lf.key);
                    setPage(1);
                  }}
                  className={`px-2.5 py-1 rounded-lg font-bold border transition cursor-pointer ${
                    leadFilter === lf.key
                      ? "bg-orange-500 border-orange-500 text-white"
                      : "bg-white border-slate-200 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {lf.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-bold text-slate-400 uppercase tracking-wider text-[10px] mr-1">
                Follow Up:
              </span>
              {FOLLOWUP_FILTERS.map((ff) => (
                <button
                  key={ff.key}
                  type="button"
                  onClick={() => {
                    setFollowUpFilter(ff.key);
                    setPage(1);
                  }}
                  className={`px-2.5 py-1 rounded-lg font-bold border transition cursor-pointer ${
                    followUpFilter === ff.key
                      ? "bg-blue-600 border-blue-600 text-white"
                      : "bg-white border-slate-200 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {ff.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2.5 border-t border-slate-200/80 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { key: "all", label: `All (${tabCounts.all})`, active: "bg-slate-800 text-white border-slate-800" },
                { key: "pending", label: `Pending (${tabCounts.pending})`, active: "bg-amber-500 text-white border-amber-500" },
                { key: "approved", label: `Approved (${tabCounts.approved})`, active: "bg-emerald-600 text-white border-emerald-600" },
                { key: "rejected", label: `Rejected (${tabCounts.rejected})`, active: "bg-red-600 text-white border-red-600" },
              ].map((st) => (
                <button
                  key={st.key}
                  type="button"
                  onClick={() => {
                    setStatusFilter(st.key);
                    setPage(1);
                  }}
                  className={`px-3 py-1 rounded-lg font-bold border transition cursor-pointer ${
                    statusFilter === st.key
                      ? st.active
                      : "bg-white border-slate-200 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <label className="flex items-center gap-1.5 text-slate-600 font-medium">
                <span>Show</span>
                <select
                  value={entriesPerPage}
                  onChange={(e) => {
                    setEntriesPerPage(Number(e.target.value));
                    setPage(1);
                  }}
                  className="px-2 py-1 rounded-lg border border-slate-300 bg-white font-bold text-slate-800 cursor-pointer"
                >
                  {[10, 25, 50, 100].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
                <span>entries</span>
              </label>

              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search business, owner, city, +91 phone..."
                className="w-64 px-3 py-1.5 rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>
        </div>

        {selectedIds.length > 0 && (
          <div className="px-4 py-2.5 rounded-xl bg-orange-50 border border-orange-200 flex items-center justify-between text-xs">
            <span className="font-bold text-orange-900">
              {selectedIds.length} business listing(s) selected
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleBulkApprove}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
              >
                Bulk Approve Selected
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-600 font-semibold cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>
        )}

        <div className="rounded-xl border border-slate-200 overflow-hidden bg-white">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse min-w-[1150px]">
              <thead>
                <tr>
                  <TH_Cell className="w-10 text-center">
                    <TableCheckbox
                      checked={allOnPageSelected}
                      indeterminate={someSelected}
                      onClick={toggleSelectAllPage}
                      ariaLabel="Select all listings on page"
                    />
                  </TH_Cell>
                  <TH_Cell className="w-24">Image</TH_Cell>
                  <TH_Cell className="min-w-[270px]">Client Info</TH_Cell>
                  <TH_Cell className="w-44">Plan &amp; Telemetry</TH_Cell>
                  <TH_Cell className="w-40">Location</TH_Cell>
                  <TH_Cell className="w-32">Follow Up</TH_Cell>
                  <TH_Cell className="min-w-[200px]">User &amp; Status</TH_Cell>
                  <TH_Cell className="w-40">Action</TH_Cell>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <TD colSpan={8} className="py-12 text-center text-slate-400">
                      Loading business listings...
                    </TD>
                  </tr>
                ) : loadError ? (
                  <tr>
                    <TD colSpan={8} className="py-12 text-center text-red-500">
                      {loadError}
                    </TD>
                  </tr>
                ) : paginated.length === 0 ? (
                  <tr>
                    <TD colSpan={8} className="py-12 text-center text-slate-400">
                      No business listings match the active filters.
                    </TD>
                  </tr>
                ) : (
                  paginated.map((item, idx) => {
                    const serial = String((safePage - 1) * entriesPerPage + idx + 1).padStart(
                      2,
                      "0"
                    );
                    const catName =
                      typeof item.category === "object"
                        ? item.category.name
                        : item.category;
                    const basePublicHref = slugController.getBusinessUrl(item.slug);
                    const publicHref = `${basePublicHref}?preview=true`;
                    const roleInfo = getRoleBadge(item.createdBy?.role);
                    const followUpCount = item.followUps?.length || 0;
                    const isOnline = Boolean(item.createdBy?.isOnline);
                    const leadCls =
                      LEAD_SELECT_STYLES[item.leadStatus] ||
                      "border-slate-200 bg-slate-50 text-slate-700";

                    return (
                      <tr key={item.id} className="hover:bg-orange-50/20 transition-colors">
                        <TD vAlign="top" className="text-center">
                          <TableCheckbox
                            checked={selectedIds.includes(item.id)}
                            onClick={() => toggleSelectRow(item.id)}
                          />
                        </TD>

                        <TD vAlign="top">
                          <ListingThumb
                            src={item.logo || item.images?.[0]}
                            alt={item.businessName}
                          >
                            {item.isGoogleListing && (
                              <span className="absolute bottom-0.5 right-0.5 px-1 rounded bg-blue-600 text-white text-[9px] font-bold">
                                GMB
                              </span>
                            )}
                          </ListingThumb>
                        </TD>

                        <TD vAlign="top">
                          <div className="space-y-1.5">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <span className="text-[10px] font-mono text-slate-400 mr-1">
                                  ({serial})
                                </span>
                                <Link
                                  href={publicHref}
                                  target="_blank"
                                  rel="opener"
                                  className="font-extrabold text-slate-900 hover:text-[#FF6E04] inline-flex items-center gap-1"
                                >
                                  <span>{item.businessName}</span>
                                  <ExternalLink size={11} />
                                </Link>
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => setProposalTarget(item)}
                                  title="Mail Portfolio / Proposal / Quotation"
                                  className="p-1 rounded border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 cursor-pointer"
                                >
                                  <Send size={11} />
                                </button>
                                <Link
                                  href={`/dashboard/listing-forms?edit=${item.id}`}
                                  title="Edit Business Listing"
                                  className="p-1 rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                                >
                                  <Pencil size={11} />
                                </Link>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="px-2 py-0.5 rounded bg-orange-50 text-orange-700 border border-orange-200 text-[10px] font-bold">
                                {catName}
                              </span>

                              <select
                                value={item.leadStatus}
                                onChange={(e) =>
                                  updateLeadStatus(item.id, e.target.value as LeadStatus)
                                }
                                className={`px-2 py-0.5 rounded border text-[10px] font-bold cursor-pointer focus:outline-none ${leadCls}`}
                              >
                                <option value="new">✨ New</option>
                                <option value="hot">🔥 Hot</option>
                                <option value="warm">🌤 Warm</option>
                                <option value="cold">🧊 Cold</option>
                                <option value="converted">✅ Converted</option>
                                <option value="lost">❌ Lost</option>
                              </select>
                            </div>

                            <div className="text-[11px] space-y-0.5 text-slate-600">
                              <p className="flex items-center gap-1.5">
                                <PhoneCall size={11} className="text-emerald-600 shrink-0" />
                                <span className="font-semibold text-slate-800">
                                  {item.countryCode || "+91"} {item.mobileNumber}
                                </span>
                                <span className="text-slate-400">
                                  ({item.contactPersonName || "Owner"})
                                </span>
                              </p>
                              {item.email && (
                                <p className="flex items-center gap-1.5 truncate max-w-[260px]">
                                  <Mail size={11} className="text-slate-400 shrink-0" />
                                  <span className="truncate">{item.email}</span>
                                </p>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-3 text-[10px] text-slate-400 pt-0.5">
                              <span>
                                Created: {fmtDate(item.createdAt)} ({daysAgo(item.createdAt)})
                              </span>
                              <span>Updated: {fmtDate(item.updatedAt)}</span>
                            </div>
                          </div>
                        </TD>

                        <TD vAlign="top">
                          <div className="space-y-2">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border ${
                                item.plan?.theme === "platinum"
                                  ? "bg-purple-50 text-purple-700 border-purple-200"
                                  : item.plan?.theme === "gold"
                                  ? "bg-amber-50 text-amber-700 border-amber-200"
                                  : item.plan?.theme === "standard"
                                  ? "bg-blue-50 text-blue-700 border-blue-200"
                                  : "bg-slate-100 text-slate-600 border-slate-200"
                              }`}
                            >
                              {item.plan?.name || "Free Starter"}
                            </span>
                            <button
                              type="button"
                              onClick={() => setPlanTarget(item)}
                              className="flex items-center gap-1 text-[11px] font-bold text-orange-600 hover:text-orange-700 hover:underline cursor-pointer"
                            >
                              <ArrowUpRight size={12} /> Change Plan
                            </button>
                            <div className="text-[10px] text-slate-500 space-y-0.5 pt-1 border-t border-slate-100">
                              {item.status === "approved" ? (
                                <>
                                  <p>
                                    Views: <strong className="text-slate-700">{item.views}</strong> ·
                                    Calls: <strong className="text-slate-700">{item.callsCount ?? 0}</strong>
                                  </p>
                                  <p>
                                    Leads:{" "}
                                    <strong className="text-slate-700">{item.enquiriesCount ?? 0}</strong> ·
                                    Step: <strong className="text-slate-700">{item.stepCompleted ?? 4}/4</strong>
                                  </p>
                                </>
                              ) : (
                                <>
                                  <p>
                                    Queue:{" "}
                                    <strong
                                      className={
                                        item.status === "rejected"
                                          ? "text-red-600"
                                          : "text-amber-600"
                                      }
                                    >
                                      {item.status === "rejected"
                                        ? "Rejected"
                                        : "Awaiting Approval"}
                                    </strong>
                                  </p>
                                  <p>
                                    Step: <strong className="text-slate-700">{item.stepCompleted ?? 4}/4</strong> ·
                                    Submitted: <strong className="text-slate-700">{fmtDate(item.createdAt)}</strong>
                                  </p>
                                </>
                              )}
                            </div>
                          </div>
                        </TD>

                        <TD vAlign="top">
                          <p className="font-bold text-slate-800 flex items-center gap-1">
                            <MapPin size={12} className="text-orange-500 shrink-0" />
                            <span>{item.city}</span>
                          </p>
                          {item.locality && (
                            <p className="text-[11px] text-slate-500 mt-0.5 pl-4">
                              {item.locality}
                            </p>
                          )}
                          <p className="text-[10px] text-slate-400 pl-4 mt-0.5">India (IN)</p>
                        </TD>

                        <TD vAlign="top">
                          <button
                            type="button"
                            onClick={() => setFollowUpTarget(item)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-orange-200 bg-orange-50 hover:bg-orange-100 text-orange-700 font-bold text-xs shadow-2xs cursor-pointer"
                          >
                            <PhoneCall size={12} />
                            <span>Follow Up</span>
                            {followUpCount > 0 && (
                              <span className="px-1.5 py-0.2 rounded-full bg-orange-500 text-white text-[10px]">
                                {followUpCount}
                              </span>
                            )}
                          </button>
                          {item.followUps?.[0]?.nextFollowUpDate && (
                            <p className="text-[10px] text-blue-700 font-semibold mt-1">
                              Next: {fmtDate(item.followUps[0].nextFollowUpDate)}
                            </p>
                          )}
                        </TD>

                        <TD vAlign="top">
                          <div className="space-y-1.5 text-[11px]">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className={`w-2 h-2 rounded-full shrink-0 ${
                                  isOnline ? "bg-emerald-500" : "bg-slate-300"
                                }`}
                                title={isOnline ? "Online now" : "Offline"}
                              />
                              <span className="text-slate-400">Created:</span>
                              <span className="font-bold text-slate-800 truncate max-w-[100px]">
                                {item.createdBy?.name || item.contactPersonName || "Owner"}
                              </span>
                              <span
                                className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${roleInfo.cls}`}
                              >
                                {roleInfo.name}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <span className="text-slate-400">Status:</span>
                              <span
                                className={`font-extrabold uppercase text-[10px] ${
                                  item.status === "approved"
                                    ? "text-emerald-600"
                                    : item.status === "rejected"
                                    ? "text-red-600"
                                    : "text-amber-600"
                                }`}
                              >
                                {item.status}
                              </span>
                            </div>

                            {item.approvedByName && item.status === "approved" && (
                              <p className="text-slate-500">
                                Approved by: <strong className="text-slate-700">{item.approvedByName}</strong>
                              </p>
                            )}
                            {item.rejectionReason && item.status === "rejected" && (
                              <p className="text-[10px] text-red-500 line-clamp-2">
                                Reason: {item.rejectionReason}
                              </p>
                            )}
                            {item.assignedToName && (
                              <p className="text-[10px] text-indigo-600 font-semibold">
                                Assigned: {item.assignedToName}
                              </p>
                            )}
                          </div>
                        </TD>

                        <TD vAlign="top">
                          <div className="flex flex-col gap-1.5">
                            {item.status === "pending" && (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setWaModalState({ listing: item, actionType: "approved" })
                                  }
                                  className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                                >
                                  <CheckCircle2 size={13} /> Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setRejectReasonTarget(item)}
                                  className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 cursor-pointer"
                                >
                                  <XCircle size={13} /> Reject
                                </button>
                              </>
                            )}

                            {item.status === "approved" && (
                              <button
                                type="button"
                                onClick={async () => {
                                  await updateStatus(item.id, "pending");
                                  showToast(`${item.businessName} moved back to Pending`, "info");
                                  fetchAdminListings();
                                  fetchAnalytics();
                                }}
                                className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 cursor-pointer"
                              >
                                <RotateCcw size={12} /> Unapprove
                              </button>
                            )}

                            {item.status === "rejected" && (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setWaModalState({ listing: item, actionType: "approved" })
                                  }
                                  className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                                >
                                  <CheckCircle2 size={13} /> Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await updateStatus(item.id, "pending");
                                    showToast(`${item.businessName} moved back to Pending`, "info");
                                    fetchAdminListings();
                                  }}
                                  className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 cursor-pointer"
                                >
                                  <RotateCcw size={12} /> Unapprove
                                </button>
                              </>
                            )}

                            <button
                              type="button"
                              onClick={() =>
                                setWaModalState({ listing: item, actionType: "pitch_plans" })
                              }
                              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-emerald-300 bg-white text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                            >
                              <MessageCircle size={13} /> WhatsApp
                            </button>

                            <button
                              type="button"
                              onClick={() => setDeleteTarget(item)}
                              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 cursor-pointer"
                            >
                              <Trash2 size={12} /> Delete
                            </button>
                          </div>
                        </TD>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        <AdminPaginationBar
          page={safePage}
          totalPages={totalPages}
          totalItems={serverListings !== null ? serverTotal : filtered.length}
          entriesPerPage={entriesPerPage}
          onPageChange={setPage}
        />
      </div>

      <AdminFollowUpModal
        listing={activeFollowUpListing}
        isOpen={Boolean(followUpTarget)}
        onClose={() => setFollowUpTarget(null)}
      />

      <AdminRejectModal
        isOpen={Boolean(rejectReasonTarget)}
        onClose={() => setRejectReasonTarget(null)}
        title={rejectReasonTarget?.businessName || ""}
        onNextNotify={(combinedReason) => {
          if (!rejectReasonTarget) return;
          setWaModalState({
            listing: { ...rejectReasonTarget, rejectionReason: combinedReason },
            actionType: "rejected",
            pendingReason: combinedReason,
          });
        }}
      />

      {waModalState && (
        <WhatsappMessageModal
          isOpen={Boolean(waModalState)}
          onClose={() => setWaModalState(null)}
          actionType={waModalState.actionType}
          module="business"
          data={{
            id: waModalState.listing.id,
            businessName: waModalState.listing.businessName,
            name: waModalState.listing.contactPersonName,
            contactPersonName: waModalState.listing.contactPersonName,
            email: waModalState.listing.email,
            phone: waModalState.listing.mobileNumber,
            mobileNumber: waModalState.listing.mobileNumber,
            alternateMobileNumber: waModalState.listing.alternateMobileNumber,
            countryCode: waModalState.listing.countryCode || "+91",
            slug: waModalState.listing.slug,
            rejectionReason: waModalState.pendingReason || waModalState.listing.rejectionReason,
          }}
          onConfirm={handleWaConfirm}
        />
      )}

      <ProposalActionsModal
        listing={proposalTarget}
        isOpen={Boolean(proposalTarget)}
        onClose={() => setProposalTarget(null)}
      />

      <UpgradePlanModal
        isOpen={Boolean(planTarget)}
        onClose={() => setPlanTarget(null)}
        title={planTarget?.businessName || ""}
        currentPlanId={planTarget?.plan?.id}
        onConfirm={handlePlanAssign}
      />

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Business Listing?"
        message={`Remove "${deleteTarget?.businessName}" permanently?`}
        confirmText="Delete Permanently"
        danger
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteListing(deleteTarget.id);
          setDeleteTarget(null);
          fetchAdminListings();
          fetchAnalytics();
        }}
      />
    </div>
  );
}
