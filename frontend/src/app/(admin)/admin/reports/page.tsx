"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ShieldAlert, ExternalLink, Trash2, CheckCircle2, XCircle, Search, Eye, ShieldCheck } from "lucide-react";
import { catalogService } from "@/services/catalog.service";
import { apiClient } from "@/lib/http/apiClient";
import { useAuth } from "@/providers/AuthProvider";
import { useToast } from "@/providers/ToastProvider";
import { fmtDate } from "@/utils/formatters";
import { Modal } from "@/components/common/Modals";

const PAGE_SIZE = 25;

export default function AdminReportsPage() {
  const { authReady } = useAuth();
  const { showToast } = useToast();
  const [reports, setReports] = useState<any[]>([]);
  const [counts, setCounts] = useState({ all: 0, pending: 0, reviewed: 0, dismissed: 0, action_taken: 0 });
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [moduleFilter, setModuleFilter] = useState("all");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [actionReport, setActionReport] = useState<any | null>(null);
  const [actionStatus, setActionStatus] = useState<"reviewed" | "dismissed" | "action_taken">("reviewed");
  const [listingAction, setListingAction] = useState<"none" | "unpublish" | "reject" | "delete">("none");
  const [adminNote, setAdminNote] = useState("");

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  const loadReports = useCallback(async () => {
    if (!authReady || !apiClient.hasAuthToken()) return;
    setLoading(true);
    try {
      const data = await catalogService.getReports({
        page,
        limit: PAGE_SIZE,
        status: statusFilter === "all" ? undefined : statusFilter,
        listingModel: moduleFilter === "all" ? undefined : moduleFilter,
        search: debouncedSearch || undefined,
      });
      setReports(Array.isArray(data?.reports) ? data.reports : []);
      setTotal(Number(data?.total || 0));
      setTotalPages(Math.max(1, Number(data?.totalPages || 1)));
      if (data?.counts) {
        setCounts({
          all: Number(data.counts.all || 0),
          pending: Number(data.counts.pending || 0),
          reviewed: Number(data.counts.reviewed || 0),
          dismissed: Number(data.counts.dismissed || 0),
          action_taken: Number(data.counts.action_taken || 0),
        });
      }
    } catch {
      setReports([]);
    } finally {
      setLoading(false);
    }
  }, [authReady, page, statusFilter, moduleFilter, debouncedSearch]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const openActionModal = (rep: any, nextStatus: "reviewed" | "dismissed" | "action_taken") => {
    setActionReport(rep);
    setActionStatus(nextStatus);
    setListingAction(nextStatus === "action_taken" ? "unpublish" : "none");
    setAdminNote(rep.adminNote || "");
  };

  const submitAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actionReport) return;
    try {
      await catalogService.updateReport(actionReport.id, {
        status: actionStatus,
        adminNote: adminNote.trim(),
        listingAction,
      });
      showToast(
        listingAction !== "none"
          ? `Report resolved & listing ${listingAction}ed`
          : `Report marked as ${actionStatus.replace("_", " ")}`
      );
      setActionReport(null);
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
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {[
          { key: "all", label: "All Reports", val: counts.all },
          { key: "pending", label: "Pending", val: counts.pending },
          { key: "reviewed", label: "Reviewed", val: counts.reviewed },
          { key: "action_taken", label: "Action Taken", val: counts.action_taken },
          { key: "dismissed", label: "Dismissed", val: counts.dismissed },
        ].map((card) => (
          <button
            key={card.key}
            type="button"
            onClick={() => {
              setStatusFilter(card.key);
              setPage(1);
            }}
            className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
              statusFilter === card.key
                ? "border-orange-500 bg-orange-50/60"
                : "border-gray-200 bg-white hover:border-gray-300"
            }`}
          >
            <p className="text-[11px] font-semibold text-gray-500">{card.label}</p>
            <p className="text-xl font-black text-gray-900 mt-0.5">{card.val}</p>
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-2xs overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-red-500" />
                Reported Listings Moderation ({total})
              </h1>
              <p className="text-xs text-gray-500 mt-0.5">
                Review reported fraud, spam, and rule violations across all 4 modules and unpublish/reject offending ads directly.
              </p>
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search reason, slug, email..."
                className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-gray-300 bg-gray-50 focus:outline-none focus:border-orange-500 w-56"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 text-xs">
            {[
              { key: "all", label: "All Modules" },
              { key: "BusinessListing", label: "Business" },
              { key: "PropertyListing", label: "Properties" },
              { key: "MarketplaceListing", label: "Marketplace" },
              { key: "Job", label: "Jobs" },
            ].map((m) => (
              <button
                key={m.key}
                type="button"
                onClick={() => {
                  setModuleFilter(m.key);
                  setPage(1);
                }}
                className={`px-3 py-1 rounded-lg font-bold border cursor-pointer ${
                  moduleFilter === m.key
                    ? "bg-slate-900 border-slate-900 text-white"
                    : "bg-gray-50 border-gray-200 text-gray-600"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[880px]">
            <thead>
              <tr className="bg-slate-50 border-b border-gray-200 text-slate-700 font-bold">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Target Listing</th>
                <th className="py-3 px-4">Reason</th>
                <th className="py-3 px-4">Details / Admin Note</th>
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
                    <td className="py-3 px-4 max-w-[200px]">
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
                        className="inline-flex items-center gap-1 text-blue-600 hover:underline font-semibold truncate"
                      >
                        {rep.listingTitle || rep.listingSlug || rep.listingId} <ExternalLink className="w-3 h-3 shrink-0" />
                      </Link>
                      <span className="block text-[10px] text-gray-400 font-bold uppercase">{rep.listingModel}</span>
                    </td>
                    <td className="py-3 px-4 font-bold text-red-700">{rep.reason}</td>
                    <td className="py-3 px-4 max-w-xs text-gray-600">
                      <p className="truncate">{rep.description || "—"}</p>
                      {rep.adminNote && <p className="text-[10px] text-orange-700 font-semibold truncate mt-0.5">Note: {rep.adminNote}</p>}
                    </td>
                    <td className="py-3 px-4 text-gray-600">{rep.reporterEmail || rep.reportedBy?.name || "Anonymous"}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          rep.status === "action_taken"
                            ? "bg-red-100 text-red-700"
                            : rep.status === "reviewed"
                              ? "bg-blue-100 text-blue-700"
                              : rep.status === "dismissed"
                                ? "bg-gray-100 text-gray-600"
                                : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {String(rep.status).replace("_", " ")}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex justify-end gap-1">
                        <button type="button" onClick={() => openActionModal(rep, "reviewed")} className="p-1.5 rounded border border-blue-200 bg-blue-50 text-blue-700 cursor-pointer" title="Mark Reviewed"><Eye className="w-3.5 h-3.5" /></button>
                        <button type="button" onClick={() => openActionModal(rep, "action_taken")} className="p-1.5 rounded border border-emerald-200 bg-emerald-50 text-emerald-700 cursor-pointer" title="Take Action on Listing"><ShieldCheck className="w-3.5 h-3.5" /></button>
                        <button type="button" onClick={() => openActionModal(rep, "dismissed")} className="p-1.5 rounded border border-gray-200 bg-gray-50 text-gray-600 cursor-pointer" title="Dismiss"><XCircle className="w-3.5 h-3.5" /></button>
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

      {/* Resolve / Take Action Modal */}
      <Modal
        isOpen={Boolean(actionReport)}
        onClose={() => setActionReport(null)}
        title={`Moderate Report — ${actionReport?.listingTitle || ""}`}
      >
        {actionReport && (
          <form onSubmit={submitAction} className="space-y-4 text-xs">
            <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-red-800">
              <p className="font-bold">{actionReport.reason}</p>
              {actionReport.description && <p className="mt-1">{actionReport.description}</p>}
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">Report Status</label>
              <select
                value={actionStatus}
                onChange={(e) => setActionStatus(e.target.value as any)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white"
              >
                <option value="reviewed">Reviewed</option>
                <option value="action_taken">Action Taken</option>
                <option value="dismissed">Dismissed</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">Action on Listing</label>
              <select
                value={listingAction}
                onChange={(e) => setListingAction(e.target.value as any)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white"
              >
                <option value="none">No listing change (report status only)</option>
                <option value="unpublish">Unpublish listing (hide from website)</option>
                <option value="reject">Reject listing (with note below)</option>
                <option value="delete">Soft-delete listing</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">Admin Note</label>
              <textarea
                rows={3}
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                placeholder="Reason for decision or moderation note..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg resize-none"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setActionReport(null)}
                className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-700 text-white font-bold inline-flex items-center gap-1"
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> Save Decision
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
