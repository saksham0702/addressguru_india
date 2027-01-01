"use client";

import React from "react";

/* ─── Exact AE DashboardOverview 6-Column Pastel Row (includes WhatsApp!) ─── */
export function DashboardOverview({
  totalViews,
  totalCalls,
  totalWhatsapp = 0,
  totalLeads,
  totalReviews,
  websiteVisits,
}: {
  totalViews: number;
  totalCalls: number;
  totalWhatsapp?: number;
  totalLeads: number;
  totalReviews: number;
  websiteVisits: number;
}) {
  const stats = [
    { label: "TOTAL VIEWS", value: totalViews.toLocaleString("en-IN"), bg: "bg-[#FBF0ED]", border: "border-orange-200/60" },
    { label: "TOTAL CALLS", value: totalCalls.toLocaleString("en-IN"), bg: "bg-[#E8F7F4]", border: "border-teal-200/60" },
    { label: "WHATSAPP CLICKS", value: totalWhatsapp.toLocaleString("en-IN"), bg: "bg-[#ECFDF5]", border: "border-emerald-200/60" },
    { label: "TOTAL LEADS", value: totalLeads.toLocaleString("en-IN"), bg: "bg-[#FEF7DE]", border: "border-amber-200/60" },
    { label: "TOTAL REVIEWS", value: totalReviews.toLocaleString("en-IN"), bg: "bg-[#D8E7FC]", border: "border-blue-200/60" },
    { label: "WEBSITE VISITS", value: websiteVisits.toLocaleString("en-IN"), bg: "bg-[#FBE7F4]", border: "border-pink-200/60" },
  ];

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-2xs p-4 lg:p-5">
      <div className="flex items-center justify-between mb-3.5">
        <h2 className="text-xs lg:text-sm font-bold tracking-wider uppercase text-gray-700">
          TOTAL OVERVIEW
        </h2>
        <span className="text-[11px] font-semibold text-gray-400">
          All 4 Modules Combined
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {stats.map((s) => (
          <div
            key={s.label}
            className={`${s.bg} border ${s.border} rounded-xl px-4 py-3.5 flex flex-col justify-between gap-2 transition hover:shadow-xs`}
          >
            <p className="text-[11px] font-bold tracking-wide text-gray-600 uppercase">
              {s.label}
            </p>
            <p className="text-2xl font-black text-gray-900">{s.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
