"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Star, ExternalLink } from "lucide-react";
import { catalogService } from "@/services/catalog.service";
import { StarRating, StatusBadge } from "@/components/common/Badges";
import { fmtDate, daysAgo } from "@/utils/formatters";
import { useAuth } from "@/providers/AuthProvider";
import type { Review } from "@/types";

const PAGE_SIZE = 20;

export default function MyReviewsPage() {
  const { authReady, isAuthenticated } = useAuth();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [counts, setCounts] = useState({ total: 0, pending: 0, approved: 0, rejected: 0 });
  const [avgRating, setAvgRating] = useState(0);
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const loadReviews = useCallback(async () => {
    if (!authReady || !isAuthenticated) return;
    setLoading(true);
    try {
      const res = await catalogService.getMyReviews({
        page,
        limit: PAGE_SIZE,
        ...(statusFilter !== "all" ? { status: statusFilter } : {}),
      });
      setReviews(res.reviews);
      setCounts({
        total: Number(res.counts?.total || 0),
        pending: Number(res.counts?.pending || 0),
        approved: Number(res.counts?.approved || 0),
        rejected: Number(res.counts?.rejected || 0),
      });
      setAvgRating(Number(res.averageRating || 0));
      setTotalPages(Math.max(1, res.totalPages || 1));
    } catch {
      setReviews([]);
    } finally {
      setLoading(false);
    }
  }, [authReady, isAuthenticated, page, statusFilter]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-black text-slate-900 tracking-tight">Customer Reviews &amp; Ratings</h1>
          <p className="text-xs text-slate-500 mt-1">
            Reviews submitted across your Business, Property, Marketplace, and Job listings. All reviews are moderated by admin before going live.
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold w-fit">
          <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
          Avg Approved Rating: {avgRating.toFixed(1)}
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: "all", label: `All (${counts.total})` },
          { key: "pending", label: `Pending Approval (${counts.pending})` },
          { key: "approved", label: `Approved (${counts.approved})` },
          { key: "rejected", label: `Rejected (${counts.rejected})` },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => {
              setStatusFilter(tab.key);
              setPage(1);
            }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
              statusFilter === tab.key
                ? "bg-[#FF6E04] text-white border-[#FF6E04]"
                : "bg-white text-slate-700 border-slate-200 hover:border-orange-300"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-slate-400">
          Loading reviews...
        </div>
      ) : reviews.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-slate-400">
          No customer reviews found in this filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reviews.map((rev) => (
            <div key={rev.id} className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold text-slate-900">{rev.reviewerName}</h3>
                  <Link
                    href={rev.listingPublicPath || `/${rev.listingSlug || ""}`}
                    target="_blank"
                    className="inline-flex items-center gap-1 text-[11px] text-[#FF6E04] hover:underline font-semibold"
                  >
                    {rev.listingTitle || "Listing"} <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <StarRating rating={rev.rating} />
                  <StatusBadge status={rev.status} />
                </div>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed italic bg-slate-50 p-3 rounded-xl border border-slate-100">
                &ldquo;{rev.comment}&rdquo;
              </p>

              <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                <span>{fmtDate(rev.createdAt)} ({daysAgo(rev.createdAt)})</span>
                <span className="text-[10px] font-medium text-slate-500">
                  {rev.status === "pending"
                    ? "Awaiting admin approval"
                    : rev.status === "approved"
                      ? "Visible publicly"
                      : "Hidden by admin"}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-slate-600 pt-2">
          <span>Page {page} of {totalPages}</span>
          <div className="flex gap-2">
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
  );
}
