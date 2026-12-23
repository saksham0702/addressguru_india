"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpDown, Star } from "lucide-react";
import type { Review } from "@/types";

function getInitials(name?: string) {
  if (!name) return "U";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.trim().slice(0, 2).toUpperCase();
}

function formatReviewDate(dateString?: string) {
  if (!dateString) return null;
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return null;
  const diffDays = Math.floor(
    Math.abs(Date.now() - date.getTime()) / (1000 * 60 * 60 * 24)
  );
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) {
    const weeks = Math.floor(diffDays / 7);
    return `${weeks} ${weeks === 1 ? "week" : "weeks"} ago`;
  }
  if (diffDays < 365) {
    const months = Math.floor(diffDays / 30);
    return `${months} ${months === 1 ? "month" : "months"} ago`;
  }
  return date.toLocaleDateString("en-IN", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getRatingTone(rating: number) {
  if (rating >= 4) return "bg-emerald-50 text-emerald-700 border-emerald-200/80";
  if (rating >= 3) return "bg-amber-50 text-amber-700 border-amber-200/80";
  return "bg-rose-50 text-rose-700 border-rose-200/80";
}

function getStarColor(rating: number) {
  if (rating >= 4) return "fill-emerald-600 text-emerald-600";
  if (rating >= 3) return "fill-amber-500 text-amber-500";
  return "fill-rose-500 text-rose-500";
}

function ReviewItemCard({ review }: { review: Review }) {
  const [expanded, setExpanded] = useState(false);
  const [isOverflowing, setIsOverflowing] = useState(false);
  const textRef = useRef<HTMLParagraphElement | null>(null);

  const reviewerName = review.reviewerName || "Customer";
  const numericRating = Math.max(1, Math.min(5, Number(review.rating || 5)));
  const message = String(review.comment || "").trim();
  const dateLabel = formatReviewDate(review.createdAt);

  useEffect(() => {
    setExpanded(false);
  }, [message]);

  useEffect(() => {
    const el = textRef.current;
    if (!el || expanded) return;
    const measure = () => {
      setIsOverflowing(
        el.scrollHeight > el.clientHeight + 2 || message.length > 220
      );
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [message, expanded]);

  return (
    <article className="bg-white rounded-xl border border-gray-200/80 p-4 sm:p-5 hover:border-gray-300/90 transition-colors">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full flex-shrink-0 flex items-center justify-center font-bold text-xs bg-orange-50 text-[#FF6E04] border border-orange-200/80">
            {getInitials(reviewerName)}
          </div>
          <div className="min-w-0">
            <h4 className="text-sm font-semibold text-gray-900 truncate leading-snug capitalize">
              {reviewerName}
            </h4>
            <div className="flex items-center gap-2 mt-0.5 flex-wrap">
              <div
                className="flex items-center gap-0.5"
                aria-label={`${numericRating} out of 5 stars`}
              >
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    size={12}
                    className={
                      star <= Math.round(numericRating)
                        ? "fill-amber-400 text-amber-400"
                        : "fill-gray-200 text-gray-200"
                    }
                  />
                ))}
              </div>
              {dateLabel && <span className="text-xs text-gray-500">{dateLabel}</span>}
            </div>
          </div>
        </div>

        <div
          className={`inline-flex items-center gap-1 border font-bold px-2 py-0.5 rounded-md text-xs flex-shrink-0 ${getRatingTone(
            numericRating
          )}`}
        >
          <span>{numericRating.toFixed(1)}</span>
          <Star size={11} className={getStarColor(numericRating)} />
        </div>
      </div>

      <div className="mt-3 sm:pl-[52px]">
        {message ? (
          <>
            <p
              ref={textRef}
              className={`text-sm text-gray-700 leading-relaxed whitespace-pre-line break-words ${
                expanded ? "" : "line-clamp-3"
              }`}
            >
              {message}
            </p>
            {(isOverflowing || expanded) && (
              <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                className="mt-1.5 inline-flex items-center text-xs font-semibold text-[#FF6E04] hover:text-[#d95d00] hover:underline cursor-pointer transition-colors"
                aria-expanded={expanded}
              >
                {expanded ? "Show less" : "Read more"}
              </button>
            )}
          </>
        ) : (
          <p className="text-sm text-gray-400 italic">No written comment provided.</p>
        )}
      </div>
    </article>
  );
}

interface CustomerReviewsSectionProps {
  reviews: Review[];
  avgRating: string;
  avgRatingNum: number;
  totalReviews: number;
  onWriteReview: () => void;
}

export function CustomerReviewsSection({
  reviews,
  avgRating,
  avgRatingNum,
  totalReviews,
  onWriteReview,
}: CustomerReviewsSectionProps) {
  const [selectedStar, setSelectedStar] = useState(0);
  const [sortBy, setSortBy] = useState<"newest" | "highest" | "lowest">("newest");
  const [currentPage, setCurrentPage] = useState(1);
  const sectionRef = useRef<HTMLElement | null>(null);
  const reviewsPerPage = 5;

  const distribution = useMemo(() => {
    const dist: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviews.forEach((r) => {
      const star = Math.max(1, Math.min(5, Math.round(Number(r.rating) || 0)));
      dist[star]++;
    });
    return dist;
  }, [reviews]);

  const filteredAndSorted = useMemo(() => {
    const filtered = selectedStar
      ? reviews.filter((r) => Math.round(Number(r.rating) || 0) === selectedStar)
      : reviews;

    return [...filtered].sort((a, b) => {
      if (sortBy === "highest") return (Number(b.rating) || 0) - (Number(a.rating) || 0);
      if (sortBy === "lowest") return (Number(a.rating) || 0) - (Number(b.rating) || 0);
      return (
        new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
      );
    });
  }, [reviews, selectedStar, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / reviewsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const visibleReviews = filteredAndSorted.slice(
    (safePage - 1) * reviewsPerPage,
    safePage * reviewsPerPage
  );

  const handlePageChange = (pageNum: number) => {
    setCurrentPage(pageNum);
    sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  if (reviews.length === 0) {
    return (
      <div className="w-full bg-white rounded-xl border border-gray-200 p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            <h2 className="text-lg md:text-xl font-semibold text-gray-900">
              Customer Reviews
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Share your experience to help others decide
            </p>
          </div>
          <button
            type="button"
            onClick={onWriteReview}
            className="px-4 py-2 bg-[#FF6E04] text-white text-sm font-semibold rounded-lg hover:bg-[#e05e00] transition-colors shadow-xs cursor-pointer"
          >
            Write a Review
          </button>
        </div>
        <div className="text-center py-10 border border-dashed border-gray-200 rounded-xl bg-gray-50/50">
          <div className="w-14 h-14 bg-orange-50 border border-orange-100 rounded-full flex items-center justify-center mx-auto mb-3">
            <Star size={24} className="text-[#FF6E04]" />
          </div>
          <p className="text-gray-900 text-base font-semibold">No reviews yet</p>
          <p className="text-gray-500 text-sm mt-1 mb-4">
            Be the first to share a review for this business
          </p>
          <button
            type="button"
            onClick={onWriteReview}
            className="inline-flex items-center gap-1.5 text-sm text-[#FF6E04] font-semibold hover:underline cursor-pointer"
          >
            <Star size={15} />
            Write the first review
          </button>
        </div>
      </div>
    );
  }

  return (
    <section
      ref={sectionRef}
      className="w-full bg-white rounded-xl border border-gray-200 overflow-hidden scroll-mt-24"
    >
      {/* Header */}
      <div className="px-4 sm:px-6 py-4 border-b border-gray-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h2 className="text-lg md:text-xl font-semibold text-gray-900 leading-none">
            Customer Reviews
          </h2>
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-700">
            {totalReviews}
          </span>
        </div>
        <button
          type="button"
          onClick={onWriteReview}
          className="px-4 py-2 bg-[#FF6E04] text-white text-xs sm:text-sm font-semibold rounded-lg hover:bg-[#e05e00] transition-colors shadow-xs cursor-pointer"
        >
          Write a Review
        </button>
      </div>

      {/* Rating Summary + Interactive Distribution Bars */}
      <div className="px-4 sm:px-6 py-5 border-b border-gray-100 bg-gray-50/60 flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-8">
        <div className="flex sm:flex-col items-center gap-4 sm:gap-1.5 sm:min-w-[130px] sm:border-r sm:border-gray-200 sm:pr-6">
          <div className="text-4xl font-extrabold text-gray-900 leading-none tracking-tight">
            {avgRating}
          </div>
          <div className="flex flex-col sm:items-center gap-1">
            <div className="flex items-center gap-0.5">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star
                  key={s}
                  size={15}
                  className={
                    s <= Math.round(avgRatingNum)
                      ? "fill-amber-400 text-amber-400"
                      : "fill-gray-200 text-gray-200"
                  }
                />
              ))}
            </div>
            <p className="text-xs text-gray-500 font-medium">
              Based on {totalReviews} {totalReviews === 1 ? "review" : "reviews"}
            </p>
          </div>
        </div>

        <div className="flex-1 max-w-sm space-y-0.5">
          {[5, 4, 3, 2, 1].map((star) => {
            const count = distribution[star] || 0;
            const pct = reviews.length ? Math.round((count / reviews.length) * 100) : 0;
            const isActive = selectedStar === star;
            return (
              <button
                key={star}
                type="button"
                onClick={() => {
                  setSelectedStar((prev) => (prev === star ? 0 : star));
                  setCurrentPage(1);
                }}
                className={`w-full flex items-center gap-2.5 px-2 py-1 rounded-lg transition-colors cursor-pointer ${
                  isActive
                    ? "bg-orange-50 ring-1 ring-orange-200"
                    : "hover:bg-gray-100/80"
                }`}
                title={`Filter by ${star} star reviews`}
              >
                <span className="text-xs font-semibold text-gray-700 w-3 text-left">
                  {star}
                </span>
                <Star size={12} className="fill-amber-400 text-amber-400 shrink-0" />
                <div className="flex-1 h-2 bg-gray-200/90 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isActive ? "bg-[#FF6E04]" : "bg-amber-400"
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="text-xs font-medium text-gray-600 w-8 text-right tabular-nums">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter & Sort Toolbar */}
      <div className="px-4 sm:px-6 py-3 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2.5 bg-white">
        <div className="flex items-center gap-1.5 overflow-x-auto hide-scroll">
          {[0, 5, 4, 3, 2, 1].map((star) => {
            const active = selectedStar === star;
            return (
              <button
                key={star}
                type="button"
                onClick={() => {
                  setSelectedStar(star);
                  setCurrentPage(1);
                }}
                className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? "bg-[#FF6E04] text-white border-[#FF6E04]"
                    : "bg-white text-gray-600 border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                }`}
              >
                {star === 0 ? "All" : `${star} ★`}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <ArrowUpDown size={13} className="text-gray-400" />
          <select
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value as "newest" | "highest" | "lowest");
              setCurrentPage(1);
            }}
            aria-label="Sort reviews"
            className="text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#FF6E04] cursor-pointer"
          >
            <option value="newest">Newest First</option>
            <option value="highest">Highest Rated</option>
            <option value="lowest">Lowest Rated</option>
          </select>
        </div>
      </div>

      {/* Spacious Single-Column Reviews List */}
      <div className="p-4 sm:p-5 space-y-3.5">
        {visibleReviews.length === 0 ? (
          <div className="text-center py-8 bg-gray-50/70 rounded-xl border border-dashed border-gray-200">
            <p className="text-sm font-medium text-gray-700">
              No {selectedStar}-star reviews yet.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedStar(0);
                setCurrentPage(1);
              }}
              className="mt-2 text-xs font-semibold text-[#FF6E04] hover:underline cursor-pointer"
            >
              Show all {reviews.length} reviews
            </button>
          </div>
        ) : (
          visibleReviews.map((review) => (
            <ReviewItemCard key={review.id} review={review} />
          ))
        )}
      </div>

      {/* Pagination Controls */}
      {filteredAndSorted.length > reviewsPerPage && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-3 border-t border-gray-100 bg-gray-50/60">
          <span className="text-xs text-gray-500 font-medium">
            Showing {(safePage - 1) * reviewsPerPage + 1}–
            {Math.min(safePage * reviewsPerPage, filteredAndSorted.length)} of{" "}
            {filteredAndSorted.length} reviews
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handlePageChange(Math.max(1, safePage - 1))}
              disabled={safePage === 1}
              className="px-2.5 py-1 text-xs font-medium rounded-md border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              Prev
            </button>
            {Array.from({ length: totalPages }).map((_, idx) => {
              const pageNum = idx + 1;
              return (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => handlePageChange(pageNum)}
                  className={`w-7 h-7 text-xs font-bold rounded-md flex items-center justify-center transition-colors cursor-pointer ${
                    safePage === pageNum
                      ? "bg-[#FF6E04] text-white"
                      : "border border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handlePageChange(Math.min(totalPages, safePage + 1))}
              disabled={safePage === totalPages}
              className="px-2.5 py-1 text-xs font-medium rounded-md border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
