"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ShieldAlert, ExternalLink, Trash2, CheckCircle2, XCircle, Search } from "lucide-react";
import { catalogService } from "@/services/catalog.service";
import { useToast } from "@/providers/ToastProvider";
import { fmtDate } from "@/utils/formatters";

const PAGE_SIZE = 25;

export default function AdminReportsPage() {
  const { showToast } = useToast();
  const [reports, setReports] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  const loadReports = useCallback(async () => {
    setLoading(true);
    try {
      const data = await catalogService.getReports({
        page,
        limit: PAGE_SIZE,
        status: statusFilter === "all" ? undefined : statusFilter,
        search: debouncedSearch || undefined,
      } as any);
      setReports(Array.isArray(data?.reports) ? data.reports : []);
      setTotal(Number(data?.total || 0));
      setTotalPages(Math.max(1, Number((data as any)?.totalPages || Math.ceil((data?.total || 0) / PAGE_SIZE))));
    } catch {
      setReports([]);
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, debouncedSearch]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const updateStatus = async (id: string, status: string) => {
    try {
      await catalogService.updateReport(id, { status });
      showToast(`Report marked as ${status}`);
      loadReports();
    } catch (e: any) {
      showToast(e?.message || "Failed to update report", "error");
    }
  };

  const removeReport = async (id: string) => {
    try {
      await catalogService.deleteReport(id);
      showToast("Report removed");
      loadReports();
    } catch (e: any) {
      showToast(e?.message || "Failed to delete report", "error");
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-2xs overflow-hidden">
      <div className="px-5 py-4 border-b border-gray-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-red-500" />
            Reported Listings ({total})
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Moderate user-reported fraud, spam, and rule violations across all listing modules
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {["all", "pending", "reviewed", "dismissed", "action_taken"].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setStatusFilter(st);
                setPage(1);
              }}
              className={`px-3 py-1 rounded-lg font-bold capitalize border cursor-pointer ${
                statusFilter === st
                  ? "bg-orange-500 border-orange-500 text-white"
                  : "bg-gray-50 border-gray-200 text-gray-600"
              }`}
            >
              {st.replace("_", " ")}
            </button>
          ))}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search reason, slug, email..."
              className="pl-8 pr-3 py-1.5 rounded-lg border border-gray-300 bg-gray-50 focus:outline-none focus:border-orange-500 w-52"
            />
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse min-w-[820px]">
          <thead>
            <tr className="bg-slate-50 border-b border-gray-200 text-slate-700 font-bold">
              <th className="py-3 px-4">Date</th>
              <th className="py-3 px-4">Target Listing</th>
              <th className="py-3 px-4">Reason</th>
              <th className="py-3 px-4">Details</th>
              <th className="py-3 px-4">Reporter</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr><td colSpan={7} className="py-10 text-center text-gray-400">Loading reports...</td></tr>
            ) : reports.length === 0 ? (
              <tr><td colSpan={7} className="py-10 text-center text-gray-400">No reports found.</td></tr>
            ) : (
              reports.map((rep) => (
                <tr key={rep.id} className="hover:bg-orange-50/20">
                  <td className="py-3 px-4 text-gray-500 whitespace-nowrap">{fmtDate(rep.createdAt)}</td>
                  <td className="py-3 px-4 max-w-[200px] truncate">
                    <Link
                      href={
                        rep.listingModel === "PropertyListing"
                          ? `/properties/${rep.listingSlug}`
                          : rep.listingModel === "MarketplaceListing"
                            ? `/marketplace/${rep.listingSlug}`
                            : `/${rep.listingSlug}`
                      }
                      target="_blank"
                      className="inline-flex items-center gap-1 text-blue-600 hover:underline font-medium"
                    >
                      {rep.listingSlug || rep.listingId} <ExternalLink className="w-3 h-3" />
                    </Link>
                  </td>
                  <td className="py-3 px-4 font-bold text-red-700">{rep.reason}</td>
                  <td className="py-3 px-4 max-w-xs text-gray-600 truncate">{rep.description || "—"}</td>
                  <td className="py-3 px-4 text-gray-600">{rep.reporterEmail || rep.reportedBy?.name || "Anonymous"}</td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-50 text-amber-700">
                      {rep.status.replace("_", " ")}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex justify-end gap-1">
                      <button type="button" onClick={() => updateStatus(rep.id, "action_taken")} className="p-1.5 rounded border border-emerald-200 bg-emerald-50 text-emerald-700 cursor-pointer" title="Mark Action Taken"><CheckCircle2 className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => updateStatus(rep.id, "dismissed")} className="p-1.5 rounded border border-gray-200 bg-gray-50 text-gray-600 cursor-pointer" title="Dismiss"><XCircle className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => removeReport(rep.id)} className="p-1.5 rounded border border-red-200 bg-red-50 text-red-600 cursor-pointer" title="Delete"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="px-5 py-3 border-t border-gray-200 flex items-center justify-between text-xs text-gray-600">
          <span>Page {page} of {totalPages} ({total} reports)</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1 rounded border border-gray-300 bg-white disabled:opacity-40 cursor-pointer"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1 rounded border border-gray-300 bg-white disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
