"use client";

import React from "react";
import { cn } from "@/utils/cn";

/* ─── Exact AE Bordered Table Cell Primitives (from AE business-listings/index.js) ─── */
export function TH_Cell({
  children,
  className = "",
}: {
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <th
      className={cn(
        "border-b border-r border-slate-200 px-3 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-slate-600 bg-slate-50/90 last:border-r-0 select-none whitespace-nowrap",
        className
      )}
    >
      {children}
    </th>
  );
}

export function TD({
  children,
  className = "",
  vAlign = "middle",
  colSpan,
}: {
  children?: React.ReactNode;
  className?: string;
  vAlign?: "top" | "middle";
  colSpan?: number;
}) {
  return (
    <td
      colSpan={colSpan}
      className={cn(
        "border-b border-r border-slate-200/90 px-3 py-3 text-xs text-slate-700 last:border-r-0",
        vAlign === "top" ? "align-top" : "align-middle",
        className
      )}
    >
      {children}
    </td>
  );
}

export function TableCheckbox({
  checked,
  indeterminate,
  onClick,
  ariaLabel = "Select row",
}: {
  checked: boolean;
  indeterminate?: boolean;
  onClick: () => void;
  ariaLabel?: string;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={indeterminate ? "mixed" : checked}
      aria-label={ariaLabel}
      onClick={onClick}
      className={cn(
        "w-4.5 h-4.5 rounded border inline-flex items-center justify-center transition cursor-pointer",
        checked || indeterminate
          ? "bg-orange-500 border-orange-500 text-white shadow-2xs"
          : "bg-white border-slate-300 hover:border-orange-400"
      )}
    >
      {indeterminate ? (
        <span className="w-2 h-0.5 bg-white rounded" />
      ) : checked ? (
        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
      ) : null}
    </button>
  );
}

export function AdminPaginationBar({
  page,
  totalPages,
  totalItems,
  entriesPerPage,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  totalItems: number;
  entriesPerPage: number;
  onPageChange: (nextPage: number) => void;
}) {
  const startEntry = totalItems === 0 ? 0 : (page - 1) * entriesPerPage + 1;
  const endEntry = Math.min(page * entriesPerPage, totalItems);

  const visiblePages: (number | "...")[] =
    totalPages <= 7
      ? Array.from({ length: totalPages }, (_, i) => i + 1)
      : page <= 4
      ? [1, 2, 3, 4, 5, "...", totalPages]
      : page >= totalPages - 3
      ? [1, "...", totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages]
      : [1, "...", page - 1, page, page + 1, "...", totalPages];

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 px-1">
      <span className="text-xs text-slate-500 font-medium">
        Showing <span className="font-bold text-slate-800">{startEntry}</span> to{" "}
        <span className="font-bold text-slate-800">{endEntry}</span> of{" "}
        <span className="font-bold text-slate-800">{totalItems}</span> entries
      </span>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page <= 1}
          className="px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          Previous
        </button>

        {visiblePages.map((p, idx) =>
          p === "..." ? (
            <span key={`dots-${idx}`} className="px-2 text-xs text-slate-400">
              ...
            </span>
          ) : (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              className={cn(
                "w-8 h-8 text-xs font-bold border rounded-lg transition cursor-pointer",
                page === p
                  ? "bg-orange-500 border-orange-500 text-white shadow-xs"
                  : "border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
              )}
            >
              {p}
            </button>
          )
        )}

        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          disabled={page >= totalPages}
          className="px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          Next
        </button>
      </div>
    </div>
  );
}

export function getRoleBadge(role?: string) {
  switch ((role || "user").toLowerCase()) {
    case "admin":
      return { name: "Admin", cls: "bg-purple-50 text-purple-700 border-purple-200" };
    case "editor":
      return { name: "Editor", cls: "bg-blue-50 text-blue-700 border-blue-200" };
    case "agent":
      return { name: "Agent", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" };
    case "bde":
      return { name: "BDE", cls: "bg-amber-50 text-amber-700 border-amber-200" };
    default:
      return { name: "User", cls: "bg-slate-100 text-slate-700 border-slate-200" };
  }
}
