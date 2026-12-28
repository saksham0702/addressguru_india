"use client";

import React, { useEffect, useState } from "react";
import { ENV } from "@/config/env";
import { Review } from "@/types";
import { StarRating, StatusBadge } from "@/components/common/Badges";
import { Modal } from "@/components/common/Modals";
import { InputWithTitle } from "@/components/common/FormInputs";
import { fmtDate, daysAgo } from "@/utils/formatters";
import { useToast } from "@/providers/ToastProvider";
import { useListings } from "@/providers/ListingsProvider";
import { apiClient } from "@/lib/http/apiClient";
import { MessageSquare } from "lucide-react";

export default function MyReviewsPage() {
  const { showToast } = useToast();
  const { myListings } = useListings();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [replyTarget, setReplyTarget] = useState<Review | null>(null);
  const [replyText, setReplyText] = useState("");

  useEffect(() => {
    if (ENV.USE_MOCK_DATA || myListings.length === 0) return;
    let active = true;
    apiClient
      .get<{ reviews?: Review[] } | Review[]>("/reviews")
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res) ? res : res?.reviews || [];
        const myIds = new Set(myListings.map((l) => String(l.id)));
        setReviews(list.filter((r) => myIds.has(String(r.listingId))));
      })
      .catch(() => {
        if (active) setReviews([]);
      });
    return () => {
      active = false;
    };
  }, [myListings]);

  const handleSaveReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyTarget || !replyText.trim()) return;
    setReviews((prev) =>
      prev.map((r) => (r.id === replyTarget.id ? { ...r, reply: replyText.trim() } : r))
    );
    showToast("Reply posted on customer review!");
    setReplyTarget(null);
    setReplyText("");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-black text-slate-900 tracking-tight">Customer Reviews &amp; Ratings</h1>
        <p className="text-xs text-slate-500 mt-1">
          Feedback and verified ratings submitted on your business listings.
        </p>
      </div>

      {reviews.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-slate-400">
          No customer reviews on your listings yet.
        </div>
      ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {reviews.map((rev) => (
          <div key={rev.id} className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold text-slate-900">{rev.reviewerName}</h3>
                <p className="text-[11px] text-[#FF6E04] font-semibold">{rev.listingTitle || "Business Profile"}</p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <StarRating rating={rev.rating} />
                <StatusBadge status={rev.status} />
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed italic bg-slate-50 p-3 rounded-xl border border-slate-100">
              &ldquo;{rev.comment}&rdquo;
            </p>

            {rev.reply && (
              <div className="bg-orange-50/70 border border-orange-100 rounded-xl p-3 text-xs text-slate-700">
                <span className="font-bold text-[#FF6E04]">Your Reply: </span>
                {rev.reply}
              </div>
            )}

            <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
              <span>{fmtDate(rev.createdAt)} ({daysAgo(rev.createdAt)})</span>
              <button
                type="button"
                onClick={() => {
                  setReplyTarget(rev);
                  setReplyText(rev.reply || "");
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF6E04] hover:underline cursor-pointer"
              >
                <MessageSquare size={12} /> {rev.reply ? "Edit Reply" : "Reply to Review"}
              </button>
            </div>
          </div>
        ))}
      </div>
      )}

      <Modal
        isOpen={Boolean(replyTarget)}
        onClose={() => setReplyTarget(null)}
        title={`Reply to ${replyTarget?.reviewerName || ""}`}
      >
        <form onSubmit={handleSaveReply} className="space-y-4">
          <InputWithTitle
            title="Public Owner Response"
            isTextarea
            required
            placeholder="Thank you for visiting us..."
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
          />
          <button
            type="submit"
            className="w-full py-2.5 bg-[#FF6E04] hover:bg-[#ea580c] text-white text-xs font-bold rounded-xl"
          >
            Publish Reply
          </button>
        </form>
      </Modal>
    </div>
  );
}
