"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ShieldAlert, ExternalLink } from "lucide-react";
import { apiClient } from "@/lib/http/apiClient";
import { useAuth } from "@/providers/AuthProvider";
import { fmtDate } from "@/utils/formatters";

const PAGE_SIZE = 20;

export default function MyReportsPage() {
  const { authReady, isAuthenticated } = useAuth();
  const [scope, setScope] = useState<"my-listings" | "my-reports">("my-listings");
  const [reports, setReports] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const loadReports = useCallback(async () => {
    if (!authReady || !isAuthenticated) return;
    setLoading(true);
    try {
      const data = await apiClient.get<{
        reports: any[];
        total: number;
        page: number;
        totalPages: number;
      }>("/reports", { scope, page, limit: PAGE_SIZE });
      setReports(Array.isArray(data?.reports) ? data.reports : []);
      setTotal(Number(data?.total || 0));
      setTotalPages(Math.max(1, Number(data?.totalPages || 1)));
    } catch {
      setReports([]);
    } finally {
      setLoading(false);
    }
  }, [authReady, isAuthenticated, scope, page]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-red-500" />
          Reports on My Listings ({total})
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          View reports filed against your listings or submitted by your account.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setScope("my-listings");
            setPage(1);
          }}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
            scope === "my-listings"
              ? "bg-[#FF6E04] text-white border-[#FF6E04]"
              : "bg-white text-slate-700 border-slate-200 hover:border-orange-300"
          }`}
        >
          Reports on My Listings
        </button>
        <button
          type="button"
          onClick={() => {
            setScope("my-reports");
            setPage(1);
          }}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
            scope === "my-reports"
              ? "bg-[#FF6E04] text-white border-[#FF6E04]"
              : "bg-white text-slate-700 border-slate-200 hover:border-orange-300"
          }`}
        >
          Reports I Submitted
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[680px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Listing</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Reason</th>
                <th className="py-3 px-4">Details</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={6} className="py-10 text-center text-slate-400">Loading reports...</td></tr>
              ) : reports.length === 0 ? (
                <tr><td colSpan={6} className="py-10 text-center text-slate-400">No reports found on your listings.</td></tr>
              ) : (
                reports.map((rep) => (
                  <tr key={rep.id} className="hover:bg-orange-50/20">
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap">{fmtDate(rep.createdAt)}</td>
                    <td className="py-3 px-4 max-w-[200px] truncate">
                      <Link
                        href={
                          rep.listingPublicPath ||
                          (rep.listingModel === "PropertyListing"
                            ? `/properties/${rep.listingSlug}`
                            : rep.listingModel === "MarketplaceListing"
                              ? `/marketplace/${rep.listingSlug}`
                              : rep.listingModel === "Job"
                                ? `/jobs/${rep.listingSlug}`
                                : `/${rep.listingSlug}`)
                        }
                        target="_blank"
                        className="inline-flex items-center gap-1 text-blue-600 hover:underline font-medium"
                      >
                        {rep.listingTitle || rep.listingSlug || rep.listingId} <ExternalLink className="w-3 h-3" />
                      </Link>
                    </td>
                    <td className="py-3 px-4 text-slate-600">{rep.listingModel}</td>
                    <td className="py-3 px-4 font-bold text-red-700">{rep.reason}</td>
                    <td className="py-3 px-4 text-slate-600 max-w-xs truncate">{rep.description || "—"}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-50 text-amber-700">
                        {String(rep.status || "pending").replace("_", " ")}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
            <span>Page {page} of {totalPages} ({total} total)</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1 rounded border border-slate-300 bg-white disabled:opacity-40 cursor-pointer"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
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
