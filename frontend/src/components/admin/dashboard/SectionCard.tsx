"use client";

import React from "react";
import { ACCENT, AccentKey, CARD_BASE } from "./Theme";

export function SectionCard({
  title,
  accent = "orange",
  badge,
  action,
  children,
}: {
  title: string;
  accent?: AccentKey;
  badge?: string | number;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  const c = ACCENT[accent];
  return (
    <div className={CARD_BASE}>
      <div className={`h-0.5 w-full ${c.bar}`} />
      <div className="p-4 lg:p-5">
        <div className="flex items-center justify-between gap-2 mb-3.5">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-stone-800 tracking-tight">{title}</h3>
            {badge !== undefined && (
              <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${c.pill}`}>
                {badge}
              </span>
            )}
          </div>
          {action}
        </div>
        {children}
      </div>
    </div>
  );
}
