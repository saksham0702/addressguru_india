"use client";

import React, { useState } from "react";
import { Category } from "@/types";

/* ─── Compact Category-Only Sticky Filter Sidebar for Marketplace & Properties ─── */
interface ClassifiedsFiltersProps {
  mode: "property" | "marketplace";
  categories?: Category[];
  propertyCategories?: string[];
  selectedCategories: string[];
  selectedPurpose?: string;
  selectedCondition?: string;
  conditions?: string[];
  onToggleCategory: (catNameOrSlug: string) => void;
  onChangePurpose?: (purpose: string) => void;
  onChangeCondition?: (condition: string) => void;
  onResetFilters: () => void;
}

export function ClassifiedsFilters({
  mode,
  categories = [],
  propertyCategories = ["Residential", "Commercial", "Lands & Plots", "PG & Hostel"],
  selectedCategories,
  selectedPurpose = "",
  selectedCondition = "",
  conditions = [],
  onToggleCategory,
  onChangePurpose,
  onChangeCondition,
  onResetFilters,
}: ClassifiedsFiltersProps) {
  const [openSection, setOpenSection] = useState<string>("category");

  const hasActiveFilters =
    selectedCategories.length > 0 || !!selectedPurpose || !!selectedCondition;

  const toggleSection = (sec: string) => {
    setOpenSection((prev) => (prev === sec ? "" : sec));
  };

  return (
    <aside className="bg-[#F5F5F5] w-full flex flex-col gap-2 text-[#4D4D4D] text-[13px] p-3 rounded-lg border border-gray-200/70">
      <div className="flex items-center justify-between border-b border-gray-200 pb-2 mb-0.5">
        <span className="font-bold text-gray-900 uppercase tracking-wide text-[11px]">
          Filters
        </span>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="text-[11px] font-semibold text-[#FF6E04] hover:underline cursor-pointer"
          >
            Reset
          </button>
        )}
      </div>

      {/* Purpose Filter (shown on mobile drawer for Properties) */}
      {mode === "property" && onChangePurpose && (
        <div className="md:hidden border-b border-gray-200 pb-2.5">
          <p className="font-bold text-[#222222] text-xs mb-2">PURPOSE</p>
          <div className="flex flex-wrap gap-1.5">
            {["", "For Sale", "For Rent", "For Lease"].map((p) => {
              const active = selectedPurpose === p;
              return (
                <button
                  key={p || "all"}
                  type="button"
                  onClick={() => onChangePurpose(p)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border cursor-pointer ${
                    active
                      ? "bg-[#FF6E04] border-[#FF6E04] text-white"
                      : "bg-white border-gray-200 text-gray-700"
                  }`}
                >
                  {p || "All"}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Categories Accordion (NO city filter — per user requirement) */}
      <div className={mode === "marketplace" && conditions.length > 0 ? "border-b border-gray-200 pb-2.5" : ""}>
        <button
          type="button"
          onClick={() => toggleSection("category")}
          className="flex justify-between items-center w-full text-left font-bold text-[#222222] text-xs py-1 cursor-pointer"
        >
          <span>{mode === "property" ? "PROPERTY TYPE" : "CATEGORIES"}</span>
          <svg
            width="10"
            height="6"
            viewBox="0 0 11 7"
            fill="none"
            className={`transition-transform duration-200 ${
              openSection === "category" ? "rotate-180" : ""
            }`}
          >
            <path
              d="M9.67 1.17L5.17 5.67L0.67 1.17"
              stroke="#222222"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        {openSection === "category" && (
          <div className="mt-2 space-y-1.5 max-h-[65vh] overflow-y-auto orange-scrollbar pr-1">
            {mode === "property"
              ? propertyCategories.map((cat) => {
                  const checked = selectedCategories.includes(cat);
                  return (
                    <label
                      key={cat}
                      className="flex items-center gap-2 cursor-pointer text-xs hover:text-black py-0.5"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggleCategory(cat)}
                        className="w-3.5 h-3.5 accent-[#FF6E04] shrink-0 cursor-pointer"
                      />
                      <span className={`truncate ${checked ? "font-semibold text-[#FF6E04]" : ""}`}>
                        {cat}
                      </span>
                    </label>
                  );
                })
              : categories.map((cat) => {
                  const checked = selectedCategories.includes(cat.slug) || selectedCategories.includes(cat.name);
                  return (
                    <label
                      key={cat.id}
                      className="flex items-center justify-between gap-2 cursor-pointer text-xs hover:text-black py-0.5"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => onToggleCategory(cat.slug)}
                          className="w-3.5 h-3.5 accent-[#FF6E04] shrink-0 cursor-pointer"
                        />
                        <span
                          className={`truncate ${
                            checked ? "font-semibold text-[#FF6E04]" : ""
                          }`}
                        >
                          {cat.name}
                        </span>
                      </span>
                      {cat.count != null && (
                        <span className="text-[10px] text-gray-400">({cat.count})</span>
                      )}
                    </label>
                  );
                })}
          </div>
        )}
      </div>

      {/* Optional Condition Filter for Marketplace */}
      {mode === "marketplace" && conditions.length > 0 && onChangeCondition && (
        <div className="pt-1">
          <p className="font-bold text-[#222222] text-xs mb-2">CONDITION</p>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => onChangeCondition("")}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border cursor-pointer ${
                !selectedCondition
                  ? "bg-[#FF6E04] border-[#FF6E04] text-white"
                  : "bg-white border-gray-200 text-gray-700"
              }`}
            >
              All
            </button>
            {conditions.map((cond) => {
              const active = selectedCondition.toLowerCase() === cond.toLowerCase();
              return (
                <button
                  key={cond}
                  type="button"
                  onClick={() => onChangeCondition(cond.toLowerCase())}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border cursor-pointer ${
                    active
                      ? "bg-[#FF6E04] border-[#FF6E04] text-white"
                      : "bg-white border-gray-200 text-gray-700"
                  }`}
                >
                  {cond}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </aside>
  );
}
