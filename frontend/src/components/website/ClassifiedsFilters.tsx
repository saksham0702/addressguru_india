"use client";

import React, { useState } from "react";
import { Category, LocationCity } from "@/types";

/* ─── Exact AE bg-[#F5F5F5] Sticky Filter Sidebar for Marketplace & Properties ─── */
interface ClassifiedsFiltersProps {
  mode: "property" | "marketplace";
  categories?: Category[];
  propertyCategories?: string[];
  cities: LocationCity[];
  selectedCategories: string[];
  selectedCities: string[];
  selectedPurpose?: string;
  onToggleCategory: (catNameOrSlug: string) => void;
  onToggleCity: (cityName: string) => void;
  onChangePurpose?: (purpose: string) => void;
  onResetFilters: () => void;
}

export function ClassifiedsFilters({
  mode,
  categories = [],
  propertyCategories = ["Residential", "Commercial", "Land & Plots"],
  cities,
  selectedCategories,
  selectedCities,
  selectedPurpose = "",
  onToggleCategory,
  onToggleCity,
  onChangePurpose,
  onResetFilters,
}: ClassifiedsFiltersProps) {
  const [openSection, setOpenSection] = useState<string>("category");

  const hasActiveFilters =
    selectedCategories.length > 0 || selectedCities.length > 0 || !!selectedPurpose;

  const toggleSection = (sec: string) => {
    setOpenSection((prev) => (prev === sec ? "" : sec));
  };

  return (
    <aside className="bg-[#F5F5F5] w-full flex flex-col gap-2 text-[#4D4D4D] text-[13px] md:text-sm p-3.5 rounded-lg border border-gray-200/70">
      <div className="flex items-center justify-between border-b border-gray-200 pb-2 mb-1">
        <span className="font-bold text-gray-900 uppercase tracking-wide text-xs">
          Filters
        </span>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="text-xs font-semibold text-[#FF6E04] hover:underline cursor-pointer"
          >
            Reset All
          </button>
        )}
      </div>

      {/* Categories Accordion */}
      <div className="border-b border-gray-200 pb-3">
        <button
          type="button"
          onClick={() => toggleSection("category")}
          className="flex justify-between items-center w-full text-left font-bold text-[#222222] py-1 cursor-pointer"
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
          <div className="mt-2.5 space-y-2 max-h-64 overflow-y-auto orange-scrollbar pr-1">
            {mode === "property"
              ? propertyCategories.map((cat) => {
                  const checked = selectedCategories.includes(cat);
                  return (
                    <label
                      key={cat}
                      className="flex items-center gap-2 cursor-pointer text-[13px] hover:text-black"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggleCategory(cat)}
                        className="w-3.5 h-3.5 accent-[#FF6E04] cursor-pointer"
                      />
                      <span className={checked ? "font-semibold text-[#FF6E04]" : ""}>
                        {cat}
                      </span>
                    </label>
                  );
                })
              : categories.map((cat) => {
                  const checked = selectedCategories.includes(cat.name);
                  return (
                    <label
                      key={cat.id}
                      className="flex items-center justify-between gap-2 cursor-pointer text-[13px] hover:text-black"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => onToggleCategory(cat.name)}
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
                        <span className="text-[11px] text-gray-400">({cat.count})</span>
                      )}
                    </label>
                  );
                })}
          </div>
        )}
      </div>

      {/* Cities Accordion */}
      <div>
        <button
          type="button"
          onClick={() => toggleSection("cities")}
          className="flex justify-between items-center w-full text-left font-bold text-[#222222] py-1 cursor-pointer"
        >
          <span>CITIES (INDIA)</span>
          <svg
            width="10"
            height="6"
            viewBox="0 0 11 7"
            fill="none"
            className={`transition-transform duration-200 ${
              openSection === "cities" ? "rotate-180" : ""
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

        <div className="mt-2.5 space-y-2 max-h-64 overflow-y-auto orange-scrollbar pr-1">
          {cities.map((c) => {
            const checked = selectedCities.includes(c.name);
            return (
              <label
                key={c.id}
                className="flex items-center justify-between gap-2 cursor-pointer text-[13px] hover:text-black"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleCity(c.name)}
                    className="w-3.5 h-3.5 accent-[#FF6E04] shrink-0 cursor-pointer"
                  />
                  <span
                    className={`truncate ${
                      checked ? "font-semibold text-[#FF6E04]" : ""
                    }`}
                  >
                    {c.name}
                  </span>
                </span>
                {c.state && (
                  <span className="text-[10px] text-gray-400 truncate max-w-[90px]">
                    {c.state}
                  </span>
                )}
              </label>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
