"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  Briefcase,
  Building2,
  ExternalLink,
  Eye,
  Home,
  Loader2,
  MessageSquare,
  Phone,
  RotateCcw,
  Search,
  ShoppingBag,
} from "lucide-react";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { useAuth } from "@/providers/AuthProvider";
import { apiClient } from "@/lib/http/apiClient";
import {
  statService,
  type AdminModuleTrackingResponse,
  type AdminTrackedListing,
} from "@/services/stat.service";

const MODULES = [
  { key: "business", label: "Business Listings", icon: Building2 },
  { key: "job", label: "Jobs", icon: Briefcase },
  { key: "property", label: "Properties", icon: Home },
  { key: "marketplace", label: "Marketplace", icon: ShoppingBag },
];

function getPreviewPath(moduleKey: string, slug: string) {
  if (!slug) return "#";
  if (moduleKey === "job") return `/jobs/${slug}`;
  if (moduleKey === "property") return `/properties/${slug}`;
  if (moduleKey === "marketplace") return `/marketplace/${slug}`;
  return `/${slug}`;
}

function formatEventDate(value?: string | null) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function AdminListingTrackingPage() {
  const { authReady } = useAuth();
  const { categories, cities } = useClassifieds();
  const [activeModule, setActiveModule] = useState("business");
  const [sortBy, setSortBy] = useState("views");
  const [activity, setActivity] = useState("");
  const [minViews, setMinViews] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [cityId, setCityId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<AdminTrackedListing[]>([]);
  const [summary, setSummary] = useState<AdminModuleTrackingResponse["summary"]>();
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });

  const moduleCategories = categories.filter((c) =>
    !c.type ? activeModule === "business" : c.type.toLowerCase() === activeModule
  );

  const fetchTracking = useCallback(async () => {
    if (!authReady || !apiClient.hasAuthToken()) return;
    setLoading(true);
    try {
      const data = await statService.getAdminModuleTracking({
        module: activeModule,
        page,
        limit: 20,
        search: searchQuery || undefined,
        sortBy,
        cityId: cityId || undefined,
        categoryId: categoryId || undefined,
        activity: activity || undefined,
        minViews: minViews || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      });
      setItems(data?.items || []);
      setSummary(data?.summary);
      setPagination(
        data?.pagination || { page: 1, limit: 20, total: 0, totalPages: 1 }
      );
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [
    authReady,
    activeModule,
    page,
    searchQuery,
    sortBy,
    cityId,
    categoryId,
    activity,
    minViews,
    dateFrom,
    dateTo,
  ]);

  useEffect(() => {
    fetchTracking();
  }, [fetchTracking]);

  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1);
      setSearchQuery(searchInput.trim());
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const handleModuleChange = (key: string) => {
    setActiveModule(key);
    setCategoryId("");
    setSortBy("views");
    setPage(1);
  };

  const resetFilters = () => {
    setSortBy("views");
    setActivity("");
    setMinViews("");
    setDateFrom("");
    setDateTo("");
    setCityId("");
    setCategoryId("");
    setSearchInput("");
    setSearchQuery("");
    setPage(1);
  };

  const sortOptions =
    activeModule === "job"
      ? [
          { value: "views", label: "Most Views" },
          { value: "impressions", label: "Most Impressions" },
          { value: "clicks", label: "Most Job Clicks" },
          { value: "applicationClicks", label: "Most Apply Clicks" },
          { value: "lastView", label: "Latest View Date" },
          { value: "lastActivity", label: "Most Recent Activity" },
          { value: "totalActions", label: "Most Total Actions" },
          { value: "recent", label: "Newest Listings First" },
        ]
      : [
          { value: "views", label: "Most Views" },
          { value: "calls", label: "Most Calls (Show #)" },
          { value: "whatsapp", label: "Most WhatsApp Clicks" },
          ...(activeModule === "business"
            ? [{ value: "websiteVisits", label: "Most Website Clicks" }]
            : []),
          { value: "leads", label: "Most Leads" },
          { value: "totalActions", label: "Most Total Actions" },
          { value: "lastCall", label: "Latest Call / Show # Date" },
          { value: "lastWhatsapp", label: "Latest WhatsApp Click Date" },
          { value: "lastView", label: "Latest View Date" },
          { value: "lastActivity", label: "Most Recent Activity" },
          { value: "recent", label: "Newest Listings First" },
        ];

  const modSummary = summary?.[activeModule] || {};

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-orange-500" />
            <span>Listing Analytics &amp; Tracking</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track views, Show Number calls, WhatsApp clicks, leads, and latest interaction dates
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search listing title or slug..."
            className="w-full pl-9 pr-3 py-2 text-xs md:text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-orange-500"
          />
        </div>
      </div>

      {/* Module Tabs */}
      <div className="flex flex-wrap gap-2">
        {MODULES.map((mod) => {
          const Icon = mod.icon;
          const active = activeModule === mod.key;
          const count = summary?.[mod.key]?.listings;
          return (
            <button
              key={mod.key}
              type="button"
              onClick={() => handleModuleChange(mod.key)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs md:text-sm font-semibold border transition cursor-pointer ${
                active
                  ? "bg-orange-500 text-white border-orange-500 shadow-xs"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{mod.label}</span>
              {typeof count === "number" && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                    active ? "bg-white/25 text-white" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {count.toLocaleString("en-IN")}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
            <span>Total Views</span>
            <Eye className="w-4 h-4 text-blue-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900">
            {(modSummary.views ?? 0).toLocaleString("en-IN")}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
            <span>{activeModule === "job" ? "Job Clicks" : "Calls / Show #"}</span>
            <Phone className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900">
            {((activeModule === "job" ? modSummary.clicks : modSummary.calls) ?? 0).toLocaleString("en-IN")}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
            <span>{activeModule === "job" ? "Apply Clicks" : "WhatsApp Clicks"}</span>
            <MessageSquare className="w-4 h-4 text-green-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900">
            {((activeModule === "job" ? modSummary.applicationClicks : modSummary.whatsapp) ?? 0).toLocaleString("en-IN")}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
            <span>{activeModule === "job" ? "Impressions" : "Total Leads"}</span>
            <BarChart3 className="w-4 h-4 text-purple-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900">
            {((activeModule === "job" ? modSummary.impressions : modSummary.leads) ?? 0).toLocaleString("en-IN")}
          </p>
        </div>
      </div>

      {/* Filters Card */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-end gap-3 text-xs">
        <div className="flex flex-col gap-1">
          <label className="text-[11px] font-semibold text-slate-500">Sort By</label>
          <select
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setPage(1);
            }}
            className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-orange-500"
          >
            {sortOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-[11px] font-semibold text-slate-500">City</label>
          <select
            value={cityId}
            onChange={(e) => {
              setCityId(e.target.value);
              setPage(1);
            }}
            className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-orange-500 max-w-[160px]"
          >
            <option value="">All Cities</option>
            {cities.map((c) => (
              <option key={c.id} value={String(c.id)}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-[11px] font-semibold text-slate-500">Category</label>
          <select
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              setPage(1);
            }}
            className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-orange-500 max-w-[180px]"
          >
            <option value="">All Categories</option>
            {moduleCategories.map((c) => (
              <option key={c.id} value={String(c.id)}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-[11px] font-semibold text-slate-500">Activity Filter</label>
          <select
            value={activity}
            onChange={(e) => {
              setActivity(e.target.value);
              setPage(1);
            }}
            className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-orange-500"
          >
            <option value="">All Listings</option>
            <option value="has_calls">Has Calls / Show #</option>
            <option value="has_whatsapp">Has WhatsApp Clicks</option>
            <option value="has_leads">Has Leads</option>
            <option value="has_actions">Has Direct Actions</option>
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-[11px] font-semibold text-slate-500">Min Views</label>
          <input
            type="number"
            min="0"
            placeholder="0"
            value={minViews}
            onChange={(e) => {
              setMinViews(e.target.value);
              setPage(1);
            }}
            className="w-24 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-orange-500"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-[11px] font-semibold text-slate-500">From Date</label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
            className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-orange-500"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-[11px] font-semibold text-slate-500">To Date</label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
            className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-orange-500"
          />
        </div>

        <button
          type="button"
          onClick={resetFilters}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-semibold cursor-pointer"
        >
          <RotateCcw size={13} /> Reset
        </button>
      </div>

      {/* Data Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
              <tr>
                <th className="py-3 px-4">Listing</th>
                <th className="py-3 px-4">Owner</th>
                <th className="py-3 px-4 text-right">Views</th>
                {activeModule === "job" ? (
                  <>
                    <th className="py-3 px-4 text-right">Impressions</th>
                    <th className="py-3 px-4 text-right">Clicks</th>
                    <th className="py-3 px-4 text-right">Apply Clicks</th>
                    <th className="py-3 px-4">Last View</th>
                  </>
                ) : (
                  <>
                    <th className="py-3 px-4 text-right">Calls</th>
                    {activeModule === "business" && (
                      <th className="py-3 px-4 text-right">Website</th>
                    )}
                    <th className="py-3 px-4 text-right">WhatsApp</th>
                    <th className="py-3 px-4 text-right">Leads</th>
                    <th className="py-3 px-4">Last View</th>
                    <th className="py-3 px-4">Last Call / Show #</th>
                    <th className="py-3 px-4">Last WhatsApp</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={10} className="py-16 text-center text-slate-500">
                    <div className="inline-flex items-center gap-2">
                      <Loader2 size={18} className="animate-spin text-orange-500" />
                      <span>Loading tracking analytics...</span>
                    </div>
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-16 text-center text-slate-400">
                    No listings match the selected filters.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                        <span className="truncate max-w-[220px]">{item.title}</span>
                        {item.slug && (
                          <Link
                            href={getPreviewPath(activeModule, item.slug)}
                            target="_blank"
                            className="text-orange-500 hover:text-orange-600 shrink-0"
                            title="Open public page"
                          >
                            <ExternalLink size={13} />
                          </Link>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 truncate max-w-[220px]">
                        /{item.slug}
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      {item.user ? (
                        <div>
                          <p className="font-medium text-slate-800">{item.user.name || "User"}</p>
                          <p className="text-[11px] text-slate-500">{item.user.email}</p>
                        </div>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-slate-900">
                      {(item.stats?.views ?? 0).toLocaleString("en-IN")}
                    </td>
                    {activeModule === "job" ? (
                      <>
                        <td className="py-3 px-4 text-right">
                          {(item.stats?.impressions ?? 0).toLocaleString("en-IN")}
                        </td>
                        <td className="py-3 px-4 text-right">
                          {(item.stats?.clicks ?? 0).toLocaleString("en-IN")}
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-orange-600">
                          {(item.stats?.applicationClicks ?? 0).toLocaleString("en-IN")}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-slate-600">
                          {formatEventDate(item.lastEvents?.lastViewAt)}
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="py-3 px-4 text-right font-semibold text-emerald-700">
                          {(item.stats?.calls ?? 0).toLocaleString("en-IN")}
                        </td>
                        {activeModule === "business" && (
                          <td className="py-3 px-4 text-right font-semibold text-blue-700">
                            {(item.stats?.websiteVisits ?? 0).toLocaleString("en-IN")}
                          </td>
                        )}
                        <td className="py-3 px-4 text-right font-semibold text-green-700">
                          {(item.stats?.whatsapp ?? 0).toLocaleString("en-IN")}
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-purple-700">
                          {(item.stats?.leads ?? 0).toLocaleString("en-IN")}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-slate-600">
                          {formatEventDate(item.lastEvents?.lastViewAt)}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-slate-600">
                          {formatEventDate(item.lastEvents?.lastCallAt)}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-slate-600">
                          {formatEventDate(item.lastEvents?.lastWhatsappAt)}
                        </td>
                      </>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs">
            <span className="text-slate-500">
              Page {pagination.page} of {pagination.totalPages} ({pagination.total.toLocaleString("en-IN")} listings)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={loading || pagination.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1 rounded border border-slate-300 bg-white disabled:opacity-40 cursor-pointer"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={loading || pagination.page >= pagination.totalPages}
                onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                className="px-3 py-1 rounded border border-slate-300 bg-white disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
