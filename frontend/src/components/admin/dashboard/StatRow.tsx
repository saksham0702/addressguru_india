"use client";

import React from "react";
import { ACCENT, AccentKey } from "./Theme";

export function StatRow({
  label,
  value,
  accent = "stone",
  sub,
}: {
  label: string;
  value: string | number;
  accent?: AccentKey;
  sub?: string;
}) {
  const c = ACCENT[accent];
  return (
    <div className="flex items-center justify-between py-2 border-b border-stone-100 last:border-b-0 text-xs">
      <span className="text-stone-600 font-medium">{label}</span>
      <div className="flex items-center gap-2">
        {sub && <span className="text-[11px] text-stone-400">{sub}</span>}
        <span className={`px-2.5 py-0.5 rounded-full font-bold border text-[11px] ${c.pill}`}>
          {value}
        </span>
      </div>
    </div>
  );
}
