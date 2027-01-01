"use client";

import React, { useEffect, useState } from "react";
import { Star, MessageSquarePlus, ShieldCheck } from "lucide-react";
import { catalogService } from "@/services/catalog.service";
import { useToast } from "@/providers/ToastProvider";
import { useAuth } from "@/providers/AuthProvider";
import type { Review } from "@/types";

interface Props {
  listingType: "business" | "property" | "marketplace" | "job";
  listingId: string;
  listingSlug: string;
  listingTitle: string;
  initialRating?: number;
  initialReviewCount?: number;
}

export function ListingReviewsSection({
  listingType,
  listingId,
  listingSlug,
  listingTitle,
  initialRating = 0,
  initialReviewCount = 0,
}: Props) {
  const { showToast } = useToast();
  const { user } = useAuth();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [avgRating, setAvgRating] = useState<number>(initialRating);
  const [total, setTotal] = useState<number>(initialReviewCount);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [rating, setRating] = useState(5);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedNotice, setSubmittedNotice] = useState(false);

  useEffect(() => {
    if (user?.name && !name) setName(user.name);
    if (user?.email && !email) setEmail(user.email);
  }, [user?.name, user?.email, name, email]);

  useEffect(() => {
    if (!listingSlug) return;
    let active = true;
    setLoading(true);
    catalogService
      .getListingReviews(listingType, listingSlug, { limit: 20 })
      .then((res) => {
        if (!active) return;
        setReviews(res.reviews);
        setTotal(res.total);
        setAvgRating(res.averageRating || initialRating || 0);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [listingType, listingSlug, initialRating]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !comment.trim()) {
      showToast("Please fill in your name, email, and review.", "error");
      return;
    }
    setSubmitting(true);
    try {
      await catalogService.submitReview({
        listingId,
        listingSlug,
        listingType,
        listingTitle,
        reviewerName: name.trim(),
        reviewerEmail: email.trim(),
        rating,
        comment: comment.trim(),
      });
      setSubmittedNotice(true);
      setShowForm(false);
      setComment("");
      setRating(5);
      showToast("Review submitted! It will appear publicly after admin approval.", "success");
    } catch (err: any) {
      showToast(err?.message || "Could not submit review.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-5 md:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Ratings &amp; Reviews</h2>
          <div className="flex items-center gap-2 mt-1">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-600 text-white text-xs font-bold">
              {Number(avgRating || 0).toFixed(1)} <Star className="w-3 h-3 fill-white" />
            </span>
            <span className="text-xs text-slate-500">
              {total} {total === 1 ? "Approved Review" : "Approved Reviews"}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setShowForm((prev) => !prev);
            setSubmittedNotice(false);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#FF6E04] hover:bg-orange-600 text-white text-xs font-bold cursor-pointer transition-colors"
        >
          <MessageSquarePlus className="w-3.5 h-3.5" />
          {showForm ? "Cancel" : "Write a Review"}
        </button>
      </div>

      {submittedNotice && (
        <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
          <ShieldCheck className="w-4 h-4 mt-0.5 flex-shrink-0 text-emerald-600" />
          <span>Thank you! Your review has been submitted and is pending admin approval.</span>
        </div>
      )}

      {showForm && (
        <form onSubmit={handleSubmit} className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Your Rating</label>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setRating(s)}
                  className="p-0.5 cursor-pointer"
                  aria-label={`Rate ${s} stars`}
                >
                  <Star
                    className={`w-6 h-6 ${s <= rating ? "fill-amber-400 text-amber-400" : "text-slate-300"}`}
                  />
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Your Full Name *"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg outline-none focus:border-[#FF6E04]"
            />
            <input
              type="email"
              required
              placeholder="Your Email *"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg outline-none focus:border-[#FF6E04]"
            />
          </div>
          <textarea
            rows={3}
            required
            placeholder="Share your honest experience *"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg outline-none focus:border-[#FF6E04] resize-none"
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-slate-500">All reviews are moderated by admin before publishing.</span>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 bg-[#FF6E04] hover:bg-orange-600 disabled:opacity-60 text-white rounded-lg text-xs font-bold cursor-pointer"
            >
              {submitting ? "Submitting..." : "Submit Review"}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="text-xs text-slate-400">Loading reviews...</p>
      ) : reviews.length === 0 ? (
        <p className="text-xs text-slate-500">No approved reviews yet. Be the first to review {listingTitle}.</p>
      ) : (
        <div className="divide-y divide-slate-100">
          {reviews.map((rev) => (
            <div key={rev.id} className="py-3 first:pt-0 last:pb-0">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-orange-100 text-[#FF6E04] flex items-center justify-center text-xs font-bold uppercase">
                    {(rev.reviewerName || "U").slice(0, 1)}
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">{rev.reviewerName}</p>
                    <p className="text-[10px] text-slate-400">
                      {rev.createdAt ? new Date(rev.createdAt).toLocaleDateString("en-IN") : ""}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[11px] font-bold">
                  {rev.rating} <Star className="w-3 h-3 fill-emerald-600 text-emerald-600" />
                </span>
              </div>
              {rev.comment && <p className="text-xs text-slate-600 mt-2 leading-relaxed">{rev.comment}</p>}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
