"use client";

import React, { useCallback, useEffect, useState } from "react";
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
  FileText,
} from "lucide-react";
import { useAuth } from "@/providers/AuthProvider";
import { useToast } from "@/providers/ToastProvider";
import { apiClient } from "@/lib/http/apiClient";
import { catalogService } from "@/services/catalog.service";
import { jobService } from "@/services/job.service";
import { adminController } from "@/controllers/admin.controller";
import { ENV } from "@/config/env";
import { Enquiry } from "@/types";
import { fmtDate } from "@/utils/formatters";
import { Modal } from "@/components/common/Modals";
import WhatsappMessageModal from "@/components/admin/WhatsappMessageModal";

const PAGE_SIZE = 20;

const TAB_CONFIG = [
  { key: "all", label: "All Enquiries" },
  { key: "business", label: "Business Listings" },
  { key: "property", label: "Properties" },
  { key: "job", label: "Jobs" },
  { key: "marketplace", label: "Marketplace" },
  { key: "applications", label: "Job Applications" },
];

const STATUS_OPTIONS = [
  "new",
  "interested",
  "converted",
  "not_interested",
  "by_mistake",
  "wrong_information",
  "fake",
  "pending",
  "reviewing",
  "shortlisted",
  "interview",
  "offered",
  "hired",
  "rejected",
];

function formatCleanLeadPhone(raw?: string): string {
  const s = String(raw || "").trim();
  if (!s) return "—";
  return s.replace(/^(\+\d{1,4})\s+\1\s*/i, "$1 ").replace(/\s{2,}/g, " ");
}

export default function AdminLeadsPage() {
  const { authReady } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState("all");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [counts, setCounts] = useState<any>({
    all: 0,
    business: 0,
    properties: 0,
    jobs: 0,
    marketplace: 0,
  });
  const [totalPages, setTotalPages] = useState(1);

  const [applications, setApplications] = useState<any[]>([]);
  const [appCounts, setAppCounts] = useState<any>({ all: 0 });
  const [appTotalPages, setAppTotalPages] = useState(1);

  const [viewLead, setViewLead] = useState<Enquiry | null>(null);
  const [waLead, setWaLead] = useState<Enquiry | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  const loadData = useCallback(async () => {
    if (!authReady || !apiClient.hasAuthToken()) return;
    setLoading(true);
    try {
      if (tab === "applications") {
        const res = await jobService.getAdminApplications({
          page,
          limit: PAGE_SIZE,
          ...(debouncedSearch ? { search: debouncedSearch } : {}),
        });
        setApplications(res.applications);
        setAppCounts(res.counts || { all: res.total });
        setAppTotalPages(Math.max(1, res.totalPages || 1));
      } else {
        const res = await catalogService.getAdminEnquiries({
          page,
          limit: PAGE_SIZE,
          ...(tab !== "all" ? { type: tab } : {}),
          ...(debouncedSearch ? { search: debouncedSearch } : {}),
        });
        setEnquiries(res.enquiries);
        setCounts(res.counts || {});
        setTotalPages(Math.max(1, res.pagination?.totalPages || 1));
      }
    } catch {
      if (tab === "applications") setApplications([]);
      else setEnquiries([]);
    } finally {
      setLoading(false);
    }
  }, [authReady, tab, page, debouncedSearch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleEnquiryStatus = async (id: string, status: string) => {
    try {
      await catalogService.updateEnquiryStatus(id, status);
      setEnquiries((prev) => prev.map((e) => (e.id === id ? { ...e, status } : e)));
      showToast(`Status updated to ${status.replace(/_/g, " ")}`);
    } catch (err: any) {
      showToast(err?.message || "Failed to update status", "error");
    }
  };

  const handleAppStatus = async (slug: string, appId: number | string, status: string) => {
    try {
      await jobService.updateApplicationStatus(slug, appId, { status });
      setApplications((prev) => prev.map((a) => (a.id === appId ? { ...a, status } : a)));
      showToast(`Application marked as ${status}`);
    } catch (err: any) {
      showToast(err?.message || "Failed to update application", "error");
    }
  };

  const handleDownloadResume = async (downloadUrl: string) => {
    try {
      const base = ENV.API_URL.replace(/\/api\/v1\/?$/, "");
      const fullUrl = downloadUrl.startsWith("http") ? downloadUrl : `${base}${downloadUrl}`;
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
      if (!res.ok) throw new Error("Unable to download resume");
      window.open(URL.createObjectURL(await res.blob()), "_blank", "noopener");
    } catch (err: any) {
      showToast(err?.message || "Failed to download resume", "error");
    }
  };

  const tabCount = (key: string) => {
    if (key === "all") return counts.all || 0;
    if (key === "business") return counts.business || 0;
    if (key === "property") return counts.properties || 0;
    if (key === "job") return counts.jobs || 0;
    if (key === "marketplace") return counts.marketplace || 0;
    if (key === "applications") return appCounts.all || 0;
    return 0;
  };

  const activeTotalPages = tab === "applications" ? appTotalPages : totalPages;

  return (
    <div className="bg-slate-50 rounded-xl border border-gray-200 p-4 lg:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Leads, Enquiries &amp; Job Applications</h1>
          <p className="text-xs text-slate-500">
            Track buyer inquiries and job applications across Business Profiles, Properties, Marketplace &amp; Jobs
          </p>
        </div>
        {tab !== "applications" && (
          <button
            type="button"
            onClick={() => {
              adminController.exportLeadsCsv(enquiries, "addressguru-india-leads.csv");
              showToast(`Exported ${enquiries.length} lead(s) to CSV`);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export Page ({enquiries.length})
          </button>
        )}
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white p-3 rounded-xl border border-gray-200">
        <div className="flex flex-wrap gap-2">
          {TAB_CONFIG.map((t) => {
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => {
                  setTab(t.key);
                  setPage(1);
                }}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                  active
                    ? "bg-gradient-to-r from-orange-500 to-orange-600 text-white shadow-xs"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                <span>{t.label}</span>
                {tabCount(t.key) > 0 && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                      active ? "bg-white/25 text-white" : "bg-white text-gray-700"
                    }`}
                  >
                    {tabCount(t.key)}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search customer, phone or target..."
            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-gray-300 bg-gray-50 focus:outline-none focus:border-[#FF6E04]"
          />
        </div>
      </div>

      {tab === "applications" ? (
        <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto shadow-2xs">
          <table className="w-full text-left text-xs border-collapse min-w-[850px]">
            <thead>
              <tr className="bg-gradient-to-r from-orange-500 to-orange-600 text-white font-bold">
                <th className="py-3 px-4">Applicant</th>
                <th className="py-3 px-4">Job Posting</th>
                <th className="py-3 px-4">Exp / Cover Note</th>
                <th className="py-3 px-4">Resume</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Applied On</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {loading ? (
                <tr><td colSpan={6} className="py-10 text-center text-gray-400">Loading applications...</td></tr>
              ) : applications.length === 0 ? (
                <tr><td colSpan={6} className="py-10 text-center text-gray-400">No job applications found.</td></tr>
              ) : (
                applications.map((app) => (
                  <tr key={app.id} className="hover:bg-orange-50/30">
                    <td className="py-3 px-4">
                      <p className="font-bold text-gray-900">{app.fullName}</p>
                      <p className="text-[11px] text-gray-500">{app.email}</p>
                      {app.phone && <p className="text-[11px] text-emerald-700 font-semibold">{app.phone}</p>}
                    </td>
                    <td className="py-3 px-4">
                      <Link
                        href={`/jobs/${app.job?.slug || ""}`}
                        target="_blank"
                        className="font-bold text-blue-700 hover:underline inline-flex items-center gap-1"
                      >
                        {app.job?.title || "Job"} <ExternalLink className="w-3 h-3" />
                      </Link>
                      <p className="text-[11px] text-gray-500">{app.job?.companyName}</p>
                    </td>
                    <td className="py-3 px-4 max-w-xs text-gray-700">
                      {app.totalExperience != null && (
                        <span className="font-semibold block">{app.totalExperience} yrs exp</span>
                      )}
                      <span className="line-clamp-2">{app.coverLetter || "—"}</span>
                    </td>
                    <td className="py-3 px-4">
                      {app.resumeDownloadUrl ? (
                        <button
                          type="button"
                          onClick={() => handleDownloadResume(app.resumeDownloadUrl)}
                          className="inline-flex items-center gap-1 text-blue-600 hover:underline font-bold cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" /> Download
                        </button>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={app.status || "pending"}
                        onChange={(e) => handleAppStatus(app.job?.slug, app.id, e.target.value)}
                        className="px-2 py-1 rounded-lg border border-gray-300 bg-white text-[11px] font-semibold capitalize"
                      >
                        {["pending", "reviewing", "shortlisted", "interview", "offered", "hired", "rejected"].map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-4 text-gray-500 whitespace-nowrap">{fmtDate(app.createdAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto shadow-2xs">
          <table className="w-full table-fixed text-left text-xs border-collapse min-w-[1000px]">
            <thead>
              <tr className="bg-gradient-to-r from-orange-500 to-orange-600 text-white font-bold">
                <th className="py-3 px-4 w-[5%]">#</th>
                <th className="py-3 px-4 w-[20%]">Listing / Target</th>
                <th className="py-3 px-4 w-[16%]">Customer / Lead</th>
                <th className="py-3 px-4 w-[13%]">Customer Contact</th>
                <th className="py-3 px-4 w-[22%]">Message</th>
                <th className="py-3 px-4 w-[12%]">Status &amp; Date</th>
                <th className="py-3 px-4 w-[12%]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {loading ? (
                <tr><td colSpan={7} className="py-10 text-center text-gray-400">Loading enquiries...</td></tr>
              ) : enquiries.length === 0 ? (
                <tr><td colSpan={7} className="py-10 text-center text-gray-400">No enquiries found.</td></tr>
              ) : (
                enquiries.map((lead, i) => {
                  const cleanPhone = formatCleanLeadPhone(lead.senderPhone);
                  return (
                  <tr key={lead.id} className="hover:bg-orange-50/30 align-top">
                    <td className="py-3 px-4 font-mono text-gray-400">
                      {String((page - 1) * PAGE_SIZE + i + 1).padStart(2, "0")}
                    </td>
                    <td className="py-3 px-4 overflow-hidden">
                      <div className="flex items-start gap-1.5 min-w-0">
                        <Sparkles className="w-3.5 h-3.5 text-orange-500 shrink-0 mt-0.5" />
                        <Link
                          href={lead.listingPublicPath || `/${lead.listingSlug || ""}`}
                          target="_blank"
                          title={lead.listingTitle}
                          className="font-bold text-blue-700 hover:text-orange-600 hover:underline flex items-start gap-1 min-w-0"
                        >
                          <span className="line-clamp-2 break-words">{lead.listingTitle}</span>
                          <ExternalLink className="w-3 h-3 shrink-0 mt-0.5" />
                        </Link>
                      </div>
                      <span className="inline-block mt-1 px-2 py-0.5 rounded bg-orange-50 text-orange-700 text-[10px] font-bold uppercase">
                        {lead.listingType}
                      </span>
                    </td>
                    <td className="py-3 px-4 overflow-hidden">
                      <p className="font-bold text-gray-900 truncate" title={lead.senderName}>{lead.senderName}</p>
                      <p className="text-[11px] text-gray-500 truncate" title={lead.senderEmail}>{lead.senderEmail}</p>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap overflow-hidden">
                      <a
                        href={`tel:${cleanPhone}`}
                        className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline max-w-full"
                      >
                        <PhoneCall className="w-3 h-3 shrink-0" />
                        <span className="truncate">{cleanPhone}</span>
                      </a>
                    </td>
                    <td className="py-3 px-4 text-gray-700 overflow-hidden">
                      <p className="line-clamp-2 break-words whitespace-normal">
                        {lead.message || "—"}
                      </p>
                      {(lead.message || "").length > 70 && (
                        <button
                          type="button"
                          onClick={() => setViewLead(lead)}
                          className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#FF6E04] hover:underline cursor-pointer"
                        >
                          <Eye className="w-3 h-3" /> Read full message
                        </button>
                      )}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap space-y-1">
                      <select
                        value={lead.status || "new"}
                        onChange={(e) => handleEnquiryStatus(lead.id, e.target.value)}
                        className="px-2 py-1 rounded-lg border border-gray-300 bg-white text-[10px] font-bold capitalize"
                      >
                        {!STATUS_OPTIONS.includes(lead.status) && lead.status && (
                          <option value={lead.status}>{lead.status.replace(/_/g, " ")}</option>
                        )}
                        {STATUS_OPTIONS.map((st) => (
                          <option key={st} value={st}>{st.replace(/_/g, " ")}</option>
                        ))}
                      </select>
                      <p className="text-[11px] text-gray-400">{fmtDate(lead.createdAt)}</p>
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
                        >
                          <MessageCircle className="w-3.5 h-3.5" /> Alert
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
      )}

      {activeTotalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-gray-600">
          <span>Page {page} of {activeTotalPages}</span>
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
              disabled={page >= activeTotalPages}
              onClick={() => setPage((p) => Math.min(activeTotalPages, p + 1))}
              className="px-3 py-1 rounded border border-gray-300 bg-white disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      )}

      <Modal
        isOpen={Boolean(viewLead)}
        onClose={() => setViewLead(null)}
        title={`Lead Details — ${viewLead?.senderName || ""}`}
      >
        {viewLead && (
          <div className="space-y-3.5 text-xs text-gray-700">
            <div className="bg-orange-50/70 border border-orange-200 rounded-xl p-3.5 space-y-1">
              <p className="font-bold text-gray-900 flex items-center gap-1.5 flex-wrap">
                <span>Target:</span>
                <Link
                  href={viewLead.listingPublicPath || `/${viewLead.listingSlug || ""}`}
                  target="_blank"
                  className="text-blue-700 hover:text-[#FF6E04] hover:underline inline-flex items-center gap-1"
                >
                  {viewLead.listingTitle} <ExternalLink className="w-3 h-3 shrink-0" />
                </Link>
              </p>
              <p>Customer: {viewLead.senderName} ({formatCleanLeadPhone(viewLead.senderPhone)})</p>
              <p>Email: {viewLead.senderEmail}</p>
              <p className="text-[11px] text-gray-500">Received: {fmtDate(viewLead.createdAt)}</p>
              {viewLead.listingOwner && (
                <p>Owner: {viewLead.listingOwner.name} ({viewLead.listingOwner.phone || viewLead.listingOwner.email})</p>
              )}
              <div className="pt-1">
                {viewLead.isPaidPlan ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Paid Plan Owner — All contacts unlocked
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700">
                    <Lock className="w-3.5 h-3.5" /> Free Plan Owner — First 7 leads unlocked
                  </span>
                )}
              </div>
            </div>
            <div>
              <p className="font-bold text-gray-800 mb-1.5">Full Message</p>
              <p className="leading-relaxed bg-gray-50 p-3.5 rounded-xl border border-gray-200 whitespace-pre-wrap break-words max-h-[45vh] overflow-y-auto">
                {viewLead.message || "—"}
              </p>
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
            name: waLead.listingOwner?.name || "Listing Owner",
            phone: waLead.listingOwner?.phone || waLead.senderPhone,
            countryCode: "+91",
            slug: waLead.listingSlug,
            leadName: waLead.senderName,
            leadPhone: waLead.senderPhone,
            leadMessage: waLead.message,
          }}
          onConfirm={async () => {
            showToast(`Lead alert prepared for ${waLead.listingTitle}`);
            setWaLead(null);
          }}
        />
      )}
    </div>
  );
}
