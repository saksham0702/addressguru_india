"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Briefcase,
  Plus,
  Layers,
  CheckCircle2,
  Clock,
  Users,
  Globe,
  Award,
  IndianRupee,
  Eye,
  FileText,
  Sparkles,
  ExternalLink,
  Trash2,
} from "lucide-react";
import { JobListing } from "@/types";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { useAuth } from "@/providers/AuthProvider";
import { useToast } from "@/providers/ToastProvider";
import { jobService } from "@/services/job.service";
import { ENV } from "@/config/env";
import { slugController } from "@/controllers/slug.controller";
import { formatCurrency, fmtDate } from "@/utils/formatters";
import { SafeMediaImage } from "@/components/common/SafeMediaImage";
import { ConfirmModal, Modal } from "@/components/common/Modals";
import { CircularProgress } from "./CircularProgress";
import { UpgradePlanModal } from "./UpgradePlanModal";
import { PostAdsModal } from "./PostAdsModal";

/* ─── Exact AE MyJobListings Port ─── */
export function MyJobsView() {
  const { user, authReady } = useAuth();
  const { showToast } = useToast();
  const { myJobs: contextJobs, deleteJob } = useClassifieds();
  const [freshJobs, setFreshJobs] = useState<JobListing[] | null>(null);
  const [search, setSearch] = useState("");
  const [postModalOpen, setPostModalOpen] = useState(false);
  const [selectedJob, setSelectedJob] = useState<JobListing | null>(null);
  const [applicantsJob, setApplicantsJob] = useState<JobListing | null>(null);
  const [jobApps, setJobApps] = useState<any[]>([]);
  const [appsLoading, setAppsLoading] = useState(false);
  const [upgradeTarget, setUpgradeTarget] = useState<JobListing | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<JobListing | null>(null);

  useEffect(() => {
    if (!applicantsJob) {
      setJobApps([]);
      return;
    }
    let active = true;
    setAppsLoading(true);
    jobService
      .getJobApplications(applicantsJob.slug, { limit: 100 })
      .then((res) => {
        if (active) setJobApps(res.applications);
      })
      .catch(() => {
        if (active) setJobApps([]);
      })
      .finally(() => {
        if (active) setAppsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [applicantsJob]);

  const handleUpdateAppStatus = async (slug: string, appId: number | string, status: string) => {
    try {
      await jobService.updateApplicationStatus(slug, appId, { status });
      setJobApps((prev) => prev.map((a) => (a.id === appId ? { ...a, status } : a)));
      showToast(`Applicant marked as ${status}`);
    } catch (err: any) {
      showToast(err?.message || "Failed to update applicant status", "error");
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
      const blob = await res.blob();
      window.open(URL.createObjectURL(blob), "_blank", "noopener");
    } catch (err: any) {
      showToast(err?.message || "Failed to download resume", "error");
    }
  };

  useEffect(() => {
    if (!authReady || !user?.id) return;
    let active = true;
    jobService
      .getMyJobs(1, 50, user.id)
      .then((res) => {
        if (active && Array.isArray(res?.jobs)) {
          setFreshJobs(res.jobs);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [authReady, user?.id]);

  const jobs = freshJobs ?? contextJobs;

  const filtered = jobs.filter((j) =>
    `${j.title} ${j.companyName} ${j.city}`.toLowerCase().includes(search.toLowerCase())
  );

  const totalJobs = jobs.length;
  const approvedJobs = jobs.filter((j) => j.status === "approved").length;
  const pendingJobs = jobs.filter((j) => j.status === "pending").length;
  const totalApplicants = jobs.reduce((acc, j) => acc + (j.applicantsCount || 0), 0);

  return (
    <>
      <div className="bg-white shadow-xs border rounded-xl border-gray-200 overflow-hidden">
        {/* Exact AE Header */}
        <div className="px-4 lg:px-6 py-4 border-b bg-gradient-to-r from-orange-50 via-amber-50 to-yellow-50 border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-bold text-lg lg:text-xl text-gray-900 flex items-center gap-2">
              <Briefcase className="text-orange-600" size={22} />
              MY JOB LISTINGS
            </h2>
            <p className="text-xs lg:text-sm text-gray-600 mt-0.5">
              Manage, edit, and track applicants for your job postings
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPostModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-orange-600 hover:bg-orange-700 text-white text-xs lg:text-sm font-semibold rounded-lg transition shadow-xs shrink-0 cursor-pointer"
          >
            <Plus size={16} /> Post New Job
          </button>
        </div>

        {/* Exact AE 4-Col Summary Stats Bar */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-4 bg-gray-50/70 border-b border-gray-200 text-xs">
          <div className="bg-white p-3 rounded-lg border border-gray-200 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
              <Layers size={18} />
            </div>
            <div>
              <p className="text-gray-500 font-medium">Total Jobs</p>
              <p className="text-base font-bold text-gray-900">{totalJobs}</p>
            </div>
          </div>

          <div className="bg-white p-3 rounded-lg border border-gray-200 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-green-50 text-green-600 flex items-center justify-center shrink-0">
              <CheckCircle2 size={18} />
            </div>
            <div>
              <p className="text-gray-500 font-medium">Approved Jobs</p>
              <p className="text-base font-bold text-green-700">{approvedJobs}</p>
            </div>
          </div>

          <div className="bg-white p-3 rounded-lg border border-gray-200 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-yellow-50 text-yellow-600 flex items-center justify-center shrink-0">
              <Clock size={18} />
            </div>
            <div>
              <p className="text-gray-500 font-medium">Pending Review</p>
              <p className="text-base font-bold text-yellow-700">{pendingJobs}</p>
            </div>
          </div>

          <div className="bg-white p-3 rounded-lg border border-gray-200 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <Users size={18} />
            </div>
            <div>
              <p className="text-gray-500 font-medium">Applications</p>
              <p className="text-base font-bold text-blue-700">{totalApplicants}</p>
            </div>
          </div>
        </div>

        {/* Search Filter */}
        <div className="px-4 lg:px-6 py-3 bg-white border-b border-gray-100 flex justify-end">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search job title, company or city..."
            className="px-3 py-1.5 text-xs rounded-lg border border-gray-300 bg-gray-50 focus:outline-none focus:border-[#FF6E04] w-full sm:w-64"
          />
        </div>

        {/* Job Cards */}
        <div className="p-3 lg:p-6 space-y-4">
          {filtered.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <Briefcase size={40} className="mx-auto text-gray-300" />
              <h3 className="text-base font-semibold text-gray-900">No job postings found</h3>
              <button
                type="button"
                onClick={() => setPostModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-5 py-2 bg-orange-600 text-white text-xs font-bold rounded-lg cursor-pointer"
              >
                <Plus size={15} /> Post a Job
              </button>
            </div>
          ) : (
            filtered.map((job, idx) => {
              const rawPeriod = String(job.salaryPeriod || "monthly").toLowerCase();
              const periodSuffix =
                rawPeriod === "yearly" || rawPeriod === "annual"
                  ? "/yr"
                  : rawPeriod === "weekly"
                  ? "/wk"
                  : rawPeriod === "hourly"
                  ? "/hr"
                  : rawPeriod === "daily"
                  ? "/day"
                  : "/mo";
              const salaryLabel =
                job.salaryMin && job.salaryMax
                  ? `${formatCurrency(job.salaryMin)} - ${formatCurrency(job.salaryMax)}${periodSuffix}`
                  : job.salaryMin
                  ? `${formatCurrency(job.salaryMin)}+${periodSuffix}`
                  : job.salaryMax
                  ? `Up to ${formatCurrency(job.salaryMax)}${periodSuffix}`
                  : "Best in Industry";
              const viewsCount = Number(job.views ?? 0) || 0;
              const impressions = Number(job.impressions ?? 0) || 0;
              const clicks = Number(job.clicks ?? 0) || 0;
              const applyClicks = Number(job.applicationClicks ?? 0) || 0;
              const applicantsCount = Number(job.applicantsCount ?? 0) || 0;

              return (
                <div
                  key={job.id}
                  className="border-2 border-gray-200 rounded-xl p-4 lg:p-5 hover:shadow-md hover:border-orange-300 transition-all duration-200 bg-white"
                >
                  <div className="flex flex-col lg:flex-row gap-4 lg:gap-6 items-start lg:items-center">
                    <div className="flex gap-3 lg:gap-4 flex-1 min-w-0 w-full">
                      {/* Company Logo */}
                      <div className="w-16 h-16 lg:w-24 lg:h-24 shrink-0 rounded-xl border-2 border-gray-200 p-1.5 bg-white shadow-xs flex items-center justify-center overflow-hidden">
                        <SafeMediaImage
                          src={job.companyLogo || job.images?.[0]}
                          alt={job.companyName}
                          className="w-full h-full object-contain"
                          fallbackTextClassName="text-xl font-black text-orange-600 uppercase select-none"
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-start justify-between gap-2 mb-1">
                          <div>
                            <h3 className="font-bold text-base lg:text-lg text-gray-900">
                              {job.title}
                            </h3>
                            <p className="text-xs text-gray-600 font-medium">
                              {job.companyName} · {job.city}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                                job.status === "approved"
                                  ? "bg-green-100 text-green-700"
                                  : job.status === "rejected"
                                  ? "bg-red-100 text-red-700"
                                  : "bg-yellow-100 text-yellow-700"
                              }`}
                            >
                              {job.status}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-gray-100 text-gray-700 border border-gray-200">
                              Free Plan ({idx + 1}/7)
                            </span>
                          </div>
                        </div>

                        {/* AE Spec Pills */}
                        <div className="flex items-center gap-2 my-2 flex-wrap text-xs">
                          <span className="inline-flex items-center gap-1 font-semibold bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-0.5 rounded-md">
                            <Clock size={11} /> {job.jobType}
                          </span>
                          {job.workMode && (
                            <span className="inline-flex items-center gap-1 font-semibold bg-purple-50 text-purple-700 border border-purple-200 px-2.5 py-0.5 rounded-md">
                              <Globe size={11} /> {job.workMode}
                            </span>
                          )}
                          {job.experience && (
                            <span className="inline-flex items-center gap-1 font-semibold bg-green-50 text-green-700 border border-green-200 px-2.5 py-0.5 rounded-md">
                              <Award size={11} /> Exp: {job.experience}
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1 font-semibold bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-0.5 rounded-md">
                            <IndianRupee size={11} /> {salaryLabel}
                          </span>
                        </div>

                        {/* Exact AE 5-Col Quick Stats Grid */}
                        <div className="grid grid-cols-5 gap-1.5 max-w-xl bg-gray-50 p-2 rounded-lg border border-gray-100 my-3">
                          <div className="text-center border-r border-gray-200">
                            <span className="text-[10px] text-gray-500 font-medium block">
                              Views
                            </span>
                            <span className="text-xs lg:text-sm font-bold text-gray-900">
                              {job.views || 0}
                            </span>
                          </div>
                          <div className="text-center border-r border-gray-200">
                            <span className="text-[10px] text-gray-500 font-medium block">
                              Impressions
                            </span>
                            <span className="text-xs lg:text-sm font-bold text-slate-700">
                              {impressions}
                            </span>
                          </div>
                          <div className="text-center border-r border-gray-200">
                            <span className="text-[10px] text-gray-500 font-medium block">
                              Clicks
                            </span>
                            <span className="text-xs lg:text-sm font-bold text-slate-700">
                              {clicks}
                            </span>
                          </div>
                          <div className="text-center border-r border-gray-200">
                            <span className="text-[10px] text-gray-500 font-medium block">
                              Apply Clicks
                            </span>
                            <span className="text-xs lg:text-sm font-bold text-emerald-600">
                              {applyClicks}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setApplicantsJob(job)}
                            className="text-center cursor-pointer hover:bg-blue-50/70 rounded transition"
                          >
                            <span className="text-[10px] text-gray-500 font-medium block">
                              Applicants
                            </span>
                            <span className="text-xs lg:text-sm font-bold text-blue-600 underline decoration-dotted">
                              {applicantsCount}
                            </span>
                          </button>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex gap-2 flex-wrap items-center">
                          <button
                            type="button"
                            onClick={() => setApplicantsJob(job)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 border border-blue-200 text-blue-700 hover:bg-blue-100 text-xs font-semibold rounded-lg cursor-pointer"
                          >
                            <Users size={14} /> Applicants ({applicantsCount})
                          </button>
                          <button
                            type="button"
                            onClick={() => setUpgradeTarget(job)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-xs font-semibold rounded-lg cursor-pointer"
                          >
                            <Sparkles size={14} /> Upgrade Plan
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedJob(job)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-300 text-gray-700 text-xs font-semibold rounded-lg hover:bg-gray-50 cursor-pointer"
                          >
                            <Eye size={14} /> View Details
                          </button>
                          <Link
                            href={`/dashboard/jobs-listing?slug=${encodeURIComponent(job.slug)}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg"
                          >
                            <FileText size={14} /> Edit Job
                          </Link>
                          <Link
                            href={`${slugController.getJobUrl(job.slug)}?preview=true`}
                            target="_blank"
                            rel="opener"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-orange-500 text-orange-600 text-xs font-semibold rounded-lg hover:bg-orange-50"
                          >
                            <ExternalLink size={14} /> Preview
                          </Link>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(job)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-red-400 text-red-600 text-xs font-semibold rounded-lg hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 size={14} /> Delete
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Right Completion Progress Ring matching AE */}
                    <div className="hidden lg:flex flex-col items-center gap-1.5 shrink-0 pl-2">
                      <CircularProgress percentage={100} />
                      <p className="text-xs text-gray-600 font-semibold">Step 3/3</p>
                      <p className="text-[10px] text-gray-400">{fmtDate(job.createdAt)}</p>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Job Details Modal */}
      <Modal
        isOpen={Boolean(selectedJob)}
        onClose={() => setSelectedJob(null)}
        title={selectedJob?.title || "Job Details"}
        maxWidth="max-w-lg"
      >
        {selectedJob && (
          <div className="space-y-3 text-xs text-gray-700">
            <p className="font-bold text-orange-600">{selectedJob.companyName}</p>
            <p className="leading-relaxed text-gray-600">{selectedJob.description}</p>
            <div className="flex justify-end gap-2 pt-3 border-t">
              <Link
                href={`${slugController.getJobUrl(selectedJob.slug)}?preview=true`}
                target="_blank"
                rel="opener"
                className="px-4 py-2 rounded-lg bg-[#FF6E04] text-white font-bold"
              >
                Preview Job Page
              </Link>
            </div>
          </div>
        )}
      </Modal>

      {/* Applicants Modal */}
      <Modal
        isOpen={Boolean(applicantsJob)}
        onClose={() => setApplicantsJob(null)}
        title={`Applicants — ${applicantsJob?.title || ""}`}
        maxWidth="max-w-2xl"
      >
        {applicantsJob && (
          <div className="space-y-3 text-xs max-h-[65vh] overflow-y-auto pr-1">
            {appsLoading ? (
              <p className="text-gray-400 py-6 text-center">Loading applicants...</p>
            ) : jobApps.length === 0 ? (
              <p className="text-gray-500 py-6 text-center">No applications received for this job yet.</p>
            ) : (
              jobApps.map((app) => (
                <div key={app.id} className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-gray-900">{app.fullName}</p>
                      <p className="text-gray-500">{app.email} {app.phone ? `· ${app.phone}` : ""}</p>
                    </div>
                    <select
                      value={app.status || "pending"}
                      onChange={(e) => handleUpdateAppStatus(applicantsJob.slug, app.id, e.target.value)}
                      className="px-2 py-1 rounded-lg border border-gray-300 bg-white text-[11px] font-semibold capitalize"
                    >
                      {["pending", "reviewing", "shortlisted", "interview", "offered", "hired", "rejected"].map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </div>
                  {(app.totalExperience !== null && app.totalExperience !== undefined) && (
                    <p className="text-[11px] text-gray-600 font-medium">Experience: {app.totalExperience} yrs</p>
                  )}
                  {app.coverLetter && <p className="text-gray-700 leading-relaxed">{app.coverLetter}</p>}
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[10px] text-gray-400">{fmtDate(app.createdAt)}</span>
                    {app.resumeDownloadUrl && (
                      <button
                        type="button"
                        onClick={() => handleDownloadResume(app.resumeDownloadUrl)}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:underline cursor-pointer"
                      >
                        <FileText size={12} /> Download Resume
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </Modal>

      <PostAdsModal
        isOpen={postModalOpen}
        onClose={() => setPostModalOpen(false)}
        initialModule="job"
      />

      <UpgradePlanModal
        isOpen={Boolean(upgradeTarget)}
        onClose={() => setUpgradeTarget(null)}
        listingTitle={upgradeTarget?.title}
      />

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteJob(deleteTarget.id);
            setFreshJobs((prev) => (prev ? prev.filter((j) => j.id !== deleteTarget.id) : prev));
            setDeleteTarget(null);
          }
        }}
        title="Delete Job Posting?"
        message={`Delete "${deleteTarget?.title}"?`}
        confirmText="Delete"
        danger
      />
    </>
  );
}
