"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Briefcase,
  CheckCircle2,
  XCircle,
  Clock,
  PhoneCall,
  Mail,
  MapPin,
  ExternalLink,
  MessageCircle,
  Trash2,
  RotateCcw,
  RotateCw,
  ArrowUpRight,
  Eye,
  Users,
  Pencil,
} from "lucide-react";
import { useAuth } from "@/providers/AuthProvider";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { useToast } from "@/providers/ToastProvider";
import { jobService } from "@/services/job.service";
import { apiClient } from "@/lib/http/apiClient";
import { resolveCreatedByRole } from "@/lib/listingRoles";
import { FollowUpEntry, JobListing, Plan } from "@/types";
import { fmtDate, formatCurrency } from "@/utils/formatters";
import { ConfirmModal } from "@/components/common/Modals";
import { AdminFollowUpModal } from "@/components/admin/AdminFollowUpModal";
import { AdminRejectModal } from "@/components/admin/AdminRejectModal";
import { UpgradePlanModal } from "@/components/admin/UpgradePlanModal";
import WhatsappMessageModal, {
  WhatsappMessageConfirmPayload,
} from "@/components/admin/WhatsappMessageModal";
import {
  AdminPaginationBar,
  ListingThumb,
  TD,
  TH_Cell,
  TableCheckbox,
  getRoleBadge,
} from "@/components/admin/AdminTablePrimitives";

export default function AdminJobsListingsPage() {
  const { authReady } = useAuth();
  const { updateJobStatus, deleteJob } = useClassifieds();
  const { showToast } = useToast();
  const [serverJobs, setServerJobs] = useState<JobListing[]>([]);
  const [serverTotal, setServerTotal] = useState(0);
  const [serverTotalPages, setServerTotalPages] = useState(1);
  const [serverCounts, setServerCounts] = useState({
    all: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    incomplete: 0,
    deleted: 0,
    today: 0,
  });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [viewType, setViewType] = useState<"all" | "incomplete" | "deleted">("all");
  const [dateFilter, setDateFilter] = useState<"all" | "today">("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [perPage, setPerPage] = useState(25);
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  const fetchAdminJobs = useCallback(async () => {
    if (!apiClient.hasAuthToken()) return;
    setLoading(true);
    setLoadError(null);
    try {
      const res = await jobService.getAdminJobs({
        page,
        limit: perPage,
        viewType,
        dateFilter: dateFilter === "today" ? "today" : undefined,
        status: statusFilter === "all" ? "ALL" : statusFilter.toUpperCase(),
        search: debouncedSearch || undefined,
      });
      setServerJobs(Array.isArray(res?.jobs) ? res.jobs : []);
      setServerTotal(Number(res?.total ?? 0));
      setServerTotalPages(Math.max(1, Number(res?.totalPages ?? 1)));
      setServerCounts({
        all: Number(res?.totalAll ?? res?.total ?? 0),
        pending: Number(res?.statusCounts?.pending ?? 0),
        approved: Number(res?.statusCounts?.approved ?? 0),
        rejected: Number(res?.statusCounts?.rejected ?? 0),
        incomplete: Number(res?.incompleteCount ?? 0),
        deleted: Number(res?.deletedCount ?? 0),
        today: Number(res?.todayCount ?? 0),
      });
    } catch (err: any) {
      if (err?.status === 401) return;
      const msg = err?.message || "Failed to load admin job listings";
      setLoadError(msg);
      showToast(msg, "error");
    } finally {
      setLoading(false);
    }
  }, [page, perPage, viewType, dateFilter, statusFilter, debouncedSearch, showToast]);

  useEffect(() => {
    if (!authReady || !apiClient.hasAuthToken()) return;
    fetchAdminJobs();
  }, [authReady, fetchAdminJobs]);

  const [localMeta, setLocalMeta] = useState<
    Record<string, { plan?: Plan; rejectionReason?: string; followUps?: FollowUpEntry[] }>
  >({});

  const [followUpTarget, setFollowUpTarget] = useState<JobListing | null>(null);
  const [rejectTarget, setRejectTarget] = useState<JobListing | null>(null);
  const [planTarget, setPlanTarget] = useState<JobListing | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<JobListing | null>(null);
  const [waState, setWaState] = useState<{
    job: JobListing;
    actionType: "approved" | "rejected" | "pitch_plans";
    pendingReason?: string;
  } | null>(null);

  const counts = serverCounts;

  const filtered = useMemo(() => {
    if (roleFilter === "all") return serverJobs;
    return serverJobs.filter((job) => resolveCreatedByRole(job.createdBy) === roleFilter);
  }, [serverJobs, roleFilter]);

  const totalPages = serverTotalPages;
  const safePage = Math.min(page, totalPages);
  const paginated = filtered;

  const allSelected = paginated.length > 0 && paginated.every((j) => selectedIds.includes(j.id));

  const handleWaConfirm = async (payload: WhatsappMessageConfirmPayload) => {
    if (!waState) return;
    const { job, actionType, pendingReason } = waState;
    if (actionType === "approved") {
      await updateJobStatus(job.id, "approved");
      await fetchAdminJobs();
    } else if (actionType === "rejected") {
      await updateJobStatus(job.id, "rejected", pendingReason);
      setLocalMeta((prev) => ({
        ...prev,
        [job.id]: { ...prev[job.id], rejectionReason: pendingReason },
      }));
      await fetchAdminJobs();
    }
    const ch = [payload.sendWhatsapp ? "WhatsApp" : null, payload.sendEmail ? "Email" : null]
      .filter(Boolean)
      .join(" & ");
    showToast(
      actionType === "pitch_plans"
        ? `Featured job upgrade pitch sent via ${ch || "log"}`
        : `Job listing ${actionType}${ch ? ` & notified via ${ch}` : ""}`
    );
    setWaState(null);
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { label: "Total Jobs", val: counts.all, icon: Briefcase, cls: "bg-orange-50 text-orange-600" },
          { label: "Pending Review", val: counts.pending, icon: Clock, cls: "bg-amber-50 text-amber-600" },
          { label: "Approved & Live", val: counts.approved, icon: CheckCircle2, cls: "bg-emerald-50 text-emerald-600" },
          { label: "Rejected", val: counts.rejected, icon: XCircle, cls: "bg-red-50 text-red-600" },
        ].map((s) => {
          const Icon = s.icon;
          return (
            <div
              key={s.label}
              className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3.5 shadow-2xs"
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${s.cls}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-slate-500">{s.label}</p>
                <p className="text-xl font-black text-slate-900">{s.val}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-4 lg:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-lg font-extrabold text-slate-900">Jobs Listings</h1>
            <span className="px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-700 border border-orange-200 text-xs font-bold">
              {serverTotal} Openings
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs">
              {(
                [
                  { key: "all", label: `All (${counts.all})` },
                  { key: "incomplete", label: `Incomplete (${counts.incomplete})` },
                  { key: "deleted", label: `Deleted (${counts.deleted})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setViewType(tab.key);
                    setPage(1);
                  }}
                  className={`px-3 py-1 rounded-lg font-bold transition cursor-pointer ${
                    viewType === tab.key
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                setDateFilter((prev) => (prev === "today" ? "all" : "today"));
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition cursor-pointer ${
                dateFilter === "today"
                  ? "bg-orange-500 border-orange-500 text-white shadow-xs"
                  : "bg-orange-50 border-orange-200 text-orange-700 hover:bg-orange-100"
              }`}
            >
              Today ({counts.today})
            </button>
            <button
              type="button"
              onClick={() => {
                setViewType("all");
                setDateFilter("all");
                setStatusFilter("all");
                setRoleFilter("all");
                setSearch("");
                setPage(1);
                fetchAdminJobs();
                showToast("Jobs queue refreshed");
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-600 cursor-pointer w-fit"
            >
              <RotateCw className="w-3.5 h-3.5" /> Refresh
            </button>
          </div>
        </div>

        <div className="bg-slate-50/80 border border-slate-200 rounded-xl p-3.5 space-y-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mr-1">
              Role:
            </span>
            {["all", "user", "agent", "editor", "admin"].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => {
                  setRoleFilter(r);
                  setPage(1);
                }}
                className={`px-2.5 py-1 rounded-lg font-bold capitalize border cursor-pointer ${
                  roleFilter === r
                    ? "bg-slate-800 border-slate-800 text-white"
                    : "bg-white border-slate-200 text-slate-600 hover:bg-slate-100"
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <div className="pt-2.5 border-t border-slate-200/80 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { key: "all", label: `All (${counts.all})`, cls: "bg-slate-800 border-slate-800 text-white" },
                { key: "pending", label: `Pending (${counts.pending})`, cls: "bg-amber-500 border-amber-500 text-white" },
                { key: "approved", label: `Approved (${counts.approved})`, cls: "bg-emerald-600 border-emerald-600 text-white" },
                { key: "rejected", label: `Rejected (${counts.rejected})`, cls: "bg-red-600 border-red-600 text-white" },
              ].map((st) => (
                <button
                  key={st.key}
                  type="button"
                  onClick={() => {
                    setStatusFilter(st.key);
                    setPage(1);
                  }}
                  className={`px-3 py-1 rounded-lg font-bold border cursor-pointer ${
                    statusFilter === st.key
                      ? st.cls
                      : "bg-white border-slate-200 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <label className="flex items-center gap-1.5 text-slate-600 font-medium">
                <span>Show</span>
                <select
                  value={perPage}
                  onChange={(e) => {
                    setPerPage(Number(e.target.value));
                    setPage(1);
                  }}
                  className="px-2 py-1 rounded-lg border border-slate-300 bg-white font-bold"
                >
                  {[10, 25, 50].map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </label>
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search role, company, city..."
                className="w-60 px-3 py-1.5 rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 overflow-hidden bg-white">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse min-w-[1050px]">
              <thead>
                <tr>
                  <TH_Cell className="w-10 text-center">
                    <TableCheckbox
                      checked={allSelected}
                      onClick={() =>
                        setSelectedIds(allSelected ? [] : paginated.map((j) => j.id))
                      }
                    />
                  </TH_Cell>
                  <TH_Cell>Job Info &amp; Employer</TH_Cell>
                  <TH_Cell>Job Type &amp; Package</TH_Cell>
                  <TH_Cell>Telemetry</TH_Cell>
                  <TH_Cell>Plan</TH_Cell>
                  <TH_Cell>Follow Up</TH_Cell>
                  <TH_Cell>User &amp; Status</TH_Cell>
                  <TH_Cell className="w-40">Action</TH_Cell>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <TD colSpan={8} className="py-12 text-center text-slate-400">
                      Loading job listings...
                    </TD>
                  </tr>
                ) : loadError ? (
                  <tr>
                    <TD colSpan={8} className="py-12 text-center text-red-500">
                      {loadError}
                    </TD>
                  </tr>
                ) : paginated.length === 0 ? (
                  <tr>
                    <TD colSpan={8} className="py-12 text-center text-slate-400">
                      No job listings found.
                    </TD>
                  </tr>
                ) : (
                  paginated.map((job, idx) => {
                    const meta = localMeta[job.id];
                    const planObj = meta?.plan || job.plan;
                    const followUpCount = (meta?.followUps || job.followUps || []).length;
                    const roleBadge = getRoleBadge(job.createdBy?.role);
                    const rejectionReason = meta?.rejectionReason || job.rejectionReason;

                    return (
                      <tr key={job.id} className="hover:bg-orange-50/20">
                        <TD vAlign="top" className="text-center">
                          <TableCheckbox
                            checked={selectedIds.includes(job.id)}
                            onClick={() =>
                              setSelectedIds((prev) =>
                                prev.includes(job.id)
                                  ? prev.filter((x) => x !== job.id)
                                  : [...prev, job.id]
                              )
                            }
                          />
                        </TD>

                        <TD vAlign="top">
                          <div className="flex items-start gap-2.5">
                            <ListingThumb
                              src={job.companyLogo || job.images?.[0]}
                              alt={job.companyName}
                              className="w-11 h-11 bg-slate-50"
                              imgClassName="w-full h-full object-contain p-1"
                            />
                            <div className="space-y-1">
                              <span className="text-[10px] font-mono text-slate-400 mr-1">
                                ({String((safePage - 1) * perPage + idx + 1).padStart(2, "0")})
                              </span>
                              <Link
                                href={
                                  job.status === "approved"
                                    ? `/jobs/${job.slug}`
                                    : `/jobs/${job.slug}?preview=true`
                                }
                                target="_blank"
                                className="font-extrabold text-slate-900 hover:text-[#FF6E04] inline-flex items-center gap-1"
                              >
                                <span>{job.title}</span>
                                <ExternalLink size={11} />
                              </Link>
                              <p className="font-semibold text-slate-700">{job.companyName}</p>
                              <p className="text-[11px] text-slate-500 flex items-center gap-1">
                                <MapPin size={11} className="text-orange-500" />
                                {job.city} {job.locality ? `· ${job.locality}` : ""}
                              </p>
                              <p className="text-[10px] text-slate-400">
                                Posted {fmtDate(job.createdAt)}
                              </p>
                            </div>
                          </div>
                        </TD>

                        <TD vAlign="top">
                          <div className="space-y-1.5">
                            <span className="inline-block px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-bold text-[10px]">
                              {job.jobType}
                            </span>
                            {job.workMode && (
                              <span className="ml-1 inline-block px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-semibold">
                                {job.workMode}
                              </span>
                            )}
                            {job.sector && (
                              <p className="text-[11px] text-slate-600">{job.sector}</p>
                            )}
                            {(job.salaryMin || job.salaryMax) && (() => {
                              const p = String(job.salaryPeriod || "monthly").toLowerCase();
                              const suf = p.startsWith("y") || p.startsWith("a")
                                ? "yr"
                                : p.startsWith("w")
                                ? "wk"
                                : p.startsWith("h")
                                ? "hr"
                                : p.startsWith("d")
                                ? "day"
                                : "mo";
                              return (
                                <p className="text-[11px] font-bold text-emerald-700">
                                  {job.salaryMin && job.salaryMax
                                    ? `${formatCurrency(job.salaryMin)} – ${formatCurrency(job.salaryMax)} / ${suf}`
                                    : job.salaryMin
                                    ? `${formatCurrency(job.salaryMin)}+ / ${suf}`
                                    : `Up to ${formatCurrency(job.salaryMax || 0)} / ${suf}`}
                                </p>
                              );
                            })()}
                          </div>
                        </TD>

                        <TD vAlign="top">
                          <div className="space-y-1 text-[11px] text-slate-600">
                            <p className="flex items-center gap-1">
                              <Eye size={11} className="text-slate-400" /> Views:{" "}
                              <strong className="text-slate-900">{job.views}</strong>
                            </p>
                            <p className="flex items-center gap-1">
                              <Users size={11} className="text-orange-500" /> Applies:{" "}
                              <strong className="text-slate-900">{job.applicantsCount}</strong>
                            </p>
                            <p className="text-[10px] text-slate-400">
                              Openings: {job.openings ?? 1}
                            </p>
                          </div>
                        </TD>

                        <TD vAlign="top">
                          <span className="inline-block px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 text-[10px] font-bold">
                            {planObj?.name || "Free Starter"}
                          </span>
                          <button
                            type="button"
                            onClick={() => setPlanTarget(job)}
                            className="mt-1.5 flex items-center gap-1 text-[11px] font-bold text-orange-600 hover:underline cursor-pointer"
                          >
                            <ArrowUpRight size={11} /> Upgrade
                          </button>
                        </TD>

                        <TD vAlign="top">
                          <button
                            type="button"
                            onClick={() => setFollowUpTarget(job)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-orange-50 border border-orange-200 text-orange-700 font-bold hover:bg-orange-100 cursor-pointer"
                          >
                            <PhoneCall size={11} />
                            <span>Follow Up</span>
                            {followUpCount > 0 && (
                              <span className="px-1.5 rounded-full bg-orange-500 text-white text-[10px]">
                                {followUpCount}
                              </span>
                            )}
                          </button>
                        </TD>

                        <TD vAlign="top">
                          <div className="space-y-1.5 text-[11px]">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-bold text-slate-800">
                                {job.createdBy?.name || job.companyName}
                              </span>
                              <span
                                className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${roleBadge.cls}`}
                              >
                                {roleBadge.name}
                              </span>
                            </div>
                            <p className="text-emerald-700 font-semibold flex items-center gap-1">
                              <PhoneCall size={10} /> {job.countryCode} {job.phone}
                            </p>
                            <p className="text-slate-500 flex items-center gap-1 truncate max-w-[170px]">
                              <Mail size={10} /> {job.email}
                            </p>
                            <span
                              className={`inline-block font-extrabold uppercase text-[10px] ${
                                job.status === "approved"
                                  ? "text-emerald-600"
                                  : job.status === "rejected"
                                  ? "text-red-600"
                                  : "text-amber-600"
                              }`}
                            >
                              {job.status}
                            </span>
                            {rejectionReason && job.status === "rejected" && (
                              <p className="text-[10px] text-red-500 line-clamp-2">
                                {rejectionReason}
                              </p>
                            )}
                          </div>
                        </TD>

                        <TD vAlign="top">
                          <div className="flex flex-col gap-1.5">
                            {job.status === "pending" && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setWaState({ job, actionType: "approved" })}
                                  className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                                >
                                  <CheckCircle2 size={12} /> Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setRejectTarget(job)}
                                  className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 cursor-pointer"
                                >
                                  <XCircle size={12} /> Reject
                                </button>
                              </>
                            )}
                            {job.status === "approved" && (
                              <button
                                type="button"
                                onClick={async () => {
                                  await updateJobStatus(job.id, "pending");
                                  await fetchAdminJobs();
                                  showToast(`Moved "${job.title}" to Pending`, "info");
                                }}
                                className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 cursor-pointer"
                              >
                                <RotateCcw size={12} /> Unapprove
                              </button>
                            )}
                            {job.status === "rejected" && (
                              <button
                                type="button"
                                onClick={() => setWaState({ job, actionType: "approved" })}
                                className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                              >
                                <CheckCircle2 size={12} /> Approve
                              </button>
                            )}

                            <Link
                              href={`/dashboard/jobs-listing?slug=${encodeURIComponent(job.slug)}`}
                              className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100"
                            >
                              <Pencil size={12} /> Edit
                            </Link>

                            <button
                              type="button"
                              onClick={() => setWaState({ job, actionType: "pitch_plans" })}
                              className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-emerald-300 bg-white text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                            >
                              <MessageCircle size={12} /> WhatsApp
                            </button>

                            <button
                              type="button"
                              onClick={() => setDeleteTarget(job)}
                              className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 cursor-pointer"
                            >
                              <Trash2 size={12} /> Delete
                            </button>
                          </div>
                        </TD>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        <AdminPaginationBar
          page={safePage}
          totalPages={totalPages}
          totalItems={serverTotal}
          entriesPerPage={perPage}
          onPageChange={setPage}
        />
      </div>

      <AdminFollowUpModal
        isOpen={Boolean(followUpTarget)}
        onClose={() => setFollowUpTarget(null)}
        entityTitle={followUpTarget?.title}
        entitySubtitle={
          followUpTarget
            ? `${followUpTarget.companyName} · ${followUpTarget.countryCode} ${followUpTarget.phone} · ${followUpTarget.city}`
            : ""
        }
        customFollowUps={
          followUpTarget
            ? localMeta[followUpTarget.id]?.followUps || followUpTarget.followUps || []
            : []
        }
        onCustomSubmit={async (entry) => {
          if (!followUpTarget) return;
          const nextEntry: FollowUpEntry = {
            ...entry,
            id: `fup-${Date.now()}`,
            createdAt: new Date().toISOString(),
          };
          setLocalMeta((prev) => ({
            ...prev,
            [followUpTarget.id]: {
              ...prev[followUpTarget.id],
              followUps: [
                nextEntry,
                ...(prev[followUpTarget.id]?.followUps || followUpTarget.followUps || []),
              ],
            },
          }));
          showToast("Job follow-up logged");
        }}
      />

      <AdminRejectModal
        isOpen={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title={rejectTarget?.title || ""}
        onNextNotify={(reason) => {
          if (!rejectTarget) return;
          setWaState({
            job: rejectTarget,
            actionType: "rejected",
            pendingReason: reason,
          });
        }}
      />

      {waState && (
        <WhatsappMessageModal
          isOpen={Boolean(waState)}
          onClose={() => setWaState(null)}
          actionType={waState.actionType}
          module="jobs"
          data={{
            id: waState.job.id,
            title: waState.job.title,
            businessName: waState.job.companyName,
            name: waState.job.companyName,
            email: waState.job.email,
            phone: waState.job.phone,
            countryCode: waState.job.countryCode || "+91",
            slug: waState.job.slug,
            rejectionReason: waState.pendingReason,
          }}
          onConfirm={handleWaConfirm}
        />
      )}

      <UpgradePlanModal
        isOpen={Boolean(planTarget)}
        onClose={() => setPlanTarget(null)}
        title={planTarget?.title || ""}
        currentPlanId={planTarget ? localMeta[planTarget.id]?.plan?.id : undefined}
        onConfirm={async (plan) => {
          if (!planTarget) return;
          setLocalMeta((prev) => ({
            ...prev,
            [planTarget.id]: { ...prev[planTarget.id], plan },
          }));
          showToast(`Assigned ${plan.name} to ${planTarget.title}`);
        }}
      />

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Job Listing?"
        message={`Permanently delete "${deleteTarget?.title}"?`}
        confirmText="Delete Job"
        danger
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteJob(deleteTarget.id);
          await fetchAdminJobs();
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
