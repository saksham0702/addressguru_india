"use client";

import React from "react";

export function TrendChip({ value, positive = true }: { value: string; positive?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[11px] font-bold border ${
        positive
          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
          : "bg-red-50 text-red-700 border-red-200"
      }`}
    >
      {positive ? "↑" : "↓"} {value}
    </span>
  );
}
