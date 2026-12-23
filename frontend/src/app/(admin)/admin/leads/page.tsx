"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Download,
  Search,
  ExternalLink,
  Sparkles,
  Eye,
  PhoneCall,
  MessageCircle,
  Lock,
  CheckCircle2,
} from "lucide-react";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { useListings } from "@/providers/ListingsProvider";
import { useToast } from "@/providers/ToastProvider";
import { catalogService } from "@/services/catalog.service";
import { adminController } from "@/controllers/admin.controller";
import { Enquiry } from "@/types";
import { fmtDate } from "@/utils/formatters";
import { Modal } from "@/components/common/Modals";
import WhatsappMessageModal from "@/components/admin/WhatsappMessageModal";

const TAB_CONFIG = [
  { key: "all", label: "All Enquiries" },
  { key: "business", label: "Business Listings" },
  { key: "property", label: "Properties" },
  { key: "job", label: "Jobs" },
  { key: "marketplace", label: "Marketplace" },
];

export default function AdminLeadsPage() {
  const { enquiries: userEnquiries } = useClassifieds();
  const { listings } = useListings();
  const { showToast } = useToast();
  const [adminEnquiries, setAdminEnquiries] = useState<Enquiry[] | null>(null);
  const enquiries = adminEnquiries ?? userEnquiries;

  useEffect(() => {
    let active = true;
    catalogService
      .getAdminEnquiries({ limit: 100 })
      .then((res) => {
        if (active) setAdminEnquiries(res.enquiries);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [viewLead, setViewLead] = useState<Enquiry | null>(null);
  const [waLead, setWaLead] = useState<Enquiry | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enquiries.filter((e) => {
      if (tab !== "all" && e.listingType !== tab) return false;
      if (q) {
        return (
          e.senderName.toLowerCase().includes(q) ||
          e.senderPhone.toLowerCase().includes(q) ||
          e.listingTitle.toLowerCase().includes(q) ||
          e.message.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [enquiries, tab, search]);

  const targetHref = (e: Enquiry) => {
    if (!e.listingSlug) return "/";
    if (e.listingType === "property") return `/properties/${e.listingSlug}`;
    if (e.listingType === "marketplace") return `/marketplace/${e.listingSlug}`;
    if (e.listingType === "job") return `/jobs/${e.listingSlug}`;
    return `/${e.listingSlug}`;
  };

  const getMatchedBusiness = (lead: Enquiry) =>
    listings.find((l) => l.id === lead.listingId || l.slug === lead.listingSlug);

  return (
    <div className="bg-slate-50 rounded-xl border border-gray-200 p-4 lg:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Leads &amp; Customer Enquiries</h1>
          <p className="text-xs text-slate-500">
            Track buyer inquiries across Business Profiles, Real Estate, Marketplace &amp; Jobs
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            adminController.exportLeadsCsv(filtered, "addressguru-india-leads.csv");
            showToast(`Exported ${filtered.length} lead(s) to CSV`);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" /> Export CSV ({filtered.length})
        </button>
      </div>

      {/* Exact AE TAB_CONFIG w/ Gradient Orange Active Pill */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white p-3 rounded-xl border border-gray-200">
        <div className="flex flex-wrap gap-2">
          {TAB_CONFIG.map((t) => {
            const count =
              t.key === "all"
                ? enquiries.length
                : enquiries.filter((e) => e.listingType === t.key).length;
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                  active
                    ? "bg-gradient-to-r from-orange-500 to-orange-600 text-white shadow-xs"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                <span>{t.label}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                    active ? "bg-white/25 text-white" : "bg-white text-gray-700"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer, phone or target..."
            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-gray-300 bg-gray-50 focus:outline-none focus:border-[#FF6E04]"
          />
        </div>
      </div>

      {/* Exact AE Gradient-Orange thead Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto shadow-2xs">
        <table className="w-full text-left text-xs border-collapse min-w-[850px]">
          <thead>
            <tr className="bg-gradient-to-r from-orange-500 to-orange-600 text-white font-bold">
              <th className="py-3 px-4">#</th>
              <th className="py-3 px-4">Listing / Target</th>
              <th className="py-3 px-4">Customer / Lead</th>
              <th className="py-3 px-4">Customer Contact</th>
              <th className="py-3 px-4">Message</th>
              <th className="py-3 px-4">Status &amp; Date</th>
              <th className="py-3 px-4">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {filtered.map((lead, i) => (
              <tr key={lead.id} className="hover:bg-orange-50/30">
                <td className="py-3 px-4 font-mono text-gray-400">
                  {String(i + 1).padStart(2, "0")}
                </td>
                <td className="py-3 px-4">
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                    <Link
                      href={targetHref(lead)}
                      target="_blank"
                      className="font-bold text-blue-700 hover:text-orange-600 hover:underline inline-flex items-center gap-1"
                    >
                      <span>{lead.listingTitle}</span>
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  </div>
                  <span className="inline-block mt-1 px-2 py-0.5 rounded bg-orange-50 text-orange-700 text-[10px] font-bold uppercase">
                    {lead.listingType}
                  </span>
                </td>
                <td className="py-3 px-4">
                  <p className="font-bold text-gray-900">{lead.senderName}</p>
                  <p className="text-[11px] text-gray-500">{lead.senderEmail}</p>
                </td>
                <td className="py-3 px-4 whitespace-nowrap">
                  <a
                    href={`tel:${lead.senderPhone}`}
                    className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline"
                  >
                    <PhoneCall className="w-3 h-3" /> {lead.senderPhone}
                  </a>
                </td>
                <td className="py-3 px-4 max-w-xs text-gray-700 line-clamp-2">
                  {lead.message}
                </td>
                <td className="py-3 px-4 whitespace-nowrap">
                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold uppercase">
                    {lead.status}
                  </span>
                  <p className="text-[11px] text-gray-400 mt-1">{fmtDate(lead.createdAt)}</p>
                </td>
                <td className="py-3 px-4">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setViewLead(lead)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 font-semibold cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" /> View
                    </button>
                    <button
                      type="button"
                      onClick={() => setWaLead(lead)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-bold cursor-pointer"
                      title="Send WhatsApp Lead Alert to Business Owner"
                    >
                      <MessageCircle className="w-3.5 h-3.5" /> Alert
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Lead Details Modal with Plan Visibility Check */}
      <Modal
        isOpen={Boolean(viewLead)}
        onClose={() => setViewLead(null)}
        title={`Lead Details — ${viewLead?.senderName || ""}`}
      >
        {viewLead && (
          <div className="space-y-3.5 text-xs text-gray-700">
            <div className="bg-orange-50/70 border border-orange-200 rounded-xl p-3.5 space-y-1">
              <p className="font-bold text-gray-900">Target: {viewLead.listingTitle}</p>
              <p>Customer: {viewLead.senderName} ({viewLead.senderPhone})</p>
              <p>Email: {viewLead.senderEmail}</p>
              <div className="pt-1">
                {getMatchedBusiness(viewLead)?.plan?.price ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Paid Plan Owner — Full contact unlocked in dashboard
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700">
                    <Lock className="w-3.5 h-3.5" /> Free Plan Owner — Pitch upgrade to unlock direct lead contacts
                  </span>
                )}
              </div>
            </div>
            <p className="leading-relaxed bg-gray-50 p-3.5 rounded-xl border border-gray-200">
              {viewLead.message}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const current = viewLead;
                  setViewLead(null);
                  setWaLead(current);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
              >
                <MessageCircle className="w-3.5 h-3.5" /> Send WhatsApp Lead Alert to Business
              </button>
            </div>
          </div>
        )}
      </Modal>

      {waLead && (
        <WhatsappMessageModal
          isOpen={Boolean(waLead)}
          onClose={() => setWaLead(null)}
          actionType="lead_notification"
          module={waLead.listingType === "job" ? "jobs" : waLead.listingType}
          data={{
            id: waLead.listingId,
            businessName: waLead.listingTitle,
            name: getMatchedBusiness(waLead)?.contactPersonName || "Business Owner",
            phone: getMatchedBusiness(waLead)?.mobileNumber || waLead.senderPhone,
            countryCode: "+91",
            slug: waLead.listingSlug,
            leadName: waLead.senderName,
            leadPhone: waLead.senderPhone,
            leadMessage: waLead.message,
          }}
          onConfirm={async () => {
            showToast(`WhatsApp Lead Alert sent for ${waLead.listingTitle}`);
            setWaLead(null);
          }}
        />
      )}
    </div>
  );
}
