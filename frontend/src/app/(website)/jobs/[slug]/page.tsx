"use client";

import React, { use, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  MapPin,
  Briefcase,
  GraduationCap,
  Users,
  CheckCircle2,
  Share2,
  Phone,
  Star,
  Clock,
  Send,
  ShieldAlert,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { useAuth } from "@/providers/AuthProvider";
import { useToast } from "@/providers/ToastProvider";
import { SimpleNotFoundContent } from "@/components/common/SimpleNotFoundContent";
import { jobService } from "@/services/job.service";
import { catalogService } from "@/services/catalog.service";
import { statService } from "@/services/stat.service";
import { ListingReviewsSection } from "@/components/website/ListingReviewsSection";
import { formatCurrency, daysAgo } from "@/utils/formatters";
import { SafeMediaImage } from "@/components/common/SafeMediaImage";
import CountryCodePhoneInput from "@/components/common/CountryCodePhoneInput";
import { validatePhoneDigits } from "@/utils/phone";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";
import { ShareModal, ReportModal, ClaimModal, Modal } from "@/components/common/Modals";

/* ─── AE 4-Col StatCell Highlight ─── */
function StatCell({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className="bg-[#FAFAFA] border border-gray-200/80 rounded-lg px-3.5 py-2.5">
      <p className="text-[11px] font-medium text-[#8C8C8C]">{label}</p>
      <p
        className={`text-xs md:text-sm font-bold mt-0.5 truncate ${
          highlight ? "text-emerald-700" : "text-[#1A1A1A]"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

export default function JobDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const searchParams = useSearchParams();
  const isPreview = searchParams.get("preview") === "true";
  const { jobs, loading: classifiedsLoading } = useClassifieds();
  const { authReady, user, canRevealPhone, registerPhoneReveal, openLoginModal } = useAuth();
  const { showToast } = useToast();

  const cachedJob = jobs.find((j) => j.slug === slug || j.id === slug);
  const [fetchedJob, setFetchedJob] = useState<typeof cachedJob>(undefined);
  const [fetchingPreview, setFetchingPreview] = useState(false);
  const viewTrackedRef = useRef<string | null>(null);

  useEffect(() => {
    if (!authReady || !slug) return;
    if (cachedJob && !isPreview) return;
    let active = true;
    setFetchingPreview(true);
    jobService
      .getJobBySlug(slug, isPreview)
      .then((res) => {
        if (active) setFetchedJob(res || undefined);
      })
      .catch(() => {
        if (active) setFetchedJob(undefined);
      })
      .finally(() => {
        if (active) setFetchingPreview(false);
      });
    return () => {
      active = false;
    };
  }, [slug, cachedJob, isPreview, authReady, user?.id]);

  const job = fetchedJob || cachedJob;

  useEffect(() => {
    if (job?.slug && !isPreview && viewTrackedRef.current !== job.slug) {
      viewTrackedRef.current = job.slug;
      statService.trackEvent("job", job.slug, "view");
    }
  }, [job?.slug, isPreview]);

  const [saved, setSaved] = useState(false);
  const [showPhone, setShowPhone] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [claimOpen, setClaimOpen] = useState(false);
  const [successOpen, setSuccessOpen] = useState(false);
  const [applied, setApplied] = useState(false);

  // AE Inline ApplyForJob state
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [countryCode, setCountryCode] = useState("+91");
  const [phone, setPhone] = useState("");
  const [experience, setExperience] = useState("");
  const [coverNote, setCoverNote] = useState("");
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if ((!authReady || classifiedsLoading || fetchingPreview) && !job) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center text-xs text-slate-400">
        Loading job details...
      </div>
    );
  }

  if (!job) {
    return (
      <div className="py-14 px-4">
        <SimpleNotFoundContent
          title="Job Opening Not Found"
          description="This job posting does not exist, is awaiting approval, or has been removed."
        />
      </div>
    );
  }

  const periodRaw = String(job.salaryPeriod || "monthly").toLowerCase();
  const periodSuffix =
    periodRaw === "yearly" || periodRaw === "annual"
      ? "yr"
      : periodRaw === "weekly"
      ? "wk"
      : periodRaw === "hourly"
      ? "hr"
      : periodRaw === "daily"
      ? "day"
      : "mo";

  const salaryDisplay =
    job.salaryMin && job.salaryMax
      ? `${formatCurrency(job.salaryMin)} - ${formatCurrency(job.salaryMax)} / ${periodSuffix}`
      : job.salaryMin
      ? `${formatCurrency(job.salaryMin)}+ / ${periodSuffix}`
      : job.salaryMax
      ? `Up to ${formatCurrency(job.salaryMax)} / ${periodSuffix}`
      : "Competitive Package";

  const handleInlineApply = async (e: React.FormEvent) => {
    e.preventDefault();
    const phoneErr = validatePhoneDigits(phone, countryCode, "Mobile number");
    if (!fullName.trim()) {
      showToast("Please enter your full name", "error");
      return;
    }
    if (!email.trim()) {
      showToast("Please enter a valid email address", "error");
      return;
    }
    if (phoneErr) {
      showToast(phoneErr, "error");
      return;
    }
    setSubmitting(true);
    statService.trackEvent("job", job.slug, "application_click");
    try {
      let uploadedResume: { key: string; originalName: string } | null = null;
      if (resumeFile) {
        const res = await jobService.uploadResume(resumeFile);
        uploadedResume = { key: res.key, originalName: res.originalName };
      }
      const expNum = Number.parseFloat(experience);
      await jobService.applyToJob(job.slug, {
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        phone: `${countryCode} ${phone.replace(/\D/g, "")}`,
        ...(Number.isFinite(expNum) && expNum >= 0 ? { totalExperience: expNum } : {}),
        coverLetter: `${experience ? `Experience: ${experience} — ` : ""}${coverNote.trim() || "Interested in this position."}`,
        ...(uploadedResume
          ? { resumeUrl: uploadedResume.key, resumeOriginalName: uploadedResume.originalName }
          : {}),
      });
      setApplied(true);
      setSuccessOpen(true);
      setFullName("");
      setEmail("");
      setPhone("");
      setExperience("");
      setCoverNote("");
      setResumeFile(null);
    } catch (err: any) {
      showToast(err?.message || "Could not submit your application.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const isUnapproved =
    job.status !== "approved" || (job as any).isPublished === false;

  return (
    <div className="bg-white min-h-screen pb-16">
      {isUnapproved && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 text-center text-xs font-semibold text-amber-900">
          Preview Mode — This job posting is currently{" "}
          <span className="uppercase">{job.status}</span>
          {(job as any).isPublished === false ? " (Unpublished)" : ""} and only visible to you /
          admins until approved &amp; published.
        </div>
      )}
      <div className="w-full mx-auto px-4 md:px-6 pt-4 space-y-4">
        <Breadcrumbs
          items={[
            { label: "Jobs", href: "/jobs" },
            { label: job.title },
          ]}
        />

        {/* Exact AE Split: Main Left + Right Quick Apply Column */}
        <div className="flex flex-col xl:flex-row gap-5 items-start">
          {/* LEFT MAIN CONTENT */}
          <div className="flex-1 min-w-0 space-y-4 w-full">
            {/* AE Header Card */}
            <div className="bg-white rounded-xl border border-gray-200 p-5 md:p-6 shadow-2xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="w-16 h-16 rounded-xl border border-gray-200 bg-white p-1.5 shrink-0 flex items-center justify-center overflow-hidden">
                    <SafeMediaImage
                      src={job.companyLogo || job.images?.[0]}
                      alt={job.companyName}
                      className="w-full h-full object-contain"
                      fallbackTextClassName="text-xl font-black text-orange-600 uppercase select-none"
                    />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold uppercase">
                        {job.jobType}
                      </span>
                      {job.workMode && (
                        <span className="px-2 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200 text-[10px] font-bold uppercase">
                          {job.workMode}
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-semibold flex items-center gap-1">
                        <Users className="w-3 h-3" /> {job.applicantsCount} Applicants
                      </span>
                    </div>
                    <h1 className="text-xl md:text-2xl font-bold text-[#1A1A1A] leading-snug">
                      {job.title}
                    </h1>
                    <p className="text-sm font-bold text-[#FF6E04] mt-0.5">
                      {job.companyName}
                    </p>
                    <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-gray-500">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#FF6E04]" />
                        {job.locality ? `${job.locality}, ` : ""}
                        {job.city}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-gray-400" />
                        Posted {daysAgo(job.createdAt)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Top Action Buttons */}
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setSaved(!saved);
                      showToast(!saved ? "Job saved!" : "Removed from saved jobs");
                    }}
                    className={`px-3 py-2 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition ${
                      saved
                        ? "border-amber-300 bg-amber-50 text-amber-600"
                        : "border-gray-200 text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    <Star className="w-3.5 h-3.5" fill={saved ? "currentColor" : "none"} />
                    <span>{saved ? "Saved" : "Save"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShareOpen(true)}
                    className="px-3 py-2 rounded-lg border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Share</span>
                  </button>
                </div>
              </div>

              {/* 4-Col StatCell Strip matching AE */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2 border-t border-gray-100">
                <StatCell label="Monthly Salary" value={salaryDisplay} highlight />
                <StatCell label="Experience" value={job.experience || "1 - 3 Years"} />
                <StatCell label="Vacancies" value={`${job.openings || 1} Open Position(s)`} />
                <StatCell label="Qualification" value={job.education || "Any Graduate"} />
              </div>
            </div>

            {/* Job Details Body Card */}
            <div className="bg-white rounded-xl border border-gray-200 p-5 md:p-6 shadow-2xs space-y-6">
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wide text-[#1A1A1A] border-b border-gray-100 pb-2 mb-3">
                  Job Description
                </h2>
                <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">
                  {job.description}
                </p>
              </div>

              {job.responsibilities && job.responsibilities.length > 0 && (
                <div>
                  <h2 className="text-sm font-bold uppercase tracking-wide text-[#1A1A1A] border-b border-gray-100 pb-2 mb-3">
                    Key Responsibilities
                  </h2>
                  <ul className="space-y-2">
                    {job.responsibilities.map((r, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-sm text-gray-700">
                        <CheckCircle2 className="w-4 h-4 text-[#FF6E04] shrink-0 mt-0.5" />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {job.requirements && job.requirements.length > 0 && (
                <div>
                  <h2 className="text-sm font-bold uppercase tracking-wide text-[#1A1A1A] border-b border-gray-100 pb-2 mb-3">
                    Requirements &amp; Qualifications
                  </h2>
                  <ul className="space-y-2">
                    {job.requirements.map((r, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-sm text-gray-700">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {job.skills && job.skills.length > 0 && (
                <div>
                  <h2 className="text-sm font-bold uppercase tracking-wide text-[#1A1A1A] border-b border-gray-100 pb-2 mb-3">
                    Required Skills
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {job.skills.map((skill, idx) => (
                      <span
                        key={idx}
                        className="px-3 py-1 rounded-full bg-blue-50 text-[#1861BF] border border-blue-200/70 text-xs font-semibold"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-4">
              <ListingReviewsSection
                listingType="job"
                listingId={job.id}
                listingSlug={job.slug}
                listingTitle={job.title}
                initialRating={job.rating}
                initialReviewCount={job.reviewCount}
              />
            </div>
          </div>

          {/* RIGHT SIDEBAR (AE ApplyForJob Inline Card + Company Card) */}
          <aside className="w-full xl:w-[370px] shrink-0 space-y-4">
            {/* Inline Apply Card matching AE */}
            <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-xs space-y-4">
              <div className="border-b border-gray-100 pb-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#FF6E04]">
                  Instant Application
                </span>
                <h3 className="text-base font-bold text-[#1A1A1A] mt-0.5">
                  Apply for this Position
                </h3>
              </div>

              {applied ? (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-center space-y-2">
                  <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                  <p className="text-sm font-bold text-emerald-900">Application Sent!</p>
                  <p className="text-xs text-emerald-700">
                    {job.companyName} has received your profile details.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleInlineApply} className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Ananya Sharma"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 focus:outline-none focus:border-[#FF6E04]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="e.g. ananya@email.com"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 focus:outline-none focus:border-[#FF6E04]"
                    />
                  </div>

                  <div>
                    <CountryCodePhoneInput
                      label="Mobile / WhatsApp"
                      required
                      countryCode={countryCode}
                      setCountryCode={setCountryCode}
                      value={phone}
                      onValueChange={setPhone}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                      Relevant Experience
                    </label>
                    <input
                      type="text"
                      value={experience}
                      onChange={(e) => setExperience(e.target.value)}
                      placeholder="e.g. 2.5 Years in B2B Sales"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 focus:outline-none focus:border-[#FF6E04]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                      Cover Note
                    </label>
                    <textarea
                      rows={3}
                      value={coverNote}
                      onChange={(e) => setCoverNote(e.target.value)}
                      placeholder="Brief note about why you fit this role..."
                      className="w-full px-3 py-2 text-xs rounded-lg border border-gray-300 focus:outline-none focus:border-[#FF6E04]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                      Resume / CV (Optional — PDF/DOC/DOCX, max 5MB)
                    </label>
                    <label className="flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed border-gray-300 hover:border-[#FF6E04] bg-gray-50 text-xs text-gray-600 cursor-pointer">
                      <Upload className="w-3.5 h-3.5 text-[#FF6E04] shrink-0" />
                      <span className="truncate">{resumeFile ? resumeFile.name : "Attach Resume"}</span>
                      <input
                        type="file"
                        accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          if (f.size > 5 * 1024 * 1024) {
                            showToast("Resume file must be 5 MB or smaller.", "error");
                            return;
                          }
                          setResumeFile(f);
                        }}
                      />
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-2.5 rounded-lg bg-[#FF6E04] hover:bg-orange-600 text-white text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{submitting ? "Submitting..." : "Submit Application"}</span>
                  </button>
                </form>
              )}
            </div>

            {/* Employer Card */}
            <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-3">
              <h3 className="text-sm font-bold text-[#1A1A1A]">About Employer</h3>
              <p className="text-xs font-bold text-[#FF6E04]">{job.companyName}</p>
              <p className="text-xs text-gray-600 leading-relaxed">
                {job.companyDescription ||
                  "Verified hiring partner actively recruiting candidates on AddressGuru India."}
              </p>

              <div className="pt-2 border-t border-gray-100 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 text-gray-700 font-medium">
                    <Phone className="w-3.5 h-3.5 text-[#FF6E04]" />
                    {showPhone ? `${job.countryCode} ${job.phone}` : "+91 ••••• •••••"}
                  </span>
                  {!showPhone && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!canRevealPhone()) {
                          showToast("Sign in to reveal HR contact", "error");
                          openLoginModal();
                          return;
                        }
                        registerPhoneReveal();
                        setShowPhone(true);
                        statService.trackEvent("job", job.slug, "call");
                      }}
                      className="text-xs font-bold text-[#1861BF] hover:underline cursor-pointer"
                    >
                      Show HR Number
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-xs gap-2">
                  {!job.isClaimed ? (
                    <button
                      type="button"
                      onClick={() => setClaimOpen(true)}
                      className="text-gray-600 hover:text-[#FF6E04] font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" /> Claim Job
                    </button>
                  ) : (
                    <span className="flex items-center gap-1 text-emerald-700 font-semibold">
                      <ShieldCheck className="w-3.5 h-3.5" /> Claimed
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setReportOpen(true)}
                    className="text-red-500 hover:underline font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <ShieldAlert className="w-3.5 h-3.5" /> Report Job
                  </button>
                </div>
              </div>
            </div>

            <Link
              href="/advertise"
              className="block rounded-xl overflow-hidden border border-gray-200 bg-white"
            >
              <img src="/assets/jobsad2.png" alt="Post Vacancy" className="w-full h-auto" />
            </Link>
          </aside>
        </div>
      </div>

      {/* Application Success Modal matching AE */}
      <Modal
        isOpen={successOpen}
        onClose={() => setSuccessOpen(false)}
        title="Application Submitted Successfully!"
      >
        <div className="text-center space-y-4 py-2">
          <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div>
            <p className="text-sm font-bold text-gray-900">
              Your application for {job.title} has been sent to {job.companyName}.
            </p>
            <p className="text-xs text-gray-500 mt-1">
              The recruiter will review your profile and reach out via call or WhatsApp.
            </p>
          </div>
          <div className="flex justify-center gap-2">
            <button
              type="button"
              onClick={() => setSuccessOpen(false)}
              className="px-4 py-2 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700"
            >
              Stay on Page
            </button>
            <Link
              href="/jobs"
              className="px-5 py-2 rounded-lg bg-[#FF6E04] text-white text-xs font-bold"
            >
              Browse More Jobs
            </Link>
          </div>
        </div>
      </Modal>

      <ShareModal isOpen={shareOpen} onClose={() => setShareOpen(false)} title={job.title} />
      <ReportModal
        isOpen={reportOpen}
        onClose={() => setReportOpen(false)}
        listingTitle={job.title}
        onSubmit={async (payload) => {
          await catalogService.submitReport("job", job.slug, payload);
          showToast("Report submitted to moderation team for review.");
        }}
      />
      <ClaimModal
        isOpen={claimOpen}
        onClose={() => setClaimOpen(false)}
        listingTitle={job.title}
        onRequireLogin={openLoginModal}
        onSubmit={async (data) => {
          await catalogService.submitClaim({
            listingId: job.id,
            listingTitle: job.title,
            listingSlug: job.slug,
            listingModel: "Job",
            claimantName: data.name,
            claimantEmail: data.email,
            countryCode: data.countryCode,
            claimantPhone: data.phone,
            verificationReason: data.reason,
            idProofImage: data.idProofImage,
          });
          showToast("Claim submitted and pending review! Check your email for 2-step verification instructions.");
        }}
      />
    </div>
  );
}
