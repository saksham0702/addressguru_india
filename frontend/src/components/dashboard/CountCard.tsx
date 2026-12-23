"use client";

import React from "react";
import Link from "next/link";

/* ─── Exact AE CountCard Pill Tile (rounded-l-full rounded-r-xs with /assets/count-*.png) ─── */
export function CountCard({
  label,
  count,
  img,
  href,
}: {
  label: string;
  count: number;
  img: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="bg-white rounded-l-full rounded-r-xl border border-gray-200/80 shadow-2xs hover:shadow-md hover:border-orange-300 transition-all px-3.5 py-2.5 flex items-center justify-between gap-3 group"
    >
      <div className="w-11 h-11 rounded-full bg-orange-50/70 flex items-center justify-center shrink-0 p-1.5">
        <img src={img} alt={label} className="w-full h-full object-contain" />
      </div>
      <div className="text-right min-w-0 pr-1">
        <p className="text-xl font-black text-gray-900 group-hover:text-[#FF6E04] transition-colors">
          {count}
        </p>
        <p className="text-[11px] font-semibold text-gray-500 truncate">{label}</p>
      </div>
    </Link>
  );
}
