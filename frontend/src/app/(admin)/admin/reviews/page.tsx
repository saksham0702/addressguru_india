"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Star, CheckCircle2, Clock, MessageSquare, Eye, Trash2, XCircle } from "lucide-react";
import { catalogService } from "@/services/catalog.service";
import { apiClient } from "@/lib/http/apiClient";
import { useAuth } from "@/providers/AuthProvider";
import { Review, ListingStatus } from "@/types";
import { useToast } from "@/providers/ToastProvider";
import { fmtDate } from "@/utils/formatters";
import { ConfirmModal, Modal } from "@/components/common/Modals";

const PAGE_SIZE = 20;

export default function AdminReviewsPage() {
  const { authReady } = useAuth();
  const { showToast } = useToast();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [counts, setCounts] = useState({ total: 0, pending: 0, approved: 0, rejected: 0 });
  const [avgRating, setAvgRating] = useState(0);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [moduleFilter, setModuleFilter] = useState("all");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [viewReview, setViewReview] = useState<Review | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Review | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  const loadReviews = useCallback(async () => {
    if (!authReady || !apiClient.hasAuthToken()) return;
    setLoading(true);
    try {
      const data = await catalogService.getAdminReviews({
        page,
        limit: PAGE_SIZE,
        ...(statusFilter !== "all" ? { status: statusFilter } : {}),
        ...(moduleFilter !== "all" ? { listingModel: moduleFilter } : {}),
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
      });
      setReviews(data.reviews);
      setAvgRating(Number(data.averageRating || 0));
      setTotalPages(Math.max(1, Number(data.totalPages || 1)));
      setCounts({
        total: Number(data.counts?.total ?? data.total ?? 0),
        pending: Number(data.counts?.pending ?? 0),
        approved: Number(data.counts?.approved ?? 0),
        rejected: Number(data.counts?.rejected ?? 0),
      });
    } catch {
      setReviews([]);
    } finally {
      setLoading(false);
    }
  }, [authReady, page, statusFilter, moduleFilter, debouncedSearch]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const setReviewStatus = async (id: string, status: ListingStatus) => {
    try {
      await catalogService.updateReviewStatus(id, status);
      showToast(`Review marked as ${status} & listing rating updated`);
      loadReviews();
    } catch (e: any) {
      showToast(e?.message || "Failed to update review status", "error");
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await catalogService.deleteReview(deleteTarget.id);
      showToast("Review deleted & listing rating recalculated");
      setDeleteTarget(null);
      loadReviews();
    } catch (e: any) {
      showToast(e?.message || "Failed to delete review", "error");
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { label: "Total Reviews", val: counts.total, icon: MessageSquare, cls: "bg-blue-50 text-blue-600" },
          { label: "Avg Approved Rating", val: `${avgRating.toFixed(1)} ★`, icon: Star, cls: "bg-amber-50 text-amber-600" },
          { label: "Approved", val: counts.approved, icon: CheckCircle2, cls: "bg-emerald-50 text-emerald-600" },
          { label: "Pending Approval", val: counts.pending, icon: Clock, cls: "bg-orange-50 text-orange-600" },
        ].map((s) => {
          const Icon = s.icon;
          return (
            <div
              key={s.label}
              className="bg-white border border-gray-200 rounded-xl p-4 flex items-center gap-3.5 shadow-2xs"
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${s.cls}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-gray-500">{s.label}</p>
                <p className="text-xl font-black text-gray-900">{s.val}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-2xs overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-base font-bold text-slate-900">
              Reviews Moderation (All 4 Modules)
            </h1>
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search reviewer, email or listing..."
              className="px-3 py-1.5 text-xs rounded-lg border border-gray-300 bg-gray-50 focus:outline-none focus:border-orange-500 w-60"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap gap-1.5">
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

            <div className="flex flex-wrap gap-1.5">
              {["all", "pending", "approved", "rejected"].map((st) => (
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
                  {st}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[820px]">
            <thead>
              <tr className="bg-slate-50 border-b border-gray-200 text-slate-700 font-bold">
                <th className="py-3 px-4">Reviewer</th>
                <th className="py-3 px-4">Rating</th>
                <th className="py-3 px-4">Listing</th>
                <th className="py-3 px-4">Review</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={7} className="py-10 text-center text-gray-400">Loading reviews...</td></tr>
              ) : reviews.length === 0 ? (
                <tr><td colSpan={7} className="py-10 text-center text-gray-400">No reviews found.</td></tr>
              ) : (
                reviews.map((rev) => (
                  <tr key={rev.id} className="hover:bg-orange-50/20">
                    <td className="py-3 px-4">
                      <p className="font-bold text-gray-900">{rev.reviewerName}</p>
                      {rev.reviewerEmail && <p className="text-[11px] text-gray-400">{rev.reviewerEmail}</p>}
                    </td>
                    <td className="py-3 px-4 font-bold text-amber-600">{rev.rating} ★</td>
                    <td className="py-3 px-4 max-w-[200px] truncate">
                      <Link
                        href={rev.listingPublicPath || `/${rev.listingSlug || ""}`}
                        target="_blank"
                        className="text-blue-600 hover:underline font-medium"
                      >
                        {rev.listingTitle || rev.listingSlug}
                      </Link>
                    </td>
                    <td className="py-3 px-4 max-w-xs text-gray-600 truncate">{rev.comment}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          rev.status === "approved"
                            ? "bg-emerald-50 text-emerald-700"
                            : rev.status === "pending"
                              ? "bg-amber-50 text-amber-700"
                              : "bg-red-50 text-red-700"
                        }`}
                      >
                        {rev.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-gray-500 whitespace-nowrap">{fmtDate(rev.createdAt)}</td>
                    <td className="py-3 px-4">
                      <div className="flex justify-end gap-1">
                        <button type="button" onClick={() => setViewReview(rev)} className="p-1.5 rounded border hover:bg-gray-50 cursor-pointer" title="View"><Eye className="w-3.5 h-3.5" /></button>
                        {rev.status !== "approved" && (
                          <button type="button" onClick={() => setReviewStatus(rev.id, "approved")} className="p-1.5 rounded border border-emerald-200 bg-emerald-50 text-emerald-700 cursor-pointer" title="Approve"><CheckCircle2 className="w-3.5 h-3.5" /></button>
                        )}
                        {rev.status !== "rejected" && (
                          <button type="button" onClick={() => setReviewStatus(rev.id, "rejected")} className="p-1.5 rounded border border-amber-200 bg-amber-50 text-amber-700 cursor-pointer" title="Reject"><XCircle className="w-3.5 h-3.5" /></button>
                        )}
                        <button type="button" onClick={() => setDeleteTarget(rev)} className="p-1.5 rounded border border-red-200 bg-red-50 text-red-600 cursor-pointer" title="Delete"><Trash2 className="w-3.5 h-3.5" /></button>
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
            <span>Page {page} of {totalPages}</span>
            <div className="flex gap-2">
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

      {viewReview && (
        <Modal isOpen={!!viewReview} onClose={() => setViewReview(null)} title={`Review by ${viewReview.reviewerName}`}>
          <div className="space-y-3 text-xs">
            <p className="font-bold text-amber-600">Rating: {viewReview.rating} / 5 ★</p>
            <p className="text-gray-700 leading-relaxed bg-gray-50 p-3 rounded-lg border">{viewReview.comment || "(No text)"}</p>
          </div>
        </Modal>
      )}

      {deleteTarget && (
        <ConfirmModal
          isOpen={!!deleteTarget}
          title="Delete Review"
          message={`Delete review by "${deleteTarget.reviewerName}"?`}
          onClose={() => setDeleteTarget(null)}
          onConfirm={confirmDelete}
        />
      )}
    </div>
  );
}
