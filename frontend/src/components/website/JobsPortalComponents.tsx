"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ChevronDown, Star, Briefcase, MapPin, Banknote, Laptop } from "lucide-react";
import { JobListing } from "@/types";
import { useAuth } from "@/providers/AuthProvider";
import { useToast } from "@/providers/ToastProvider";
import { slugController } from "@/controllers/slug.controller";
import { formatCurrency, daysAgo } from "@/utils/formatters";
import { SafeMediaImage } from "@/components/common/SafeMediaImage";
import { statService } from "@/services/stat.service";

/* ─── Key-Value item styled identically to AE JobCard IconKeyValue ─── */
function IconKeyValue({
  icon,
  label,
  value,
}: {
  icon?: React.ReactNode;
  label: string;
  value?: string | number;
}) {
  return (
    <div className="flex items-center gap-1.5 min-w-0">
      {icon && <span className="text-[#8C8C8C] shrink-0">{icon}</span>}
      <div className="text-[12px] leading-tight truncate">
        <span className="text-[#8C8C8C] mr-1">{label}:</span>
        <span className="font-semibold text-[#222222]">{value || "N/A"}</span>
      </div>
    </div>
  );
}

/* ─── Exact AE JobCard Port ─── */
export function AEJobCard({ data }: { data: JobListing }) {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      showToast("Please sign in to save jobs", "info");
    }
    const next = !saved;
    setSaved(next);
    showToast(next ? "Job saved to your shortlist!" : "Removed from saved jobs");
  };

  const rawPeriod = String(data.salaryPeriod || "monthly").toLowerCase();
  const periodSuffix =
    rawPeriod === "hourly"
      ? "/hr"
      : rawPeriod === "daily"
        ? "/day"
        : rawPeriod === "weekly"
          ? "/wk"
          : rawPeriod === "yearly" || rawPeriod === "annual"
            ? "/yr"
            : "/mo";

  const salaryText =
    data.salaryMin && data.salaryMax
      ? `${formatCurrency(data.salaryMin)} - ${formatCurrency(data.salaryMax)}${periodSuffix}`
      : data.salaryMin
      ? `${formatCurrency(data.salaryMin)}+${periodSuffix}`
      : data.salaryMax
      ? `Up to ${formatCurrency(data.salaryMax)}${periodSuffix}`
      : "Best in Industry";

  return (
    <Link
      href={slugController.getJobUrl(data.slug)}
      onClick={() => statService.trackEvent("job", data.slug, "click")}
      className="block rounded-xl border border-gray-200 bg-white px-4 py-3.5 hover:border-orange-300 hover:shadow-md transition-all duration-200 group"
    >
      {/* Top header row: Title + Company on left, Star + 44x44 Logo on right */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <h2 className="text-[15px] md:text-[16px] font-bold text-[#1A1A1A] group-hover:text-[#FF6E04] transition-colors truncate">
              {data.title}
            </h2>
            {Boolean((data as any).paid || (data as any).isFeatured) && (
              <span className="text-[10px] font-bold bg-orange-500 text-white px-2 py-0.5 rounded-md">
                Featured
              </span>
            )}
            {data.jobType && (
              <span className="text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-md capitalize">
                {String(data.jobType).replace(/-/g, " ")}
              </span>
            )}
          </div>
          <p className="text-[13px] font-semibold text-[#FF6E04] truncate">
            {data.companyName}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleSave}
            aria-label={saved ? "Unsave job" : "Save job"}
            className={`w-8 h-8 rounded-full border flex items-center justify-center transition cursor-pointer ${
              saved
                ? "border-amber-300 bg-amber-50 text-amber-500"
                : "border-gray-200 text-gray-400 hover:border-orange-300 hover:text-orange-500"
            }`}
          >
            <Star className="w-4 h-4" fill={saved ? "currentColor" : "none"} />
          </button>
          <div className="w-11 h-11 rounded-lg border border-gray-200 bg-white overflow-hidden flex items-center justify-center shrink-0">
            <SafeMediaImage
              src={data.companyLogo || data.images?.[0]}
              alt={data.companyName}
              className="w-full h-full object-cover"
              fallbackTextClassName="text-sm font-black text-orange-600 uppercase select-none"
            />
          </div>
        </div>
      </div>

      {/* Key Info row matching AE vertical dividers */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 mt-3">
        <IconKeyValue
          icon={<Briefcase className="w-3.5 h-3.5" />}
          label="Exp"
          value={data.experience || "1 - 3 Years"}
        />
        <span className="w-[1px] h-4 bg-gray-200 max-md:hidden" />
        <IconKeyValue
          icon={<MapPin className="w-3.5 h-3.5" />}
          label="Location"
          value={`${data.locality ? `${data.locality}, ` : ""}${data.city}`}
        />
        <span className="w-[1px] h-4 bg-gray-200 max-md:hidden" />
        <IconKeyValue
          icon={<Banknote className="w-3.5 h-3.5" />}
          label="Salary"
          value={salaryText}
        />
        <span className="w-[1px] h-4 bg-gray-200 max-md:hidden" />
        <IconKeyValue
          icon={<Laptop className="w-3.5 h-3.5" />}
          label="Work Mode"
          value={data.workMode || "On-site"}
        />
      </div>

      {/* Skills */}
      {data.skills && data.skills.length > 0 && (
        <div className="mt-2.5 max-md:hidden max-w-full overflow-hidden">
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
            {data.skills.slice(0, 6).map((skill, i) => (
              <React.Fragment key={skill}>
                <span className="text-[12px] text-[#1861BF] font-medium">{skill}</span>
                {i < Math.min(data.skills!.length, 6) - 1 && (
                  <span className="text-gray-300">&middot;</span>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      )}

      {/* Footer matching AE */}
      <div className="flex justify-between items-center mt-3 pt-2.5 border-t border-gray-100 text-[#8C8C8C] text-[11.5px] font-medium">
        <span className="flex items-center gap-3">
          <span>
            Total Position:{" "}
            <span className="font-semibold text-gray-700">{data.openings || 1}</span>
          </span>
          <span className="max-md:hidden">{daysAgo(data.createdAt)}</span>
        </span>
        <span className="text-[11px] font-semibold text-[#1861BF] group-hover:underline">
          View Details →
        </span>
      </div>
      <p className="md:hidden text-[#8C8C8C] text-[11px] font-medium mt-1.5">
        {daysAgo(data.createdAt)}
      </p>
    </Link>
  );
}

/* ─── Exact AE JobFilters Sidebar Accordion Port ─── */
export interface JobFilterSection {
  key: "jobType" | "workMode" | "salaryPeriod" | "city" | "sector";
  label: string;
  options: { label: string; value: string; count?: number }[];
}

export function AEJobFilters({
  sections,
  selected,
  onToggle,
  onClearAll,
}: {
  sections: JobFilterSection[];
  selected: Record<string, string[]>;
  onToggle: (sectionKey: string, value: string) => void;
  onClearAll: () => void;
}) {
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    jobType: true,
    workMode: true,
    salaryPeriod: true,
    city: true,
    sector: true,
  });

  const activeCount = Object.values(selected).reduce((acc, arr) => acc + arr.length, 0);

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-2xs">
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 bg-[#FAFAFA]">
        <h2 className="text-sm font-bold text-[#1A1A1A] flex items-center gap-2">
          All Filters
          {activeCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-[#FF6E04] text-white text-[10px] font-bold">
              {activeCount}
            </span>
          )}
        </h2>
        {activeCount > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="text-xs font-semibold text-[#FF6E04] hover:underline cursor-pointer"
          >
            Clear All
          </button>
        )}
      </div>

      <div className="divide-y divide-gray-100">
        {sections.map((section) => {
          const isOpen = openSections[section.key] !== false;
          const activeList = selected[section.key] || [];
          return (
            <div key={section.key} className="px-4 py-3">
              <button
                type="button"
                onClick={() =>
                  setOpenSections((prev) => ({ ...prev, [section.key]: !isOpen }))
                }
                className="w-full flex items-center justify-between text-left text-xs font-bold uppercase tracking-wide text-[#222222] cursor-pointer"
              >
                <span>{section.label}</span>
                <ChevronDown
                  className={`w-4 h-4 text-gray-500 transition-transform ${
                    isOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {isOpen && (
                <div className="mt-2.5 space-y-2 max-h-56 overflow-y-auto orange-scrollbar pr-1">
                  {section.options.map((opt, idx) => {
                    const checked = activeList.includes(opt.value);
                    return (
                      <label
                        key={`${section.key}-${opt.value}-${idx}`}
                        className="flex items-center justify-between text-xs cursor-pointer group"
                      >
                        <span className="flex items-center gap-2 text-gray-700 group-hover:text-black">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => onToggle(section.key, opt.value)}
                            className="w-3.5 h-3.5 accent-[#FF6E04] rounded border-gray-300 cursor-pointer"
                          />
                          <span className={checked ? "font-semibold text-[#FF6E04]" : ""}>
                            {opt.label}
                          </span>
                        </span>
                        {opt.count !== undefined && (
                          <span className="text-[11px] text-gray-400">({opt.count})</span>
                        )}
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
