"use client";

import React from "react";
import Link from "next/link";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { fmtDate, daysAgo } from "@/utils/formatters";
import { MessageSquare, ExternalLink, Phone } from "lucide-react";

export default function MyEngagementsPage() {
  const { enquiries } = useClassifieds();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-black text-slate-900">Enquiries &amp; Buyer Engagements</h1>
        <p className="text-xs text-slate-500 mt-1">
          Every inquiry submitted on your business profiles, properties, marketplace items, and job ads.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {enquiries.map((item) => (
          <div key={item.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-2xs">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="px-2 py-0.5 rounded bg-orange-50 text-[#FF6E04] text-[10px] font-bold uppercase">
                  {item.listingType}
                </span>
                <h2 className="text-sm font-bold text-slate-900 mt-1">{item.listingTitle}</h2>
              </div>
              <span className="text-[11px] text-slate-400">{daysAgo(item.createdAt)}</span>
            </div>

            <p className="text-xs text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100">
              {item.message}
            </p>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1 border-t border-slate-100">
              <div className="flex items-center gap-3 text-slate-700">
                <span className="font-semibold">{item.senderName}</span>
                <span className="font-mono text-[11px] text-emerald-700 flex items-center gap-1">
                  <Phone size={12} /> {item.senderPhone}
                </span>
              </div>

              {item.listingSlug && (
                <Link
                  href={
                    item.listingType === "business"
                      ? `/${item.listingSlug}`
                      : item.listingType === "property"
                      ? `/properties/${item.listingSlug}`
                      : item.listingType === "marketplace"
                      ? `/marketplace/${item.listingSlug}`
                      : `/jobs/${item.listingSlug}`
                  }
                  target="_blank"
                  className="text-[11px] font-bold text-[#FF6E04] flex items-center gap-1 hover:underline"
                >
                  <ExternalLink size={12} /> Open Page
                </Link>
              )}
            </div>
            <p className="text-[10px] text-slate-400 flex items-center gap-1">
              <MessageSquare size={10} /> Received {fmtDate(item.createdAt)}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
