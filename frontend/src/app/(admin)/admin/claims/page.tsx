"use client";

import React, { useEffect, useState } from "react";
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
} from "lucide-react";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { useToast } from "@/providers/ToastProvider";
import { catalogService } from "@/services/catalog.service";
import { ClaimRequest } from "@/types";
import { fmtDate } from "@/utils/formatters";
import { Modal } from "@/components/common/Modals";
import WhatsappMessageModal, {
  WhatsappMessageConfirmPayload,
} from "@/components/admin/WhatsappMessageModal";

export default function AdminClaimsPage() {
  const { claims: userClaims, updateClaimStatus } = useClassifieds();
  const { showToast } = useToast();
  const [adminClaims, setAdminClaims] = useState<ClaimRequest[] | null>(null);
  const claims = adminClaims ?? userClaims;

  useEffect(() => {
    let active = true;
    catalogService
      .getAdminClaims({ limit: 100 })
      .then((res) => {
        if (active) setAdminClaims(res.claims);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const [filter, setFilter] = useState("all");
  const [proofClaim, setProofClaim] = useState<ClaimRequest | null>(null);
  const [reasonClaim, setReasonClaim] = useState<ClaimRequest | null>(null);
  const [waClaimState, setWaClaimState] = useState<{
    claim: ClaimRequest;
    actionType: "claim_verify" | "transfer_ownership" | "claim_rejected";
  } | null>(null);

  const filtered = claims.filter((c) => (filter === "all" ? true : c.status === filter));
  const approved = claims.filter((c) => c.status === "approved").length;
  const pending = claims.filter((c) => c.status === "pending").length;
  const rejected = claims.filter((c) => c.status === "rejected").length;

  const handleWaConfirm = async (payload: WhatsappMessageConfirmPayload) => {
    if (!waClaimState) return;
    const { claim, actionType } = waClaimState;
    if (actionType === "transfer_ownership") {
      await updateClaimStatus(claim.id, "approved");
      showToast(`Ownership transferred & notified via WhatsApp`);
    } else if (actionType === "claim_rejected") {
      await updateClaimStatus(claim.id, "rejected");
      showToast(`Claim rejected & notified`, "info");
    } else {
      showToast(
        `2-Step WhatsApp verification dispatched to ${payload.whatsappCountryCode} ${payload.whatsappPhone}`
      );
    }
    setWaClaimState(null);
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { label: "Total Claims", val: claims.length, icon: FileCheck, cls: "bg-orange-50 text-orange-600" },
          { label: "Pending Review", val: pending, icon: Clock, cls: "bg-amber-50 text-amber-600" },
          { label: "Verified & Approved", val: approved, icon: ShieldCheck, cls: "bg-emerald-50 text-emerald-600" },
          { label: "Rejected", val: rejected, icon: XCircle, cls: "bg-red-50 text-red-600" },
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

      {/* Exact AE 7-Column Claims Moderation Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-2xs overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-200 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-base font-bold text-slate-900">
            Business Ownership Claim Requests
          </h1>
          <div className="flex gap-1.5 text-xs">
            {["all", "pending", "approved", "rejected"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFilter(st)}
                className={`px-3 py-1 rounded-lg font-bold capitalize border cursor-pointer ${
                  filter === st
                    ? "bg-orange-500 border-orange-500 text-white"
                    : "bg-gray-50 border-gray-200 text-gray-600"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[920px]">
            <thead>
              <tr className="bg-slate-50 border-b border-gray-200 text-slate-700 font-bold">
                <th className="py-3 px-4">Claimant Details</th>
                <th className="py-3 px-4">Target Listing</th>
                <th className="py-3 px-4">ID / GST Proof</th>
                <th className="py-3 px-4">Claim Reason</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Submitted</th>
                <th className="py-3 px-4">Verification Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((claim) => (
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
                      href={`/${claim.listingSlug}`}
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
                    <button
                      type="button"
                      onClick={() => setProofClaim(claim)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-gray-300 bg-white hover:bg-gray-50 font-semibold cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-orange-500" /> View Proof
                    </button>
                  </td>
                  <td className="py-3.5 px-4 max-w-xs">
                    <p className="line-clamp-2 text-gray-700">{claim.verificationReason}</p>
                    <button
                      type="button"
                      onClick={() => setReasonClaim(claim)}
                      className="text-[11px] font-bold text-blue-600 hover:underline mt-0.5 cursor-pointer"
                    >
                      Read Full Note
                    </button>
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
                        <MessageCircle className="w-3 h-3" /> 2-Step WA Verify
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
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ID / Document Proof Modal */}
      <Modal
        isOpen={Boolean(proofClaim)}
        onClose={() => setProofClaim(null)}
        title={`Verification Document — ${proofClaim?.listingTitle || ""}`}
      >
        {proofClaim && (
          <div className="space-y-3 text-xs text-gray-700">
            <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 p-6 text-center space-y-2">
              {proofClaim.proofDocumentUrl ? (
                <img
                  src={proofClaim.proofDocumentUrl}
                  alt="Proof document"
                  className="max-h-72 mx-auto rounded-lg border"
                />
              ) : (
                <>
                  <FileCheck className="w-10 h-10 text-emerald-600 mx-auto" />
                  <p className="font-bold text-gray-900">GSTIN &amp; Authorized Signatory Document (Demo)</p>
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
        <p className="text-xs text-gray-700 bg-gray-50 p-4 rounded-xl border border-gray-200 leading-relaxed">
          {reasonClaim?.verificationReason}
        </p>
      </Modal>

      {/* WhatsApp Verify / Approve & Transfer / Reject Modal */}
      {waClaimState && (
        <WhatsappMessageModal
          isOpen={Boolean(waClaimState)}
          onClose={() => setWaClaimState(null)}
          actionType={waClaimState.actionType}
          module="business"
          data={{
            id: waClaimState.claim.listingId,
            businessName: waClaimState.claim.listingTitle,
            name: waClaimState.claim.claimantName,
            email: waClaimState.claim.claimantEmail,
            phone: waClaimState.claim.claimantPhone.replace(/^\+91\s*/, ""),
            countryCode: "+91",
            slug: waClaimState.claim.listingSlug,
          }}
          onConfirm={handleWaConfirm}
        />
      )}
    </div>
  );
}
