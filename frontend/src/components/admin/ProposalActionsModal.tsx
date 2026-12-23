"use client";

import React, { useEffect, useState } from "react";
import { X, Send, Briefcase, FileText, FileSpreadsheet, CheckCircle2 } from "lucide-react";
import { BusinessListing } from "@/types";
import { fmtDate } from "@/utils/formatters";
import { useListings } from "@/providers/ListingsProvider";
import { useToast } from "@/providers/ToastProvider";

type ProposalDocType = "portfolio" | "proposal" | "quotation";

const DOC_TABS: { key: ProposalDocType; label: string; icon: React.ComponentType<{ size?: number }> }[] = [
  { key: "portfolio", label: "Send Portfolio", icon: Briefcase },
  { key: "proposal", label: "Send Proposal", icon: FileText },
  { key: "quotation", label: "Send Quotation", icon: FileSpreadsheet },
];

export function ProposalActionsModal({
  listing,
  isOpen,
  onClose,
}: {
  listing: BusinessListing | null;
  isOpen: boolean;
  onClose: () => void;
}) {
  const { updateListing } = useListings();
  const { showToast } = useToast();
  const [activeDoc, setActiveDoc] = useState<ProposalDocType>("portfolio");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!listing || !isOpen) return;
    const owner = listing.contactPersonName || "Business Owner";
    const bName = listing.businessName;

    if (activeDoc === "portfolio") {
      setSubject(`AddressGuru India Corporate Portfolio — Grow ${bName}`);
      setMessage(
        `Dear ${owner},\n\nWarm greetings from AddressGuru India!\n\nAttached is our corporate portfolio showcasing how verified partners in ${listing.city} scale inbound phone & WhatsApp enquiries by 4x.\n\nHappy to schedule a quick 10-minute walkthrough.\n\nWarm Regards,\nAddressGuru India Enterprise Team`
      );
    } else if (activeDoc === "proposal") {
      setSubject(`Growth & Visibility Proposal for ${bName}`);
      setMessage(
        `Dear ${owner},\n\nBased on our audit of ${bName} in ${listing.city}, we recommend activating our Gold Trusted Partner Package (₹4,999/year) or Platinum City Leader Tier (₹9,999/year) to rank on top city category searches.\n\nReply 'YES' or call +91 93897 75269 to go live today.\n\nBest Regards,\nAddressGuru India Growth Desk`
      );
    } else {
      setSubject(`GST Proforma Quotation — AddressGuru India Paid Membership (${bName})`);
      setMessage(
        `Dear ${owner},\n\nPlease find the quotation breakdown for ${bName}:\n• Gold Trusted Partner (1 Year): ₹4,999 + 18% GST\n• Platinum City Leader (1 Year): ₹9,999 + 18% GST\n\nValid for 7 business days. UPI / NEFT / Corporate Card accepted.\n\nRegards,\nBilling & Accounts, AddressGuru India`
      );
    }
  }, [activeDoc, listing, isOpen]);

  if (!isOpen || !listing) return null;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const now = new Date().toISOString();
      const patch =
        activeDoc === "portfolio"
          ? { portfolioSentAt: now }
          : activeDoc === "proposal"
          ? { proposalSentAt: now }
          : { quotationSentAt: now };
      await updateListing(listing.id, patch);
      showToast(
        `${activeDoc.toUpperCase()} dispatched via Email to ${listing.email || listing.contactPersonName}`
      );
      onClose();
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Mail Portfolio / Proposal / Quotation
            </h3>
            <p className="text-xs text-slate-500 truncate max-w-md">
              To: {listing.email || "No email"} · {listing.businessName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-200 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* 3 Document Tabs */}
        <div className="px-5 pt-4 flex flex-wrap gap-2 border-b border-slate-100 pb-3 bg-white">
          {DOC_TABS.map((t) => {
            const Icon = t.icon;
            const active = activeDoc === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setActiveDoc(t.key)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  active
                    ? "bg-orange-500 border-orange-500 text-white shadow-xs"
                    : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                }`}
              >
                <Icon size={14} />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Sent history indicator */}
        {(listing.portfolioSentAt || listing.proposalSentAt || listing.quotationSentAt) && (
          <div className="px-5 py-2 bg-emerald-50 border-b border-emerald-100 flex flex-wrap items-center gap-3 text-[11px] text-emerald-800">
            {listing.portfolioSentAt && (
              <span className="inline-flex items-center gap-1 font-semibold">
                <CheckCircle2 size={12} /> Portfolio sent {fmtDate(listing.portfolioSentAt)}
              </span>
            )}
            {listing.proposalSentAt && (
              <span className="inline-flex items-center gap-1 font-semibold">
                <CheckCircle2 size={12} /> Proposal sent {fmtDate(listing.proposalSentAt)}
              </span>
            )}
            {listing.quotationSentAt && (
              <span className="inline-flex items-center gap-1 font-semibold">
                <CheckCircle2 size={12} /> Quotation sent {fmtDate(listing.quotationSentAt)}
              </span>
            )}
          </div>
        )}

        <form onSubmit={handleSend} className="p-5 space-y-4">
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Email Subject</label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-orange-500"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Email Content</label>
            <textarea
              rows={8}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-orange-500 leading-relaxed"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={sending}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              <Send size={13} />
              {sending ? "Dispatching..." : `Send ${activeDoc.toUpperCase()} Email`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
