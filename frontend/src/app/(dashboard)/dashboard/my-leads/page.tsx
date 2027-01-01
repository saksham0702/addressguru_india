"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Search, Phone, Download, Lock, ExternalLink } from "lucide-react";
import { catalogService } from "@/services/catalog.service";
import { adminController } from "@/controllers/admin.controller";
import { useAuth } from "@/providers/AuthProvider";
import { fmtDate, daysAgo } from "@/utils/formatters";
import { useToast } from "@/providers/ToastProvider";
import type { Enquiry } from "@/types";

const PAGE_SIZE = 20;

const MODULE_TABS = [
  { key: "all", label: "All" },
  { key: "business", label: "Business" },
  { key: "property", label: "Properties" },
  { key: "marketplace", label: "Marketplace" },
  { key: "job", label: "Jobs" },
] as const;

const GENERAL_STATUSES = [
  "new",
  "interested",
  "converted",
  "not_interested",
  "by_mistake",
  "wrong_information",
  "fake",
];

const JOB_STATUSES = ["pending", "reviewing", "shortlisted", "interview", "offered", "hired", "rejected"];

export default function MyLeadsPage() {
  const { authReady, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const [leads, setLeads] = useState<Enquiry[]>([]);
  const [categoryCounts, setCategoryCounts] = useState({
    all: 0,
    business: 0,
    properties: 0,
    jobs: 0,
    marketplace: 0,
  });
  const [activeTab, setActiveTab] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const loadLeads = useCallback(async () => {
    if (!authReady || !isAuthenticated) return;
    setLoading(true);
    try {
      const res = await catalogService.getMyLeads({
        page,
        limit: PAGE_SIZE,
        ...(activeTab !== "all" ? { category: activeTab } : {}),
        ...(search.trim() ? { search: search.trim() } : {}),
      });
      setLeads(res.enquiries);
      setCategoryCounts(res.categoryCounts);
      setTotal(res.total);
      setTotalPages(Math.max(1, res.pagination.totalPages || 1));
    } catch {
      setLeads([]);
    } finally {
      setLoading(false);
    }
  }, [authReady, isAuthenticated, page, activeTab, search]);

  useEffect(() => {
    loadLeads();
  }, [loadLeads]);

  const handleStatusChange = async (leadId: string, status: string) => {
    try {
      await catalogService.updateEnquiryStatus(leadId, status);
      setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, status } : l)));
      showToast(`Lead marked as ${status.replace(/_/g, " ")}`);
    } catch (err: any) {
      showToast(err?.message || "Failed to update lead status", "error");
    }
  };

  const handleExport = () => {
    adminController.exportLeadsCsv(leads, "my-leads.csv");
    showToast(`Exported ${leads.length} lead(s) to CSV`);
  };

  const getTabCount = (key: string) => {
    if (key === "all") return categoryCounts.all;
    if (key === "business") return categoryCounts.business;
    if (key === "property") return categoryCounts.properties;
    if (key === "marketplace") return categoryCounts.marketplace;
    if (key === "job") return categoryCounts.jobs;
    return 0;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-slate-900 tracking-tight">Customer Leads &amp; Inquiries</h1>
          <p className="text-xs text-slate-500 mt-1">
            Enquiries and job applications received across your Business, Property, Marketplace, and Job listings. First 7 leads per free listing are unlocked; paid plans unlock all leads.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExport}
          className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-slate-900 hover:bg-slate-800 text-white shadow-xs transition cursor-pointer w-fit"
        >
          <Download className="w-3.5 h-3.5" />
          Export CSV
        </button>
      </div>

      {/* Module Tabs */}
      <div className="flex flex-wrap gap-2">
        {MODULE_TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => {
              setActiveTab(t.key);
              setPage(1);
            }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
              activeTab === t.key
                ? "bg-[#FF6E04] text-white border-[#FF6E04]"
                : "bg-white text-slate-700 border-slate-200 hover:border-orange-300"
            }`}
          >
            {t.label} ({getTabCount(t.key)})
          </button>
        ))}
      </div>

      <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by customer name, phone or listing..."
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-[#FF6E04] bg-slate-50"
          />
        </div>
        <span className="text-xs text-slate-500 font-medium">{total} leads</span>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-x-auto">
        <table className="w-full text-left text-xs min-w-[820px]">
          <thead>
            <tr className="bg-slate-50 text-slate-600 border-b border-slate-200/80 font-bold">
              <th className="py-3 px-4">Customer</th>
              <th className="py-3 px-4">Phone / WhatsApp</th>
              <th className="py-3 px-4">Target Listing</th>
              <th className="py-3 px-4">Requirement / Message</th>
              <th className="py-3 px-4">Received On</th>
              <th className="py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={6} className="py-10 text-center text-slate-400">Loading leads...</td></tr>
            ) : leads.length === 0 ? (
              <tr><td colSpan={6} className="py-10 text-center text-slate-400">No enquiries or applications received yet.</td></tr>
            ) : (
              leads.map((lead) => {
                const locked = Boolean(lead.isContactLocked);
                const statusOptions = lead.listingType === "job" ? JOB_STATUSES : GENERAL_STATUSES;
                return (
                  <tr key={lead.id} className="hover:bg-slate-50/60 transition">
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-slate-900">{lead.senderName}</p>
                      <p className="text-[11px] text-slate-400 flex items-center gap-1">
                        {locked && <Lock className="w-3 h-3 text-amber-500" />}
                        {lead.senderEmail}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[11px] text-slate-800 whitespace-nowrap">
                      {locked ? (
                        <div className="space-y-1">
                          <span className="text-slate-400">{lead.senderPhone}</span>
                          <Link
                            href="/our-plans"
                            className="block text-[10px] font-sans font-bold text-[#FF6E04] hover:underline"
                          >
                            Upgrade to unlock lead #{lead.freeLeadNumber}
                          </Link>
                        </div>
                      ) : (
                        <a
                          href={`https://wa.me/${lead.senderPhone.replace(/[^0-9]/g, "")}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:text-emerald-600 flex items-center gap-1"
                        >
                          <Phone className="w-3 h-3 text-emerald-500" />
                          {lead.senderPhone}
                        </a>
                      )}
                    </td>
                    <td className="py-3.5 px-4 max-w-[200px]">
                      <Link
                        href={lead.listingPublicPath || `/${lead.listingSlug || ""}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 font-semibold text-[#FF6E04] hover:underline truncate"
                      >
                        {lead.listingTitle} <ExternalLink className="w-3 h-3 shrink-0" />
                      </Link>
                      <span className="block text-[10px] text-slate-400 capitalize">{lead.listingType}</span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 max-w-xs">{lead.message || "—"}</td>
                    <td className="py-3.5 px-4 text-slate-500 text-[11px] whitespace-nowrap">
                      {fmtDate(lead.createdAt)}
                      <span className="text-[10px] text-slate-400 block">({daysAgo(lead.createdAt)})</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={lead.status || (lead.listingType === "job" ? "pending" : "new")}
                        onChange={(e) => handleStatusChange(lead.id, e.target.value)}
                        className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold capitalize text-slate-700"
                      >
                        {!statusOptions.includes(lead.status) && lead.status && (
                          <option value={lead.status}>{lead.status.replace(/_/g, " ")}</option>
                        )}
                        {statusOptions.map((st) => (
                          <option key={st} value={st}>
                            {st.replace(/_/g, " ")}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>

        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
            <span>Page {page} of {totalPages} ({total} total)</span>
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
