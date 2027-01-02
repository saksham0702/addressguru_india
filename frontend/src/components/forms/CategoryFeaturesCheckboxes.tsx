"use client";

import React from "react";
import { Check } from "lucide-react";
import { apiClient } from "@/lib/http/apiClient";
import { AdditionalFieldConfig, AdditionalFieldType } from "@/components/forms/CategoryCatalogs";

export interface CategoryFeatureOption {
  id: number;
  name: string;
  slug?: string;
  type?: string;
  iconSvg?: string | null;
}

export interface CategoryFeaturesAndFieldsResult {
  facilities: CategoryFeatureOption[];
  services: CategoryFeatureOption[];
  courses: CategoryFeatureOption[];
  paymentModes: CategoryFeatureOption[];
  additionalFields: AdditionalFieldConfig[];
}

export const EMPTY_SELECTED_FEATURE_IDS: SelectedFeatureIdsState = {
  facilities: [],
  services: [],
  courses: [],
  paymentModes: [],
};

const ALLOWED_FIELD_TYPES: AdditionalFieldType[] = [
  "text",
  "textarea",
  "number",
  "price",
  "dropdown",
  "checkbox",
];

function normalizeFeatureList(arr: unknown): CategoryFeatureOption[] {
  if (!Array.isArray(arr)) return [];
  return arr
    .map((x) => {
      if (x && typeof x === "object") {
        const obj = x as Record<string, unknown>;
        const name = String(obj.name || obj.label || "").trim();
        const id = Number(obj.id || 0);
        return name ? { id, name } : null;
      }
      if (typeof x === "string" && x.trim()) {
        return { id: 0, name: x.trim() };
      }
      return null;
    })
    .filter((x): x is CategoryFeatureOption => Boolean(x));
}

/**
 * Fetches DB-backed facilities, services, courses, payment modes, and
 * additional fields for a category slug.
 */
export async function fetchCategoryFieldsAndFeatures(
  slug: string,
  options?: { subCategorySlug?: string; excludeLabels?: string[] }
): Promise<CategoryFeaturesAndFieldsResult> {
  const res = await apiClient.get<Record<string, unknown>>(
    `/businesses/category/slug/${slug}/fields-and-features`,
    {
      ...(options?.subCategorySlug ? { subCategorySlug: options.subCategorySlug } : {}),
      isInsideForm: true,
    }
  );
  const excluded = new Set((options?.excludeLabels || []).map((l) => l.toLowerCase()));
  const rawFields = Array.isArray(res?.additionalFields) ? res.additionalFields : [];
  const additionalFields: AdditionalFieldConfig[] = rawFields
    .filter((f: unknown): f is Record<string, unknown> => {
      if (!f || typeof f !== "object") return false;
      const label = String((f as Record<string, unknown>).fieldLabel || "").trim();
      return Boolean(label) && !excluded.has(label.toLowerCase());
    })
    .map((f) => {
      const rawType = String(f.fieldType || "text").toLowerCase();
      const type: AdditionalFieldType = ALLOWED_FIELD_TYPES.includes(rawType as AdditionalFieldType)
        ? (rawType as AdditionalFieldType)
        : "text";
      return {
        id: String(f.id ?? f.fieldLabel),
        label: String(f.fieldLabel),
        type,
        placeholder: typeof f.placeholder === "string" ? f.placeholder : undefined,
        required: Boolean(f.isRequired),
        dropdownItems: Array.isArray(f.dropdownItems) ? (f.dropdownItems as string[]) : undefined,
        checkboxItems: Array.isArray(f.checkboxItems) ? (f.checkboxItems as string[]) : undefined,
      };
    });

  return {
    facilities: normalizeFeatureList(res?.facilities),
    services: normalizeFeatureList(res?.services),
    courses: normalizeFeatureList(res?.courses),
    paymentModes: normalizeFeatureList(res?.paymentModes),
    additionalFields,
  };
}

function toPositiveIdList(arr: unknown): number[] {
  if (!Array.isArray(arr)) return [];
  return Array.from(
    new Set(arr.map((v) => Number(v)).filter((n) => Number.isInteger(n) && n > 0))
  );
}

/**
 * Extracts persisted feature IDs from `additionalFields._selectedFeatureIds`
 * (and optional top-level `paymentModes`) while keeping the map clean for inputs.
 */
export function extractSelectedFeatureIds(
  afObj: Record<string, unknown>,
  topLevelPaymentModes?: unknown
): { selectedFeatureIds: SelectedFeatureIdsState; cleanAdditionalFields: Record<string, string | string[]> } {
  const rawStored =
    afObj._selectedFeatureIds && typeof afObj._selectedFeatureIds === "object"
      ? (afObj._selectedFeatureIds as Record<string, unknown>)
      : {};
  const paymentFromTop = toPositiveIdList(topLevelPaymentModes);
  const selectedFeatureIds: SelectedFeatureIdsState = {
    facilities: toPositiveIdList(rawStored.facilities),
    services: toPositiveIdList(rawStored.services),
    courses: toPositiveIdList(rawStored.courses),
    paymentModes: paymentFromTop.length > 0 ? paymentFromTop : toPositiveIdList(rawStored.paymentModes),
  };

  const cleanAdditionalFields: Record<string, string | string[]> = {};
  Object.entries(afObj).forEach(([k, v]) => {
    if (k === "_selectedFeatureIds") return;
    if (typeof v === "string" || Array.isArray(v)) {
      cleanAdditionalFields[k] = v as string | string[];
    }
  });

  return { selectedFeatureIds, cleanAdditionalFields };
}

/**
 * Merges selected feature IDs into an additionalFields payload under `_selectedFeatureIds`.
 */
export function mergeSelectedFeatureIds(
  afObj: Record<string, unknown>,
  selected: SelectedFeatureIdsState
): Record<string, unknown> {
  const cleaned = {
    facilities: toPositiveIdList(selected.facilities),
    services: toPositiveIdList(selected.services),
    courses: toPositiveIdList(selected.courses),
    paymentModes: toPositiveIdList(selected.paymentModes),
  };
  const hasAny =
    cleaned.facilities.length > 0 ||
    cleaned.services.length > 0 ||
    cleaned.courses.length > 0 ||
    cleaned.paymentModes.length > 0;
  return {
    ...afObj,
    ...(hasAny ? { _selectedFeatureIds: cleaned } : {}),
  };
}

export interface CategoryFeaturesPayload {
  facilities: CategoryFeatureOption[];
  services: CategoryFeatureOption[];
  courses: CategoryFeatureOption[];
  paymentModes: CategoryFeatureOption[];
}

export interface SelectedFeatureIdsState {
  facilities: number[];
  services: number[];
  courses: number[];
  paymentModes: number[];
}

interface CategoryFeaturesCheckboxesProps {
  options: CategoryFeaturesPayload;
  selected: SelectedFeatureIdsState;
  onChange: React.Dispatch<React.SetStateAction<SelectedFeatureIdsState>>;
  errors?: Record<string, string>;
  clearError?: (key: string) => void;
  requiredSections?: Partial<Record<keyof SelectedFeatureIdsState, boolean>>;
}

interface FeatureSectionConfig {
  key: keyof SelectedFeatureIdsState;
  title: string;
  gridClass: string;
}

const FEATURE_SECTIONS: FeatureSectionConfig[] = [
  { key: "facilities", title: "Facilities", gridClass: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" },
  { key: "services", title: "Services", gridClass: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" },
  { key: "courses", title: "Courses", gridClass: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" },
  { key: "paymentModes", title: "Payment Modes", gridClass: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4" },
];

/**
 * Renders DB-backed checkbox grids for category Facilities, Services, Courses,
 * and Payment Modes, storing and toggling exact numeric database IDs.
 */
export function CategoryFeaturesCheckboxes({
  options,
  selected,
  onChange,
  errors = {},
  clearError,
  requiredSections = {},
}: CategoryFeaturesCheckboxesProps) {
  const toggleId = (sectionKey: keyof SelectedFeatureIdsState, id: number) => {
    onChange((prev) => {
      const current = prev[sectionKey] || [];
      const exists = current.includes(id);
      const nextList = exists ? current.filter((item) => item !== id) : [...current, id];
      return { ...prev, [sectionKey]: nextList };
    });
    if (clearError) clearError(sectionKey);
  };

  const visibleSections = FEATURE_SECTIONS.filter(
    (section) => Array.isArray(options[section.key]) && options[section.key].length > 0
  );

  if (visibleSections.length === 0) return null;

  return (
    <div className="space-y-6">
      {visibleSections.map((section) => {
        const items = options[section.key];
        const selectedIds = selected[section.key] || [];
        const isRequired = Boolean(requiredSections[section.key]);
        const errorMsg = errors[section.key];

        return (
          <div key={section.key}>
            <div className="flex items-center justify-between mb-2.5">
              <label className="text-sm font-semibold text-gray-800">
                {section.title}{" "}
                {isRequired && <span className="text-red-500">*</span>}
              </label>
              {selectedIds.length > 0 && (
                <span className="text-xs font-medium text-[#FF6E04] bg-orange-50 px-2 py-0.5 rounded-full">
                  {selectedIds.length} selected
                </span>
              )}
            </div>

            <div className={`grid ${section.gridClass} gap-3`}>
              {items.map((item) => {
                const isChecked = selectedIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleId(section.key, item.id)}
                    aria-pressed={isChecked}
                    className={`flex items-center gap-2.5 text-left px-3 py-2.5 rounded-lg border text-sm transition-all cursor-pointer ${
                      isChecked
                        ? "border-[#FF6E04] bg-orange-50/70 text-gray-900 font-medium shadow-xs"
                        : "border-gray-200 bg-white text-gray-700 hover:border-orange-300 hover:bg-orange-50/20"
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 border transition-colors ${
                        isChecked
                          ? "bg-[#FF6E04] border-[#FF6E04] text-white"
                          : "border-gray-300 bg-white"
                      }`}
                    >
                      {isChecked && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                    </span>
                    <span className="truncate leading-snug">{item.name}</span>
                  </button>
                );
              })}
            </div>

            {errorMsg && <p className="text-xs text-red-500 mt-1.5">{errorMsg}</p>}
          </div>
        );
      })}
    </div>
  );
}
