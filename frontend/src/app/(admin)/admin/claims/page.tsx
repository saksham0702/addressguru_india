"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Clock,
  FileCheck,
  ExternalLink,
  Eye,
  MessageCircle,
  Search,
} from "lucide-react";
import { useAuth } from "@/providers/AuthProvider";
import { useToast } from "@/providers/ToastProvider";
import { apiClient } from "@/lib/http/apiClient";
import { catalogService } from "@/services/catalog.service";
import { ENV } from "@/config/env";
import { ClaimRequest } from "@/types";
import { fmtDate } from "@/utils/formatters";
import { Modal } from "@/components/common/Modals";
import WhatsappMessageModal, {
  WhatsappMessageConfirmPayload,
} from "@/components/admin/WhatsappMessageModal";

const PAGE_SIZE = 20;

const MODULE_FILTERS = [
  { key: "all", label: "All Modules" },
  { key: "BusinessListing", label: "Business" },
  { key: "Job", label: "Jobs" },
  { key: "PropertyListing", label: "Properties" },
  { key: "MarketplaceListing", label: "Marketplace" },
];

function getModuleKey(model: string): "business" | "jobs" | "property" | "marketplace" {
  const m = String(model || "").toLowerCase();
  if (m.includes("job")) return "jobs";
  if (m.includes("prop")) return "property";
  if (m.includes("market")) return "marketplace";
  return "business";
}

export default function AdminClaimsPage() {
  const { authReady } = useAuth();
  const { showToast } = useToast();
  const [claims, setClaims] = useState<ClaimRequest[]>([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, approved: 0, rejected: 0 });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [moduleFilter, setModuleFilter] = useState("all");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [proofClaim, setProofClaim] = useState<ClaimRequest | null>(null);
  const [proofPreviewUrl, setProofPreviewUrl] = useState<string | null>(null);
  const [proofPreviewType, setProofPreviewType] = useState<"image" | "pdf" | "none">("none");
  const [proofLoading, setProofLoading] = useState(false);

  const [reasonClaim, setReasonClaim] = useState<ClaimRequest | null>(null);
  const [waClaimState, setWaClaimState] = useState<{
    claim: ClaimRequest;
    actionType: "claim_verify" | "transfer_ownership" | "claim_rejected";
  } | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  const loadClaims = useCallback(async () => {
    if (!authReady || !apiClient.hasAuthToken()) return;
    setLoading(true);
    try {
      const res = await catalogService.getAdminClaims({
        page,
        limit: PAGE_SIZE,
        ...(statusFilter !== "all" ? { status: statusFilter } : {}),
        ...(moduleFilter !== "all" ? { listingModel: moduleFilter } : {}),
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
      });
      setClaims(res.claims);
      if (res.statistics) setStats(res.statistics);
      setTotalPages(Math.max(1, res.pagination?.totalPages || 1));
    } catch {
      setClaims([]);
    } finally {
      setLoading(false);
    }
  }, [authReady, page, statusFilter, moduleFilter, debouncedSearch]);

  useEffect(() => {
    loadClaims();
  }, [loadClaims]);

  // Fetch authenticated proof blob when proofClaim opens
  useEffect(() => {
    if (!proofClaim) {
      if (proofPreviewUrl && proofPreviewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(proofPreviewUrl);
      }
      setProofPreviewUrl(null);
      setProofPreviewType("none");
      return;
    }
    const url = proofClaim.proofDocumentUrl || proofClaim.proofDocument;
    if (!url) {
      setProofPreviewType("none");
      return;
    }
    let active = true;
    setProofLoading(true);
    const base = ENV.API_URL.replace(/\/api\/v1\/?$/, "");
    const fullUrl = url.startsWith("http") ? url : `${base}${url}`;
    const token =
      typeof window !== "undefined"
        ? sessionStorage.getItem("impersonationToken") ||
          localStorage.getItem("ag_token") ||
          localStorage.getItem("authToken") ||
          localStorage.getItem("token")
        : null;

    fetch(fullUrl, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: "include",
    })
      .then(async (res) => {
        if (!res.ok) throw new Error("Document not available");
        const ct = res.headers.get("content-type") || "";
        const blob = await res.blob();
        if (!active) return;
        const objUrl = URL.createObjectURL(blob);
        setProofPreviewUrl(objUrl);
        setProofPreviewType(ct.includes("pdf") || url.toLowerCase().endsWith(".pdf") ? "pdf" : "image");
      })
      .catch(() => {
        if (active) setProofPreviewType("none");
      })
      .finally(() => {
        if (active) setProofLoading(false);
      });

    return () => {
      active = false;
    };
  }, [proofClaim]);

  const handleWaConfirm = async (payload: WhatsappMessageConfirmPayload) => {
    if (!waClaimState) return;
    const { claim, actionType } = waClaimState;
    try {
      if (actionType === "transfer_ownership") {
        await catalogService.transferClaimOwnership(
          claim.id,
          payload.whatsappMessage || "Verified and ownership transferred by admin."
        );
        showToast("Claim approved, ownership transferred, and email sent!");
      } else if (actionType === "claim_rejected") {
        await catalogService.updateClaimStatus(
          claim.id,
          "rejected",
          payload.whatsappMessage || "Insufficient verification proof."
        );
        showToast("Claim rejected and claimant notified.", "info");
      } else {
        await catalogService.sendClaimVerificationMessage(
          claim.id,
          payload.whatsappMessage ||
            `2-step verification instructions sent to ${payload.whatsappCountryCode} ${payload.whatsappPhone}`,
          "email"
        );
        showToast("2-step verification instructions recorded & emailed!");
      }
      setWaClaimState(null);
      await loadClaims();
    } catch (err: any) {
      showToast(err?.message || "Action failed", "error");
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { label: "Total Claims", val: stats.total, icon: FileCheck, cls: "bg-orange-50 text-orange-600" },
          { label: "Pending Review", val: stats.pending, icon: Clock, cls: "bg-amber-50 text-amber-600" },
          { label: "Verified & Approved", val: stats.approved, icon: ShieldCheck, cls: "bg-emerald-50 text-emerald-600" },
          { label: "Rejected", val: stats.rejected, icon: XCircle, cls: "bg-red-50 text-red-600" },
        ].map((s) => {
          const Icon = s.icon;
          return (
            <div
              key={s.label}
              className="bg-white border border-gray-200 rounded-xl p-4 flex items-center gap-3.5 shadow-2xs"
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${s.cls}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-gray-500">{s.label}</p>
                <p className="text-xl font-black text-gray-900">{s.val}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Claims Moderation Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-2xs overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-base font-bold text-slate-900">
              Ownership Claim Requests (All 4 Modules)
            </h1>
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search claimant, email, listing..."
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-gray-300 bg-gray-50 focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap gap-1.5">
              {MODULE_FILTERS.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => {
                    setModuleFilter(m.key);
                    setPage(1);
                  }}
                  className={`px-3 py-1 rounded-lg font-bold border cursor-pointer ${
                    moduleFilter === m.key
                      ? "bg-slate-900 border-slate-900 text-white"
                      : "bg-gray-50 border-gray-200 text-gray-600"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="flex gap-1.5">
              {["all", "pending", "approved", "rejected"].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    setStatusFilter(st);
                    setPage(1);
                  }}
                  className={`px-3 py-1 rounded-lg font-bold capitalize border cursor-pointer ${
                    statusFilter === st
                      ? "bg-orange-500 border-orange-500 text-white"
                      : "bg-gray-50 border-gray-200 text-gray-600"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[960px]">
            <thead>
              <tr className="bg-slate-50 border-b border-gray-200 text-slate-700 font-bold">
                <th className="py-3 px-4">Claimant Details</th>
                <th className="py-3 px-4">Target Listing</th>
                <th className="py-3 px-4">ID / Proof</th>
                <th className="py-3 px-4">Claim Reason</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Submitted</th>
                <th className="py-3 px-4">Verification Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={7} className="py-10 text-center text-gray-400">Loading claims...</td></tr>
              ) : claims.length === 0 ? (
                <tr><td colSpan={7} className="py-10 text-center text-gray-400">No claim requests found.</td></tr>
              ) : (
                claims.map((claim) => (
                  <tr key={claim.id} className="hover:bg-orange-50/25">
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-gray-900">{claim.claimantName}</p>
                      <p className="text-[11px] text-gray-500">{claim.claimantEmail}</p>
                      <p className="text-[11px] text-emerald-700 font-semibold">
                        {claim.claimantPhone}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <Link
                        href={claim.listingPublicPath || `/${claim.listingSlug}`}
                        target="_blank"
                        className="font-bold text-blue-700 hover:underline inline-flex items-center gap-1"
                      >
                        <span>{claim.listingTitle}</span>
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                      <p className="text-[10px] text-gray-400 uppercase font-bold mt-0.5">
                        {claim.listingModel}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      {claim.proofDocumentUrl ? (
                        <button
                          type="button"
                          onClick={() => setProofClaim(claim)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-gray-300 bg-white hover:bg-gray-50 font-semibold cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 text-orange-500" /> View Proof
                        </button>
                      ) : (
                        <span className="text-gray-400 text-[11px]">No file (Legacy)</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 max-w-xs">
                      <p className="line-clamp-2 text-gray-700">{claim.verificationReason || "—"}</p>
                      {claim.verificationReason && (
                        <button
                          type="button"
                          onClick={() => setReasonClaim(claim)}
                          className="text-[11px] font-bold text-blue-600 hover:underline mt-0.5 cursor-pointer"
                        >
                          Read Full Note
                        </button>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          claim.status === "approved"
                            ? "bg-emerald-100 text-emerald-800"
                            : claim.status === "rejected"
                              ? "bg-red-100 text-red-700"
                              : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {claim.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-gray-500 whitespace-nowrap">
                      {fmtDate(claim.createdAt)}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setWaClaimState({ claim, actionType: "claim_verify" })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-emerald-300 bg-emerald-50 text-emerald-700 text-[11px] font-bold cursor-pointer"
                        >
                          <MessageCircle className="w-3 h-3" /> 2-Step Verify
                        </button>

                        {claim.status !== "approved" && (
                          <button
                            type="button"
                            onClick={() =>
                              setWaClaimState({ claim, actionType: "transfer_ownership" })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                          >
                            <CheckCircle2 className="w-3 h-3" /> Approve &amp; Transfer
                          </button>
                        )}
                        {claim.status !== "rejected" && (
                          <button
                            type="button"
                            onClick={() =>
                              setWaClaimState({ claim, actionType: "claim_rejected" })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-red-600 text-white text-[11px] font-bold cursor-pointer"
                          >
                            <XCircle className="w-3 h-3" /> Reject
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="px-5 py-3 border-t border-gray-200 flex items-center justify-between text-xs text-gray-600">
            <span>Page {page} of {totalPages}</span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1 rounded border border-gray-300 bg-white disabled:opacity-40 cursor-pointer"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1 rounded border border-gray-300 bg-white disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ID / Document Proof Modal */}
      <Modal
        isOpen={Boolean(proofClaim)}
        onClose={() => setProofClaim(null)}
        title={`Verification Document — ${proofClaim?.listingTitle || ""}`}
      >
        {proofClaim && (
          <div className="space-y-3 text-xs text-gray-700">
            <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 p-4 text-center space-y-2">
              {proofLoading ? (
                <p className="text-gray-400 py-6">Loading secure proof document...</p>
              ) : proofPreviewType === "image" && proofPreviewUrl ? (
                <img
                  src={proofPreviewUrl}
                  alt="Proof document"
                  className="max-h-80 mx-auto rounded-lg border"
                />
              ) : proofPreviewType === "pdf" && proofPreviewUrl ? (
                <a
                  href={proofPreviewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-orange-600 text-white font-bold rounded-lg"
                >
                  <FileCheck className="w-4 h-4" /> Open PDF Proof Document
                </a>
              ) : (
                <>
                  <FileCheck className="w-10 h-10 text-gray-400 mx-auto" />
                  <p className="font-bold text-gray-700">Proof file unavailable</p>
                  <p className="text-gray-500">Submitted by {proofClaim.claimantName}</p>
                </>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Reason Modal */}
      <Modal
        isOpen={Boolean(reasonClaim)}
        onClose={() => setReasonClaim(null)}
        title={`Claim Justification — ${reasonClaim?.claimantName || ""}`}
      >
        <div className="space-y-3 text-xs text-gray-700">
          <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 leading-relaxed whitespace-pre-line">
            {reasonClaim?.verificationReason || "—"}
          </div>
          {reasonClaim?.adminNote && (
            <div className="bg-orange-50/70 p-3 rounded-xl border border-orange-200 whitespace-pre-line">
              <p className="font-bold text-orange-800 mb-1">Admin Verification Log:</p>
              <p className="text-orange-900">{reasonClaim.adminNote}</p>
            </div>
          )}
        </div>
      </Modal>

      {/* Verify / Approve & Transfer / Reject Modal */}
      {waClaimState && (
        <WhatsappMessageModal
          isOpen={Boolean(waClaimState)}
          onClose={() => setWaClaimState(null)}
          actionType={waClaimState.actionType}
          module={getModuleKey(waClaimState.claim.listingModel)}
          data={{
            id: waClaimState.claim.listingId,
            businessName: waClaimState.claim.listingTitle,
            name: waClaimState.claim.claimantName,
            email: waClaimState.claim.claimantEmail,
            phone: waClaimState.claim.claimantPhone.replace(/^\+\d+\s*/, ""),
            countryCode: waClaimState.claim.countryCode || "+91",
            slug: waClaimState.claim.listingSlug,
          }}
          onConfirm={handleWaConfirm}
        />
      )}
    </div>
  );
}
