"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Search, Briefcase, Sparkles, SlidersHorizontal, X } from "lucide-react";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { useAuth } from "@/providers/AuthProvider";
import { jobService, JobMetaOption } from "@/services/job.service";
import { JobListing } from "@/types";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";
import { AEJobCard, AEJobFilters, JobFilterSection } from "@/components/website/JobsPortalComponents";

const PER_PAGE = 20;

export default function JobsPage() {
  const { cities } = useClassifieds();
  const { city } = useAuth();

  const [jobs, setJobs] = useState<JobListing[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [jobTypesMeta, setJobTypesMeta] = useState<JobMetaOption[]>([]);
  const [jobPeriodsMeta, setJobPeriodsMeta] = useState<JobMetaOption[]>([]);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selected, setSelected] = useState<Record<string, string[]>>({
    jobType: [],
    workMode: [],
    salaryPeriod: [],
    city: [],
  });
  const [page, setPage] = useState(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  // Load live job types & salary periods from DB (/api/v1/jobs/meta)
  useEffect(() => {
    let active = true;
    jobService
      .getJobMeta()
      .then((meta) => {
        if (!active) return;
        setJobTypesMeta(meta.jobTypes || []);
        setJobPeriodsMeta(meta.jobPeriods || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const activeJobType = selected.jobType[0];
  const activeWorkMode = selected.workMode[0];
  const activePeriod = selected.salaryPeriod[0];
  const activeCity = selected.city[0];
  const activeCitySlug = activeCity
    ? cities.find((c) => c.name === activeCity || c.slug === activeCity)?.slug || activeCity
    : undefined;

  // Load approved, published, paid-first jobs via server-side pagination
  useEffect(() => {
    let active = true;
    setLoading(true);

    jobService
      .getJobs({
        status: "APPROVED",
        isPublished: true,
        jobType: activeJobType,
        workMode: activeWorkMode,
        salaryPeriod: activePeriod,
        city: activeCitySlug,
        search: debouncedSearch || undefined,
        page,
        limit: PER_PAGE,
      })
      .then((res) => {
        if (!active) return;
        setJobs(Array.isArray(res.jobs) ? res.jobs : []);
        setTotalItems(res.total || 0);
        setTotalPages(Math.max(1, res.totalPages || 1));
      })
      .catch(() => {
        if (active) {
          setJobs([]);
          setTotalItems(0);
          setTotalPages(1);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeJobType, activeWorkMode, activePeriod, activeCitySlug, debouncedSearch, page]);

  const filterSections: JobFilterSection[] = useMemo(() => {
    const typeOptions =
      jobTypesMeta.length > 0
        ? jobTypesMeta.map((t) => ({ label: t.name, value: t.slug }))
        : [
            { label: "Full-time", value: "full-time" },
            { label: "Part-time", value: "part-time" },
            { label: "Contract", value: "contract" },
            { label: "Temporary", value: "temporary" },
            { label: "Remote", value: "remote" },
          ];

    const periodOptions =
      jobPeriodsMeta.length > 0
        ? jobPeriodsMeta.map((p) => ({ label: p.name, value: p.slug }))
        : [
            { label: "Hourly", value: "hourly" },
            { label: "Weekly", value: "weekly" },
            { label: "Monthly", value: "monthly" },
            { label: "Yearly", value: "yearly" },
          ];

    const seenCities = new Set<string>();
    const cityOptions: { label: string; value: string }[] = [];
    for (const c of cities) {
      const key = (c.slug || c.name || "").trim().toLowerCase();
      if (!key || seenCities.has(key)) continue;
      seenCities.add(key);
      cityOptions.push({ label: c.name, value: c.slug || c.name });
      if (cityOptions.length >= 60) break;
    }

    const list: JobFilterSection[] = [
      { key: "jobType", label: "Job Type", options: typeOptions },
      {
        key: "workMode",
        label: "Work Mode",
        options: [
          { label: "On-site", value: "on-site" },
          { label: "Remote", value: "remote" },
          { label: "Hybrid", value: "hybrid" },
        ],
      },
      { key: "salaryPeriod", label: "Salary Period", options: periodOptions },
      { key: "city", label: "Location / City", options: cityOptions },
    ];
    return list.filter((s) => s.options.length > 0);
  }, [jobTypesMeta, jobPeriodsMeta, cities]);

  const safePage = Math.min(page, totalPages);

  const toggleFilter = (key: string, value: string) => {
    setPage(1);
    setSelected((prev) => {
      const cur = prev[key] || [];
      const next = cur.includes(value) ? [] : [value];
      return { ...prev, [key]: next };
    });
  };

  const clearAll = () => {
    setPage(1);
    setSearch("");
    setSelected({ jobType: [], workMode: [], salaryPeriod: [], city: [] });
  };

  return (
    <div className="bg-white min-h-screen pb-14">
      <div className="w-full mx-auto px-2.5 md:px-4 pt-2 md:pt-4">
        {/* Sticky Desktop Header */}
        <div className="md:sticky md:top-[70px] z-30 bg-white pt-1 pb-2 relative">
          <Breadcrumbs items={[{ label: `Jobs in ${city || "India"}` }]} />

          <div className="mt-2 mb-2 bg-white rounded-lg border-0 p-0 md:border md:border-gray-200 md:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 md:gap-4 md:shadow-2xs">
            <div>
              <h1 className="text-[17px] md:text-xl font-bold text-[#1A1A1A] flex items-center gap-2">
                <Briefcase className="w-4 h-4 md:w-5 md:h-5 text-[#FF6E04] shrink-0" />
                <span>Jobs &amp; Vacancies Across India</span>
              </h1>
              <p className="text-xs text-gray-500 mt-0.5">
                Showing <span className="font-bold text-gray-900">{totalItems}</span> verified openings across top Indian companies
              </p>
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto">
              <div className="relative flex-1 hidden md:block md:w-80">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search role, skill, company or locality..."
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-gray-300 focus:outline-none focus:border-[#FF6E04] bg-gray-50"
                />
              </div>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="md:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-gray-300 bg-white text-xs font-semibold text-gray-700"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Filters
              </button>
            </div>
          </div>

          <div className="hidden md:block pointer-events-none absolute left-0 right-0 -bottom-4 h-5 bg-gradient-to-b from-[#F8F7F7] via-[#F8F7F7]/85 to-transparent" />
        </div>

        {/* Exact AE 3-Column Layout: 24% Sticky Filters | Center JobCards | 23% Sticky Ads */}
        <div className="flex gap-5 items-start mt-2">
          {/* Left Accordion Filters (Desktop Sticky) */}
          <div className="w-[24%] max-md:hidden sticky top-[195px] self-start max-h-[calc(100vh-210px)] overflow-y-auto orange-scrollbar">
            <AEJobFilters
              sections={filterSections}
              selected={selected}
              onToggle={toggleFilter}
              onClearAll={clearAll}
            />
          </div>

          {/* Center Job Cards Stack */}
          <div className="flex-1 min-w-0 flex flex-col gap-3">
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="h-40 rounded-xl bg-white border border-gray-200 animate-pulse"
                />
              ))
            ) : jobs.length > 0 ? (
              <>
                {jobs.map((job) => (
                  <AEJobCard key={job.id} data={job} />
                ))}

                {/* Windowed Pagination Footer */}
                {totalPages > 1 && (
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white border border-gray-200 rounded-xl px-4 py-3 mt-1">
                    <p className="text-xs text-gray-500">
                      Showing{" "}
                      <span className="font-semibold text-gray-800">
                        {(safePage - 1) * PER_PAGE + 1}
                      </span>{" "}
                      to{" "}
                      <span className="font-semibold text-gray-800">
                        {Math.min(safePage * PER_PAGE, totalItems)}
                      </span>{" "}
                      of <span className="font-semibold text-gray-800">{totalItems}</span> jobs
                    </p>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={safePage === 1}
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        className="px-3 py-1 text-xs font-semibold rounded-lg border border-gray-300 bg-white disabled:opacity-40 cursor-pointer"
                      >
                        Prev
                      </button>
                      {Array.from(
                        { length: Math.min(7, totalPages) },
                        (_, i) => Math.max(1, Math.min(totalPages - 6, safePage - 3)) + i
                      )
                        .filter((p) => p >= 1 && p <= totalPages)
                        .map((p) => (
                          <button
                            key={p}
                            type="button"
                            onClick={() => setPage(p)}
                            className={`w-8 h-8 text-xs font-bold rounded-lg border cursor-pointer ${
                              safePage === p
                                ? "bg-[#FF6E04] border-[#FF6E04] text-white"
                                : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                            }`}
                          >
                            {p}
                          </button>
                        ))}
                      <button
                        type="button"
                        disabled={safePage === totalPages}
                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                        className="px-3 py-1 text-xs font-semibold rounded-lg border border-gray-300 bg-white disabled:opacity-40 cursor-pointer"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="bg-white rounded-xl border border-gray-200 p-10 text-center space-y-3">
                <p className="text-sm font-bold text-gray-800">No jobs match your filters</p>
                <p className="text-xs text-gray-500">
                  Try clearing some filters or searching another role/city.
                </p>
                <button
                  type="button"
                  onClick={clearAll}
                  className="px-5 py-2 rounded-lg bg-[#FF6E04] text-white text-xs font-bold cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            )}
          </div>

          {/* Right Ads & Hire CTA Column (AE Sticky) */}
          <div className="w-[23%] max-lg:hidden flex flex-col gap-3 sticky top-[195px] self-start">
            <div className="bg-[#DAECFD] rounded-xl p-4 border border-blue-200/70 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#1861BF] uppercase">
                <Sparkles className="w-3.5 h-3.5" /> For Employers
              </div>
              <h3 className="text-sm font-bold text-[#1A1A1A] leading-snug">
                Looking to Hire Skilled Talent Across India?
              </h3>
              <p className="text-xs text-gray-600">
                Publish your vacancy on AddressGuru India and receive direct candidate applications.
              </p>
              <Link
                href="/dashboard/jobs-listing"
                className="inline-block w-full text-center py-2 rounded-lg bg-[#FF6E04] hover:bg-orange-600 text-white text-xs font-bold shadow-xs transition"
              >
                POST A JOB FREE
              </Link>
            </div>

            <Link
              href="/our-plans"
              className="block rounded-xl overflow-hidden border border-gray-200 bg-white shadow-2xs"
            >
              <img src="/assets/jobsad1.png" alt="Featured Hiring" className="w-full h-auto" />
            </Link>

            <Link
              href="/advertise"
              className="block rounded-xl overflow-hidden border border-gray-200 bg-white shadow-2xs"
            >
              <img src="/assets/jobsad2.png" alt="Advertise Opening" className="w-full h-auto" />
            </Link>
          </div>
        </div>
      </div>

      {/* Mobile Filters Drawer */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex justify-end md:hidden"
          onClick={() => setMobileFiltersOpen(false)}
        >
          <div
            className="w-80 max-w-full bg-white h-full p-4 overflow-y-auto space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b pb-2">
              <span className="text-sm font-bold">Filter Jobs</span>
              <button type="button" onClick={() => setMobileFiltersOpen(false)} className="p-1">
                <X className="w-4 h-4" />
              </button>
            </div>
            <AEJobFilters
              sections={filterSections}
              selected={selected}
              onToggle={toggleFilter}
              onClearAll={clearAll}
            />
          </div>
        </div>
      )}
    </div>
  );
}
