"use client";

import React from "react";
import { AdditionalFieldConfig } from "./CategoryCatalogs";

export interface AdditionalInfoProps {
  additionalFields: AdditionalFieldConfig[];
  values: Record<string, string | string[]>;
  setValues: React.Dispatch<React.SetStateAction<Record<string, string | string[]>>>;
  errors?: Record<string, string>;
}

/**
 * Dynamic Category Additional Fields Renderer matching AE Forms/FormSections/AdditionalInfo.
 */
export default function AdditionalInfoSection({
  additionalFields,
  values,
  setValues,
  errors = {},
}: AdditionalInfoProps) {
  if (!additionalFields || additionalFields.length === 0) return null;

  const updateField = (id: string, val: string | string[]) => {
    setValues((prev) => ({ ...prev, [id]: val }));
  };

  const toggleCheckbox = (id: string, item: string) => {
    const cur = Array.isArray(values[id]) ? (values[id] as string[]) : [];
    const next = cur.includes(item) ? cur.filter((x) => x !== item) : [...cur, item];
    updateField(id, next);
  };

  return (
    <div className="space-y-5 mt-6 pt-5 border-t border-gray-200">
      <div>
        <h2 className="text-lg font-bold text-gray-800">Category Additional Details</h2>
        <p className="text-xs text-gray-500">
          Dynamic attributes tailored to your selected category for better search visibility.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {additionalFields.map((field) => {
          const val = values[field.id];
          const err = errors[field.id];

          if (field.type === "checkbox") {
            const selectedArr = Array.isArray(val) ? val : [];
            return (
              <div key={field.id} className="md:col-span-2 space-y-2">
                <label className="text-sm font-semibold text-gray-700 block">
                  {field.label} {field.required && <span className="text-red-500">*</span>}
                </label>
                <div className="flex flex-wrap gap-2">
                  {(field.checkboxItems || []).map((rawOpt: any, idx: number) => {
                    const opt =
                      typeof rawOpt === "string"
                        ? rawOpt
                        : String(rawOpt?.label ?? rawOpt?.value ?? rawOpt?.name ?? idx);
                    const active = selectedArr.includes(opt);
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => toggleCheckbox(field.id, opt)}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition cursor-pointer ${
                          active
                            ? "bg-orange-50 border-[#FF6E04] text-[#FF6E04]"
                            : "bg-white border-gray-300 text-gray-700 hover:bg-gray-50"
                        }`}
                      >
                        {active ? "✓ " : "+ "}
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {err && <p className="text-xs text-red-500">{err}</p>}
              </div>
            );
          }

          if (field.type === "dropdown") {
            return (
              <div key={field.id} className="space-y-1.5">
                <label className="text-sm font-semibold text-gray-700 block">
                  {field.label} {field.required && <span className="text-red-500">*</span>}
                </label>
                <select
                  value={typeof val === "string" ? val : ""}
                  onChange={(e) => updateField(field.id, e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white outline-none focus:ring-2 focus:ring-orange-400"
                >
                  <option value="">{field.placeholder || `Select ${field.label}`}</option>
                  {(field.dropdownItems || []).map((rawOpt: any, idx: number) => {
                    const opt =
                      typeof rawOpt === "string"
                        ? rawOpt
                        : String(rawOpt?.label ?? rawOpt?.value ?? rawOpt?.name ?? idx);
                    return (
                      <option key={`${opt}-${idx}`} value={opt}>
                        {opt}
                      </option>
                    );
                  })}
                </select>
                {err && <p className="text-xs text-red-500">{err}</p>}
              </div>
            );
          }

          if (field.type === "price") {
            return (
              <div key={field.id} className="space-y-1.5">
                <label className="text-sm font-semibold text-gray-700 block">
                  {field.label} (₹ INR) {field.required && <span className="text-red-500">*</span>}
                </label>
                <div className="flex items-center border border-gray-300 rounded-lg overflow-hidden bg-white focus-within:ring-2 focus-within:ring-orange-400">
                  <span className="px-3 py-2 bg-gray-50 border-r border-gray-200 text-xs font-bold text-gray-700">
                    ₹ INR
                  </span>
                  <input
                    type="number"
                    min="0"
                    placeholder={field.placeholder || "0"}
                    value={typeof val === "string" ? val : ""}
                    onChange={(e) => updateField(field.id, e.target.value)}
                    className="flex-1 px-3 py-2 text-sm outline-none bg-transparent"
                  />
                </div>
                {err && <p className="text-xs text-red-500">{err}</p>}
              </div>
            );
          }

          if (field.type === "textarea") {
            return (
              <div key={field.id} className="md:col-span-2 space-y-1.5">
                <label className="text-sm font-semibold text-gray-700 block">
                  {field.label} {field.required && <span className="text-red-500">*</span>}
                </label>
                <textarea
                  rows={3}
                  placeholder={field.placeholder || `Enter ${field.label}`}
                  value={typeof val === "string" ? val : ""}
                  onChange={(e) => updateField(field.id, e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-orange-400 resize-y"
                />
                {err && <p className="text-xs text-red-500">{err}</p>}
              </div>
            );
          }

          return (
            <div key={field.id} className="space-y-1.5">
              <label className="text-sm font-semibold text-gray-700 block">
                {field.label} {field.required && <span className="text-red-500">*</span>}
              </label>
              <input
                type={field.type === "number" ? "number" : "text"}
                placeholder={field.placeholder || `Enter ${field.label}`}
                value={typeof val === "string" ? val : ""}
                onChange={(e) => updateField(field.id, e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-orange-400"
              />
              {err && <p className="text-xs text-red-500">{err}</p>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
