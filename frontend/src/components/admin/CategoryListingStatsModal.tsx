"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ExternalLink, Loader2, RefreshCw, X } from "lucide-react";
import { statService, type AdminTrackedListing } from "@/services/stat.service";
import type { Category, LocationCity } from "@/types";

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

interface CategoryListingStatsModalProps {
  isOpen: boolean;
  onClose: () => void;
  category: Category | null;
  cityId?: string;
  cityName?: string;
  moduleType?: string;
  cities?: LocationCity[];
}

export default function CategoryListingStatsModal({
  isOpen,
  onClose,
  category,
  cityId = "",
  cityName = "All Cities",
  moduleType = "business",
  cities = [],
}: CategoryListingStatsModalProps) {
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<AdminTrackedListing[]>([]);
  const [selectedCityId, setSelectedCityId] = useState(cityId);
  const [sortBy, setSortBy] = useState("views");
  const [activity, setActivity] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 15,
    total: 0,
    totalPages: 1,
  });

  useEffect(() => {
    if (!isOpen) return;
    setSelectedCityId(cityId || "");
    setSortBy("views");
    setActivity("");
    setPage(1);
    setItems([]);
  }, [isOpen, category?.id, cityId, moduleType]);

  const fetchModalData = useCallback(async () => {
    if (!isOpen || !category?.id) return;
    setLoading(true);
    try {
      const data = await statService.getAdminModuleTracking({
        module: moduleType,
        categoryId: category.id,
        cityId: selectedCityId || undefined,
        sortBy,
        activity: activity || undefined,
        page,
        limit: 15,
      });
      setItems(data?.items || []);
      setPagination(
        data?.pagination || { page: 1, limit: 15, total: 0, totalPages: 1 }
      );
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [isOpen, category?.id, selectedCityId, moduleType, sortBy, activity, page]);

  useEffect(() => {
    fetchModalData();
  }, [fetchModalData]);

  if (!isOpen || !category) return null;

  const activeCityName = selectedCityId
    ? cities.find((c) => String(c.id) === selectedCityId)?.name || cityName
    : "All Cities";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-6xl h-[85vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col gap-3 bg-slate-50">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {category.name} — {activeCityName}
              </h2>
              <p className="text-xs text-slate-500 capitalize">
                Module: {moduleType} · {pagination.total.toLocaleString("en-IN")} approved listing
                {pagination.total === 1 ? "" : "s"}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition cursor-pointer"
              aria-label="Close modal"
            >
              <X size={18} />
            </button>
          </div>

          {/* Controls */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={selectedCityId}
              onChange={(e) => {
                setSelectedCityId(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 focus:outline-none focus:border-orange-500"
              aria-label="Filter modal by city"
            >
              <option value="">All Cities</option>
              {cities.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 focus:outline-none focus:border-orange-500"
              aria-label="Sort listings"
            >
              <option value="views">Most Views</option>
              {moduleType !== "job" ? (
                <>
                  <option value="calls">Most Calls (Show #)</option>
                  <option value="whatsapp">Most WhatsApp</option>
                  {moduleType === "business" && <option value="websiteVisits">Most Website Clicks</option>}
                  <option value="leads">Most Leads</option>
                  <option value="totalActions">Most Total Actions</option>
                  <option value="lastCall">Latest Call / Show # Date</option>
                </>
              ) : (
                <>
                  <option value="impressions">Most Impressions</option>
                  <option value="clicks">Most Clicks</option>
                  <option value="applicationClicks">Most Apply Clicks</option>
                </>
              )}
              <option value="lastView">Latest View Date</option>
              <option value="recent">Newest First</option>
            </select>

            <select
              value={activity}
              onChange={(e) => {
                setActivity(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 focus:outline-none focus:border-orange-500"
              aria-label="Filter by activity"
            >
              <option value="">All Activity</option>
              <option value="has_calls">Has Calls / Show #</option>
              <option value="has_whatsapp">Has WhatsApp Clicks</option>
              <option value="has_leads">Has Leads</option>
              <option value="has_actions">Has Direct Actions</option>
            </select>

            <button
              type="button"
              onClick={fetchModalData}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-semibold cursor-pointer disabled:opacity-50"
            >
              <RefreshCw size={12} className={loading ? "animate-spin" : ""} />
              Reload
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="relative flex-1 overflow-auto">
          {loading && items.length > 0 && (
            <div className="absolute inset-0 z-20 bg-white/70 backdrop-blur-[1px] flex items-center justify-center">
              <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-slate-200 shadow-sm text-sm font-medium text-slate-700">
                <Loader2 size={16} className="animate-spin text-orange-500" />
                <span>Loading listings...</span>
              </div>
            </div>
          )}
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-slate-50 sticky top-0 z-10 border-b border-slate-200 text-slate-600 font-semibold">
              <tr>
                <th className="py-3 px-4">Listing</th>
                <th className="py-3 px-4">User / Owner</th>
                <th className="py-3 px-4 text-right">Views</th>
                {moduleType === "business" && (
                  <>
                    <th className="py-3 px-4 text-right">Calls</th>
                    <th className="py-3 px-4 text-right">Website</th>
                    <th className="py-3 px-4 text-right">WhatsApp</th>
                    <th className="py-3 px-4 text-right">Leads</th>
                    <th className="py-3 px-4">Last View</th>
                    <th className="py-3 px-4">Last Call / Show #</th>
                  </>
                )}
                {(moduleType === "property" || moduleType === "marketplace") && (
                  <>
                    <th className="py-3 px-4 text-right">Calls</th>
                    <th className="py-3 px-4 text-right">WhatsApp</th>
                    <th className="py-3 px-4 text-right">Leads</th>
                    <th className="py-3 px-4">Last View</th>
                    <th className="py-3 px-4">Last Call / Show #</th>
                  </>
                )}
                {moduleType === "job" && (
                  <>
                    <th className="py-3 px-4 text-right">Impressions</th>
                    <th className="py-3 px-4 text-right">Clicks</th>
                    <th className="py-3 px-4 text-right">Apply Clicks</th>
                    <th className="py-3 px-4">Last View</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && items.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-24 text-center text-slate-500">
                    <div className="inline-flex items-center gap-2">
                      <Loader2 size={18} className="animate-spin text-orange-500" />
                      <span>Loading category listings &amp; stats...</span>
                    </div>
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    No approved listings found in {category.name} ({activeCityName}).
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                        <span className="truncate max-w-[200px]">{item.title}</span>
                        {item.slug && (
                          <Link
                            href={getPreviewPath(moduleType, item.slug)}
                            target="_blank"
                            className="text-orange-500 hover:text-orange-600 shrink-0"
                            title="Preview listing"
                          >
                            <ExternalLink size={13} />
                          </Link>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 truncate max-w-[200px]">
                        /{item.slug}
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      {item.user ? (
                        <div>
                          <p className="font-medium text-slate-800">
                            {item.user.name || "User"}
                          </p>
                          <p className="text-[11px] text-slate-500">{item.user.email}</p>
                        </div>
                      ) : (
                        <span className="text-slate-400 text-xs">Unassigned</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-slate-900">
                      {item.stats?.views ?? 0}
                    </td>
                    {moduleType === "business" && (
                      <>
                        <td className="py-3 px-4 text-right font-semibold text-emerald-700">
                          {item.stats?.calls ?? 0}
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-blue-700">
                          {item.stats?.websiteVisits ?? 0}
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-green-700">
                          {item.stats?.whatsapp ?? 0}
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-purple-700">
                          {item.stats?.leads ?? 0}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-slate-600">
                          {formatEventDate(item.lastEvents?.lastViewAt)}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-slate-600">
                          {formatEventDate(item.lastEvents?.lastCallAt)}
                        </td>
                      </>
                    )}
                    {(moduleType === "property" || moduleType === "marketplace") && (
                      <>
                        <td className="py-3 px-4 text-right font-semibold text-emerald-700">
                          {item.stats?.calls ?? 0}
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-green-700">
                          {item.stats?.whatsapp ?? 0}
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-purple-700">
                          {item.stats?.leads ?? 0}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-slate-600">
                          {formatEventDate(item.lastEvents?.lastViewAt)}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-slate-600">
                          {formatEventDate(item.lastEvents?.lastCallAt)}
                        </td>
                      </>
                    )}
                    {moduleType === "job" && (
                      <>
                        <td className="py-3 px-4 text-right font-medium text-slate-700">
                          {item.stats?.impressions ?? 0}
                        </td>
                        <td className="py-3 px-4 text-right font-medium text-slate-700">
                          {item.stats?.clicks ?? 0}
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-orange-600">
                          {item.stats?.applicationClicks ?? 0}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-slate-600">
                          {formatEventDate(item.lastEvents?.lastViewAt)}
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
          <div className="px-6 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs">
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
