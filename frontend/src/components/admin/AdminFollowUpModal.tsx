"use client";

import React, { useEffect, useState } from "react";
import { PhoneCall, X, Send, Clock, CheckCircle2, AlertCircle } from "lucide-react";
import { BusinessListing, FollowUpEntry, LeadStatus } from "@/types";
import { useListings } from "@/providers/ListingsProvider";
import { useAdminContext } from "./AdminContext";
import { fmtDate, fmtTime } from "@/utils/formatters";

const LEAD_BADGES: { value: LeadStatus; label: string; activeCls: string }[] = [
  { value: "new", label: "✨ New", activeCls: "bg-sky-600 text-white border-sky-600" },
  { value: "hot", label: "🔥 Hot", activeCls: "bg-red-600 text-white border-red-600" },
  { value: "warm", label: "🌤 Warm", activeCls: "bg-amber-500 text-white border-amber-500" },
  { value: "cold", label: "🧊 Cold", activeCls: "bg-slate-600 text-white border-slate-600" },
  { value: "converted", label: "✅ Won", activeCls: "bg-emerald-600 text-white border-emerald-600" },
];

/* ─── Exact AE FollowUpModal Split-Pane Port (Dynamic Config + Multi-Module) ─── */
export function AdminFollowUpModal({
  listing,
  entityTitle,
  entitySubtitle,
  customFollowUps,
  onCustomSubmit,
  isOpen,
  onClose,
}: {
  listing?: BusinessListing | null;
  entityTitle?: string;
  entitySubtitle?: string;
  customFollowUps?: FollowUpEntry[];
  onCustomSubmit?: (entry: Omit<FollowUpEntry, "id" | "createdAt">) => Promise<void> | void;
  isOpen: boolean;
  onClose: () => void;
}) {
  const { addFollowUp, updateLeadStatus } = useListings();
  const { followupConfigs } = useAdminContext();
  const activeConfigs = followupConfigs.filter((c) => c.isActive);

  const [selectedConfigId, setSelectedConfigId] = useState<string>("");
  const [remark, setRemark] = useState("");
  const [nextDate, setNextDate] = useState("");
  const [nextTime, setNextTime] = useState("");
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (isOpen && activeConfigs.length > 0 && !selectedConfigId) {
      setSelectedConfigId(activeConfigs[0].id);
    }
  }, [isOpen, activeConfigs, selectedConfigId]);

  if (!isOpen || (!listing && !entityTitle)) return null;

  const selectedConfig =
    activeConfigs.find((c) => c.id === selectedConfigId) || activeConfigs[0];
  const history = customFollowUps ?? listing?.followUps ?? [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (selectedConfig?.remarkRequired && !remark.trim()) {
      setErrorMsg("A remark is required for this follow-up outcome.");
      return;
    }

    setSaving(true);
    try {
      const reasonLabel = selectedConfig?.label || "Follow-Up Logged";
      const combinedNote = remark.trim() ? `${reasonLabel} — ${remark.trim()}` : reasonLabel;
      const nextFollowUpDate = nextDate
        ? `${nextDate}${nextTime ? `T${nextTime}` : ""}`
        : undefined;

      if (onCustomSubmit) {
        await onCustomSubmit({
          listingId: listing?.id || "custom",
          note: combinedNote,
          nextFollowUpDate,
          leadStatus: listing?.leadStatus || "warm",
          createdByName: "Admin CRM",
        });
      } else if (listing) {
        await addFollowUp(listing.id, {
          note: combinedNote,
          nextFollowUpDate,
          leadStatus: listing.leadStatus,
          createdByName: "Admin CRM",
        });
      }
      setRemark("");
      setNextDate("");
      setNextTime("");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-3 lg:p-6"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-6xl w-full h-[84vh] flex flex-col shadow-2xl border border-gray-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Exact AE Top CRM Header */}
        <div className="px-5 py-3.5 border-b border-gray-200 bg-gray-50 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
              <PhoneCall className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm lg:text-base font-bold text-gray-900 truncate">
                Follow-Up CRM — {entityTitle || listing?.businessName}
              </h2>
              <p className="text-xs text-gray-500 truncate">
                {entitySubtitle ||
                  `${listing?.contactPersonName || "Owner"} · ${listing?.countryCode || "+91"} ${listing?.mobileNumber} · ${listing?.city}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {listing && (
              <>
                <span className="text-[11px] font-bold uppercase text-gray-500 mr-1">
                  Lead Stage:
                </span>
                {LEAD_BADGES.map((b) => {
                  const active = listing.leadStatus === b.value;
                  return (
                    <button
                      key={b.value}
                      type="button"
                      onClick={() => updateLeadStatus(listing.id, b.value)}
                      className={`px-3 py-1 rounded-full text-xs font-bold border transition cursor-pointer ${
                        active
                          ? b.activeCls
                          : "bg-white text-gray-700 border-gray-300 hover:bg-gray-100"
                      }`}
                    >
                      {b.label}
                    </button>
                  );
                })}
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="ml-2 p-1.5 rounded-lg text-gray-500 hover:bg-gray-200 cursor-pointer"
              aria-label="Close follow up modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Exact AE Split Body: Left 35% Form / Right 65% Interaction History Table */}
        <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
          <form
            onSubmit={handleSubmit}
            className="w-full lg:w-[35%] border-b lg:border-b-0 lg:border-r border-gray-200 p-5 overflow-y-auto space-y-4 bg-white shrink-0"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-700">
                Log Call / Activity
              </h3>
              <span className="text-[10px] text-gray-400">Synced w/ Followup Configs</span>
            </div>

            <div className="space-y-2">
              {activeConfigs.map((cfg) => (
                <label
                  key={cfg.id}
                  className={`flex items-center justify-between gap-2 p-2.5 rounded-lg border text-xs cursor-pointer transition ${
                    selectedConfig?.id === cfg.id
                      ? "bg-orange-50 border-orange-400 text-orange-900 font-semibold"
                      : "bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="radio"
                      name="followup_reason"
                      checked={selectedConfig?.id === cfg.id}
                      onChange={() => {
                        setSelectedConfigId(cfg.id);
                        setErrorMsg("");
                      }}
                      className="accent-[#FF6E04]"
                    />
                    <span>{cfg.label}</span>
                  </div>
                  {cfg.remarkRequired && (
                    <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                      Req
                    </span>
                  )}
                </label>
              ))}
            </div>

            {(!selectedConfig || selectedConfig.hasRemark) && (
              <div>
                <label className="block text-[11px] font-bold text-gray-700 mb-1">
                  Call Remark / Pitch Notes{" "}
                  {selectedConfig?.remarkRequired && <span className="text-red-500">*</span>}
                </label>
                <textarea
                  rows={3}
                  value={remark}
                  onChange={(e) => setRemark(e.target.value)}
                  placeholder={
                    selectedConfig?.remarkPlaceholder ||
                    "Write summary of customer response, quoted plan, or blocker..."
                  }
                  className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 focus:outline-none focus:border-[#FF6E04]"
                />
              </div>
            )}

            {errorMsg && (
              <div className="flex items-center gap-1.5 text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {errorMsg}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-gray-700 mb-1">
                  Next Follow-up Date
                </label>
                <input
                  type="date"
                  value={nextDate}
                  onChange={(e) => setNextDate(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs rounded-lg border border-gray-300 focus:outline-none focus:border-[#FF6E04]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-gray-700 mb-1">
                  Next Time
                </label>
                <input
                  type="time"
                  value={nextTime}
                  onChange={(e) => setNextTime(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs rounded-lg border border-gray-300 focus:outline-none focus:border-[#FF6E04]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 rounded-lg bg-[#FF6E04] hover:bg-orange-600 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-xs transition cursor-pointer disabled:opacity-60"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{saving ? "Logging Activity..." : "Save Follow-Up Note"}</span>
            </button>
          </form>

          {/* RIGHT 65%: Interaction History Rounded Table */}
          <div className="flex-1 p-5 overflow-y-auto bg-slate-50/60">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-700 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-[#FF6E04]" />
                Interaction History ({history.length})
              </h3>
            </div>

            {history.length === 0 ? (
              <div className="bg-white rounded-xl border border-dashed border-gray-300 p-10 text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-gray-300 mx-auto" />
                <p className="text-xs font-semibold text-gray-600">
                  No previous follow-ups recorded yet.
                </p>
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-2xs">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-gray-200 text-gray-600 font-bold">
                      <th className="py-2.5 px-3 w-10">#</th>
                      <th className="py-2.5 px-3">Activity / Remark</th>
                      <th className="py-2.5 px-3">Lead</th>
                      <th className="py-2.5 px-3">Next Date</th>
                      <th className="py-2.5 px-3">Logged By</th>
                      <th className="py-2.5 px-3">Created At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {history.map((entry, idx) => (
                      <tr key={entry.id} className="hover:bg-orange-50/30">
                        <td className="py-2.5 px-3 text-gray-400 font-mono">
                          {history.length - idx}
                        </td>
                        <td className="py-2.5 px-3 text-gray-800 font-medium">
                          {entry.note}
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-gray-100 text-gray-700">
                            {entry.leadStatus || listing?.leadStatus || "warm"}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-blue-700 font-semibold whitespace-nowrap">
                          {entry.nextFollowUpDate ? fmtDate(entry.nextFollowUpDate) : "—"}
                        </td>
                        <td className="py-2.5 px-3 text-gray-600">
                          {entry.createdByName || "Admin"}
                        </td>
                        <td className="py-2.5 px-3 text-gray-500 whitespace-nowrap">
                          {fmtDate(entry.createdAt)} {fmtTime(entry.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
