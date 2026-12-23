import React from "react";
import { CheckCircle2, ShieldCheck, Star } from "lucide-react";
import { LeadStatus, ListingStatus } from "@/types";

export function VerifiedBadge({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 py-0.5 px-2 rounded-full text-[11px] font-bold bg-[#EEF7FF] text-[#FF6E04] border border-orange-200/70 ${className}`}
    >
      <CheckCircle2 className="w-3 h-3 text-[#FF6E04]" />
      <span>AG</span>
      <span className="text-slate-900">Verified</span>
    </span>
  );
}

export function TrustedBadge({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center bg-gradient-to-r from-[#FFF6DE] via-[#FCEAB0] to-[#F9DB7D] text-[#8A6A00] gap-1 py-0.5 px-2.5 rounded-full text-[11px] font-bold border border-[#E5C158] shadow-xs ${className}`}
    >
      <ShieldCheck className="w-3.5 h-3.5 text-[#B8860B]" strokeWidth={2.5} />
      <span>Trusted</span>
    </span>
  );
}

export function StatusBadge({
  status,
  className = "",
}: {
  status: ListingStatus;
  className?: string;
}) {
  const styles: Record<ListingStatus, string> = {
    approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
    pending: "bg-amber-50 text-amber-700 border-amber-200",
    rejected: "bg-red-50 text-red-700 border-red-200",
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold uppercase tracking-wider border ${
        styles[status] || styles.pending
      } ${className}`}
    >
      {status}
    </span>
  );
}

export function LeadStatusBadge({
  status,
  className = "",
}: {
  status: LeadStatus;
  className?: string;
}) {
  const styles: Record<LeadStatus, string> = {
    hot: "bg-red-100 text-red-700 border-red-200",
    warm: "bg-orange-100 text-orange-700 border-orange-200",
    cold: "bg-blue-100 text-blue-700 border-blue-200",
    new: "bg-emerald-100 text-emerald-700 border-emerald-200",
    converted: "bg-purple-100 text-purple-700 border-purple-200",
    lost: "bg-slate-100 text-slate-600 border-slate-200",
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider border ${
        styles[status] || styles.new
      } ${className}`}
    >
      {status}
    </span>
  );
}

export function StarRating({
  rating = 5,
  reviewCount,
  showPill = true,
  className = "",
}: {
  rating?: number;
  reviewCount?: number;
  showPill?: boolean;
  className?: string;
}) {
  const fullStars = Math.floor(rating);

  return (
    <div className={`flex items-center gap-1.5 ${className}`}>
      {showPill && (
        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#3D8727] text-white text-[11px] font-bold">
          {rating.toFixed(1)} <Star className="w-2.5 h-2.5 fill-white text-white" />
        </span>
      )}

      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`w-3.5 h-3.5 ${
              star <= fullStars ? "fill-amber-400 text-amber-400" : "fill-slate-200 text-slate-200"
            }`}
          />
        ))}
      </div>

      {reviewCount !== undefined && (
        <span className="text-xs text-slate-500 font-medium">({reviewCount} Reviews)</span>
      )}
    </div>
  );
}
