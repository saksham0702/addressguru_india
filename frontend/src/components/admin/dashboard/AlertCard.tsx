"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ACCENT, AccentKey } from "./Theme";

export function AlertCard({
  title,
  count,
  subtitle,
  href,
  accent = "orange",
}: {
  title: string;
  count: number;
  subtitle: string;
  href: string;
  accent?: AccentKey;
}) {
  const c = ACCENT[accent];
  return (
    <Link
      href={href}
      style={{ borderLeftColor: c.stroke }}
      className="bg-white rounded-xl border border-stone-200 border-l-[3px] p-3.5 hover:shadow-md transition-all flex flex-col justify-between gap-2 group"
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-semibold text-stone-600 group-hover:text-stone-900">
          {title}
        </span>
        <ArrowUpRight className="w-3.5 h-3.5 text-stone-400 group-hover:text-orange-500 transition-colors shrink-0" />
      </div>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-2xl font-black text-stone-900">{count}</span>
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${c.pill}`}>
          {subtitle}
        </span>
      </div>
    </Link>
  );
}
