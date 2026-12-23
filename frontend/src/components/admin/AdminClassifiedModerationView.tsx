"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  MapPin,
  PhoneCall,
  Mail,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Trash2,
  ExternalLink,
  RotateCw,
} from "lucide-react";
import { ListingStatus } from "@/types";
import { adminController } from "@/controllers/admin.controller";
import { fmtDate, fmtTime } from "@/utils/formatters";
import { ConfirmModal } from "@/components/common/Modals";
import { AdminRejectModal } from "./AdminRejectModal";

export interface ClassifiedAdminItem {
  id: string;
  title: string;
  slug: string;
  publicUrl: string;
  subTitle: string;
  priceLabel: string;
  city: string;
  locality?: string;
  contactName: string;
  countryCode: string;
  phone: string;
  email: string;
  views: number;
  status: ListingStatus;
  thumb?: string;
  createdAt: string;
  updatedAt: string;
}

/* ─── Shared AE Moderation Table for Property, Marketplace & Job Listings ─── */
export function AdminClassifiedModerationView({
  pageTitle,
  items,
  onUpdateStatus,
  onDelete,
}: {
  pageTitle: string;
  items: ClassifiedAdminItem[];
  onUpdateStatus: (id: string, status: ListingStatus) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [perPage, setPerPage] = useState(25);
  const [page, setPage] = useState(1);

  const [rejectTarget, setRejectTarget] = useState<ClassifiedAdminItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ClassifiedAdminItem | null>(null);

  const counts = useMemo(
    () => ({
      all: items.length,
      pending: items.filter((i) => i.status === "pending").length,
      approved: items.filter((i) => i.status === "approved").length,
      rejected: items.filter((i) => i.status === "rejected").length,
    }),
    [items]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (q) {
        const hit =
          item.title.toLowerCase().includes(q) ||
          item.city.toLowerCase().includes(q) ||
          item.subTitle.toLowerCase().includes(q) ||
          item.contactName.toLowerCase().includes(q) ||
          item.phone.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [items, statusFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * perPage, safePage * perPage);

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-2xs overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-gray-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h1 className="text-lg font-bold text-slate-900">{pageTitle}</h1>
          <span className="px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-700 border border-orange-200 text-xs font-bold">
            {filtered.length} total
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {[
            { key: "all", label: `All (${counts.all})`, active: "bg-slate-800 text-white border-slate-800" },
            { key: "pending", label: `Pending (${counts.pending})`, active: "bg-amber-500 text-white border-amber-500" },
            { key: "approved", label: `Approved (${counts.approved})`, active: "bg-emerald-600 text-white border-emerald-600" },
            { key: "rejected", label: `Rejected (${counts.rejected})`, active: "bg-red-600 text-white border-red-600" },
          ].map((b) => (
            <button
              key={b.key}
              type="button"
              onClick={() => {
                setStatusFilter(b.key);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg font-bold border cursor-pointer transition ${
                statusFilter === b.key
                  ? b.active
                  : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100"
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>
      </div>

      {/* Toolbar */}
      <div className="px-5 py-3 bg-slate-50/70 border-b border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-1.5 text-gray-600">
            <span>Show</span>
            <select
              value={perPage}
              onChange={(e) => {
                setPerPage(Number(e.target.value));
                setPage(1);
              }}
              className="px-2 py-1 rounded border border-gray-300 bg-white font-semibold"
            >
              {[10, 25, 50, 100].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
            <span>entries</span>
          </label>
          <button
            type="button"
            onClick={() => {
              setStatusFilter("all");
              setSearch("");
              setPage(1);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-gray-300 bg-white hover:bg-gray-100 text-gray-700 font-semibold cursor-pointer"
          >
            <RotateCw className="w-3 h-3" /> Clear Filters
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-gray-600 font-medium">Search:</span>
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Title, city, phone..."
            className="px-3 py-1.5 rounded-lg border border-gray-300 bg-white focus:outline-none focus:border-[#FF6E04] w-64"
          />
        </div>
      </div>

      {/* Dense AE Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse min-w-[920px]">
          <thead>
            <tr className="bg-slate-50 border-b-2 border-slate-200 text-slate-700 font-bold">
              <th className="py-3 px-4">Listing &amp; Contact Details</th>
              <th className="py-3 px-4">Value / Salary</th>
              <th className="py-3 px-4">City / Locality</th>
              <th className="py-3 px-4">Moderation Status</th>
              <th className="py-3 px-4">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-200">
            {paginated.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-gray-500">
                  No records match your filters.
                </td>
              </tr>
            ) : (
              paginated.map((row, idx) => {
                const rowNum = String((safePage - 1) * perPage + idx + 1).padStart(2, "0");
                const genuineUpdated = adminController.hasGenuineUpdate(
                  row.createdAt,
                  row.updatedAt
                );
                const waDigits = `${row.countryCode}${row.phone}`.replace(/[^0-9]/g, "");

                return (
                  <tr key={row.id} className="hover:bg-orange-50/25 align-top">
                    <td className="py-3.5 px-4 space-y-1.5 max-w-[380px]">
                      <div className="flex items-start gap-3">
                        {row.thumb && (
                          <img
                            src={row.thumb}
                            alt={row.title}
                            className="w-12 h-12 rounded-lg object-cover border border-gray-200 shrink-0"
                          />
                        )}
                        <div className="min-w-0">
                          <Link
                            href={row.publicUrl}
                            target="_blank"
                            className="font-bold text-blue-700 hover:text-[#FF6E04] hover:underline inline-flex items-center gap-1 text-[13px]"
                          >
                            <span>
                              ({rowNum}) {row.title}
                            </span>
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </Link>
                          <p className="text-[11px] text-gray-500 mt-0.5">
                            {row.subTitle} · {row.views} views
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-gray-600 pt-0.5">
                        <span className="font-semibold text-gray-800">{row.contactName}</span>
                        <a
                          href={`tel:${row.countryCode}${row.phone}`}
                          className="inline-flex items-center gap-1 text-emerald-700 font-semibold"
                        >
                          <PhoneCall className="w-3 h-3" /> {row.countryCode} {row.phone}
                        </a>
                        {row.email && (
                          <span className="inline-flex items-center gap-1 text-gray-500">
                            <Mail className="w-3 h-3" /> {row.email}
                          </span>
                        )}
                      </div>

                      <div className="text-[11px] text-gray-400">
                        Created: {fmtDate(row.createdAt)} {fmtTime(row.createdAt)}
                        {genuineUpdated && (
                          <span className="text-emerald-700 ml-2 font-medium">
                            · Updated: {fmtDate(row.updatedAt)}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap font-extrabold text-[#FF6E04]">
                      {row.priceLabel}
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex items-start gap-1">
                        <MapPin className="w-3.5 h-3.5 text-orange-500 shrink-0 mt-0.5" />
                        <div>
                          <p className="font-bold text-gray-900">{row.city}</p>
                          {row.locality && (
                            <p className="text-[11px] text-gray-500">{row.locality}</p>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase ${
                          row.status === "approved"
                            ? "bg-emerald-100 text-emerald-800"
                            : row.status === "rejected"
                            ? "bg-red-100 text-red-700"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {row.status}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex flex-col gap-1.5 min-w-[110px]">
                        {row.status !== "approved" && (
                          <button
                            type="button"
                            onClick={() => onUpdateStatus(row.id, "approved")}
                            className="inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
                          >
                            <CheckCircle2 className="w-3 h-3" /> Approve
                          </button>
                        )}
                        {row.status !== "rejected" && (
                          <button
                            type="button"
                            onClick={() => setRejectTarget(row)}
                            className="inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold cursor-pointer"
                          >
                            <XCircle className="w-3 h-3" /> Reject
                          </button>
                        )}
                        {row.status === "approved" && (
                          <button
                            type="button"
                            onClick={() => onUpdateStatus(row.id, "pending")}
                            className="inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-bold cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" /> Unapprove
                          </button>
                        )}
                        {waDigits && (
                          <a
                            href={`https://wa.me/${waDigits}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center px-2.5 py-1 rounded bg-[#25D366] hover:bg-[#1ebe5d] text-white text-[11px] font-bold"
                          >
                            WhatsApp
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(row)}
                          className="inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded border border-red-300 text-red-600 hover:bg-red-50 text-[11px] font-bold cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="px-5 py-3.5 border-t border-gray-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <span className="text-gray-600">
          Showing <strong>{filtered.length === 0 ? 0 : (safePage - 1) * perPage + 1}</strong> to{" "}
          <strong>{Math.min(safePage * perPage, filtered.length)}</strong> of{" "}
          <strong>{filtered.length}</strong> entries
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={safePage === 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-3 py-1 rounded border border-gray-300 bg-white disabled:opacity-40 cursor-pointer font-semibold"
          >
            Previous
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPage(p)}
              className={`w-7 h-7 rounded border font-bold cursor-pointer ${
                safePage === p
                  ? "bg-orange-500 border-orange-500 text-white"
                  : "bg-white border-gray-300 text-gray-700"
              }`}
            >
              {p}
            </button>
          ))}
          <button
            type="button"
            disabled={safePage === totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="px-3 py-1 rounded border border-gray-300 bg-white disabled:opacity-40 cursor-pointer font-semibold"
          >
            Next
          </button>
        </div>
      </div>

      <AdminRejectModal
        isOpen={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title={rejectTarget?.title || ""}
        onConfirm={async () => {
          if (rejectTarget) {
            await onUpdateStatus(rejectTarget.id, "rejected");
            setRejectTarget(null);
          }
        }}
      />

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await onDelete(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
        title="Delete Listing?"
        message={`Permanently delete "${deleteTarget?.title}"?`}
        confirmText="Delete"
        danger
      />
    </div>
  );
}
