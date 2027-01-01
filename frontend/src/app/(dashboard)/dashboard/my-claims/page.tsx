"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ShieldCheck, ExternalLink, FileText, Clock, CheckCircle2, XCircle } from "lucide-react";
import { catalogService } from "@/services/catalog.service";
import { useAuth } from "@/providers/AuthProvider";
import { useToast } from "@/providers/ToastProvider";
import { fmtDate } from "@/utils/formatters";
import { ENV } from "@/config/env";
import type { ClaimRequest } from "@/types";

const PAGE_SIZE = 20;

export default function MyClaimsPage() {
  const { authReady, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const [claims, setClaims] = useState<ClaimRequest[]>([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, approved: 0, rejected: 0 });
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const loadClaims = useCallback(async () => {
    if (!authReady || !isAuthenticated) return;
    setLoading(true);
    try {
      const res = await catalogService.getMyClaims({
        page,
        limit: PAGE_SIZE,
        ...(statusFilter !== "all" ? { status: statusFilter } : {}),
      });
      setClaims(res.claims);
      setStats(res.statistics);
      setTotalPages(Math.max(1, res.pagination.totalPages || 1));
    } catch {
      setClaims([]);
    } finally {
      setLoading(false);
    }
  }, [authReady, isAuthenticated, page, statusFilter]);

  useEffect(() => {
    loadClaims();
  }, [loadClaims]);

  const handleOpenProof = async (proofUrl?: string) => {
    if (!proofUrl) return;
    try {
      const base = ENV.API_URL.replace(/\/api\/v1\/?$/, "");
      const fullUrl = proofUrl.startsWith("http") ? proofUrl : `${base}${proofUrl}`;
      const token =
        typeof window !== "undefined"
          ? sessionStorage.getItem("impersonationToken") ||
            localStorage.getItem("ag_token") ||
            localStorage.getItem("authToken") ||
            localStorage.getItem("token")
          : null;
      const res = await fetch(fullUrl, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        credentials: "include",
      });
      if (!res.ok) throw new Error("Unable to load proof document");
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      window.open(objUrl, "_blank", "noopener");
    } catch (err: any) {
      showToast(err?.message || "Failed to open proof document", "error");
    }
  };

  const formatModule = (model: string) => {
    const m = String(model || "").toLowerCase();
    if (m.includes("prop")) return "Property";
    if (m.includes("market")) return "Marketplace";
    if (m.includes("job")) return "Job";
    return "Business";
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#FF6E04]" />
          My Ownership Claims
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Track ownership claims across Business, Property, Marketplace, and Job listings. Once approved by admin, the listing transfers to your dashboard.
        </p>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { key: "all", label: "Total Claims", val: stats.total, icon: ShieldCheck, cls: "text-slate-700 bg-slate-50" },
          { key: "pending", label: "Pending Review", val: stats.pending, icon: Clock, cls: "text-amber-700 bg-amber-50" },
          { key: "approved", label: "Approved", val: stats.approved, icon: CheckCircle2, cls: "text-emerald-700 bg-emerald-50" },
          { key: "rejected", label: "Rejected", val: stats.rejected, icon: XCircle, cls: "text-red-700 bg-red-50" },
        ].map((card) => {
          const Icon = card.icon;
          const active = statusFilter === card.key;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => {
                setStatusFilter(card.key);
                setPage(1);
              }}
              className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                active ? "border-[#FF6E04] bg-orange-50/40" : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-500">{card.label}</span>
                <span className={`w-7 h-7 rounded-lg flex items-center justify-center ${card.cls}`}>
                  <Icon className="w-3.5 h-3.5" />
                </span>
              </div>
              <p className="text-xl font-black text-slate-900 mt-1">{card.val}</p>
            </button>
          );
        })}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[720px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Listing</th>
                <th className="py-3 px-4">Module</th>
                <th className="py-3 px-4">Verification Note</th>
                <th className="py-3 px-4">Proof</th>
                <th className="py-3 px-4">Admin Note</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={7} className="py-10 text-center text-slate-400">Loading your claims...</td></tr>
              ) : claims.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    No claims found. Click &ldquo;Claim&rdquo; on any unclaimed Business, Property, Marketplace, or Job listing to verify ownership.
                  </td>
                </tr>
              ) : (
                claims.map((c) => (
                  <tr key={c.id} className="hover:bg-orange-50/20">
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap">{fmtDate(c.createdAt)}</td>
                    <td className="py-3 px-4 max-w-[200px]">
                      <Link
                        href={c.listingPublicPath || `/${c.listingSlug}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 font-bold text-blue-600 hover:underline truncate"
                      >
                        {c.listingTitle} <ExternalLink className="w-3 h-3 shrink-0" />
                      </Link>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold">
                        {formatModule(c.listingModel)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600 max-w-xs truncate">{c.verificationReason || "—"}</td>
                    <td className="py-3 px-4">
                      {c.proofDocumentUrl ? (
                        <button
                          type="button"
                          onClick={() => handleOpenProof(c.proofDocumentUrl)}
                          className="inline-flex items-center gap-1 text-blue-600 hover:underline font-semibold cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" /> View
                        </button>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-600 max-w-xs truncate">{c.adminNote || "—"}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          c.status === "approved"
                            ? "bg-emerald-100 text-emerald-800"
                            : c.status === "rejected"
                              ? "bg-red-100 text-red-700"
                              : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {c.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
            <span>Page {page} of {totalPages}</span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1 rounded border border-slate-300 bg-white disabled:opacity-40 cursor-pointer"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1 rounded border border-slate-300 bg-white disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
