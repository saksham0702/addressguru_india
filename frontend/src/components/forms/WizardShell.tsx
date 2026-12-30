"use client";

import React, { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Info,
  Lightbulb,
  Plus,
  RefreshCw,
  Save,
  X,
} from "lucide-react";
import FormNavbar from "./FormNavbar";
import FormSteps, { FormStep } from "./FormSteps";
import FormSuccessModal from "./FormSuccessModal";
import { AdditionalFieldConfig } from "./CategoryCatalogs";

export interface WizardShellProps {
  categoryName: string;
  subCategoryName?: string;
  fallbackBackHref: string;
  steps: FormStep[];
  currentStep: number;
  totalSteps: number;
  onStepClick?: (step: number) => void;
  onPrev: () => void;
  onNext: () => void;
  onSubmit: () => void;
  onSuccessClose?: () => void;
  onSaveDraft?: () => void;
  draftRestored?: boolean;
  onClearDraft?: () => void;
  submitting?: boolean;
  submitLabel?: string;
  rightSidebar?: React.ReactNode;
  children: React.ReactNode;
  successModal: {
    open: boolean;
    title: string;
    message: string;
    redirectTo: string;
  };
}

/**
 * Shared AE-style Full-Screen Multi-Step Form Shell for all 4 posting flows:
 * FormNavbar -> Stepper -> Card + Optional Posting Tips Sidebar -> Bottom Navigation + FormSuccessModal.
 */
export function WizardShell({
  categoryName,
  subCategoryName,
  fallbackBackHref,
  steps,
  currentStep,
  totalSteps,
  onStepClick,
  onPrev,
  onNext,
  onSubmit,
  onSaveDraft,
  draftRestored = false,
  onClearDraft,
  submitting = false,
  submitLabel = "Publish Listing",
  rightSidebar,
  children,
  successModal,
  onSuccessClose,
}: WizardShellProps) {
  const isLastStep = currentStep === totalSteps;

  return (
    <div className="min-h-screen bg-[#f8fafc] pb-14">
      <FormNavbar
        categoryName={categoryName}
        subCategoryName={subCategoryName}
        fallbackBackHref={fallbackBackHref}
      />

      <div className="w-full md:w-[88%] xl:w-[80%] max-w-[1320px] mx-auto px-3 sm:px-5 pt-6">
        {/* Stepper Bar */}
        <div className="mb-5">
          <FormSteps steps={steps} onStepClick={onStepClick} />
        </div>

        {/* Draft Restored Notice */}
        {draftRestored && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 bg-orange-50 border border-orange-200 text-orange-900 rounded-xl px-4 py-2.5 text-xs">
            <span className="flex items-center gap-2 font-medium">
              <Info size={14} className="text-[#FF6E04] shrink-0" />
              We restored your saved draft so you can pick up right where you left off.
            </span>
            {onClearDraft && (
              <button
                type="button"
                onClick={onClearDraft}
                className="text-[#FF6E04] font-bold hover:underline cursor-pointer"
              >
                Discard Draft &amp; Reset
              </button>
            )}
          </div>
        )}

        {/* Main Content + Optional Right Posting Tips Sidebar */}
        <div
          className={
            rightSidebar ? "grid grid-cols-1 lg:grid-cols-12 gap-6 items-start" : ""
          }
        >
          <div
            className={`${
              rightSidebar ? "lg:col-span-8" : "w-full"
            } bg-white rounded-2xl border border-gray-200 shadow-lg p-5 sm:p-8`}
          >
            {children}

            {/* Unified AE Footer Navigation */}
            <div className="mt-8 pt-6 border-t border-gray-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                {currentStep > 1 && (
                  <button
                    type="button"
                    onClick={onPrev}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 text-sm font-semibold transition cursor-pointer"
                  >
                    <ArrowLeft size={16} />
                    <span>Previous</span>
                  </button>
                )}

                {onSaveDraft && (
                  <button
                    type="button"
                    onClick={onSaveDraft}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-orange-200 bg-orange-50/70 hover:bg-orange-100 text-[#FF6E04] text-xs font-semibold transition cursor-pointer"
                  >
                    <Save size={14} />
                    <span>Save Draft</span>
                  </button>
                )}
              </div>

              <div className="ml-auto">
                {!isLastStep ? (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={onNext}
                    className="inline-flex items-center gap-2 px-7 py-2.5 rounded-xl bg-[#FF6E04] hover:bg-[#e56303] disabled:opacity-60 text-white text-sm font-bold shadow-md transition cursor-pointer"
                  >
                    <span>{submitting ? "Saving..." : "Save & Next"}</span>
                    <ArrowRight size={16} />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={onSubmit}
                    className="inline-flex items-center gap-2 px-8 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-bold shadow-md transition cursor-pointer"
                  >
                    <Check size={16} strokeWidth={3} />
                    <span>{submitting ? "Publishing..." : submitLabel}</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {rightSidebar && (
            <aside className="lg:col-span-4 lg:sticky lg:top-6 space-y-4">
              {rightSidebar}
            </aside>
          )}
        </div>
      </div>

      <FormSuccessModal
        open={successModal.open}
        onClose={onSuccessClose}
        title={successModal.title}
        message={successModal.message}
        redirectTo={successModal.redirectTo}
        autoRedirect
      />
    </div>
  );
}

/**
 * AE-style Category Banner at Top of Step 1 with Searchable Category Switcher Trigger.
 */
export function CategoryBannerHeader({
  icon,
  categoryName,
  label = "Selected Category",
  onChangeClick,
}: {
  icon?: string;
  categoryName: string;
  label?: string;
  onChangeClick: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-orange-50 via-white to-orange-50/40 border border-orange-200 rounded-xl px-4 py-3 mb-6">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-white border border-orange-200 flex items-center justify-center text-xl shadow-2xs">
          {icon || "🏷️"}
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">
            {label}
          </p>
          <p className="text-base font-bold text-gray-900">{categoryName}</p>
        </div>
      </div>

      <button
        type="button"
        onClick={onChangeClick}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-orange-50 border border-orange-300 text-[#FF6E04] text-xs font-bold transition cursor-pointer shadow-2xs"
      >
        <RefreshCw size={13} />
        <span>Change Category</span>
      </button>
    </div>
  );
}

/**
 * Reusable Dynamic String List / Tag Builder (for Facilities, Services, Courses, Skills, Requirements, Responsibilities).
 */
export function DynamicStringListField({
  label,
  required = false,
  items,
  onChange,
  suggestions = [],
  placeholder = "Add item and press Enter...",
  maxItems = 25,
  asBulletRows = false,
  error,
}: {
  label: string;
  required?: boolean;
  items: string[];
  onChange: (next: string[]) => void;
  suggestions?: string[];
  placeholder?: string;
  maxItems?: number;
  asBulletRows?: boolean;
  error?: string;
}) {
  const [draft, setDraft] = useState("");

  const addItem = (raw: string) => {
    const clean = raw.trim();
    if (!clean || items.length >= maxItems) return;
    if (items.some((x) => x.toLowerCase() === clean.toLowerCase())) {
      setDraft("");
      return;
    }
    onChange([...items, clean]);
    setDraft("");
  };

  const toggleSuggestion = (s: string) => {
    if (items.includes(s)) {
      onChange(items.filter((x) => x !== s));
    } else if (items.length < maxItems) {
      onChange([...items, s]);
    }
  };

  return (
    <div className="space-y-2.5">
      <label className="text-sm font-semibold text-gray-700 block">
        {label} {required && <span className="text-red-500">*</span>}
      </label>

      {suggestions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {suggestions.map((s) => {
            const active = items.includes(s);
            return (
              <button
                key={s}
                type="button"
                onClick={() => toggleSuggestion(s)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition cursor-pointer ${
                  active
                    ? "bg-orange-50 border-[#FF6E04] text-[#FF6E04]"
                    : "bg-white border-gray-300 text-gray-700 hover:bg-gray-50"
                }`}
              >
                {active ? "✓ " : "+ "}
                {s}
              </button>
            );
          })}
        </div>
      )}

      {/* Custom Input Adder */}
      <div className="flex gap-2">
        <input
          type="text"
          value={draft}
          placeholder={placeholder}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addItem(draft);
            }
          }}
          className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-xs sm:text-sm outline-none focus:border-[#FF6E04] focus:ring-2 focus:ring-orange-100"
        />
        <button
          type="button"
          onClick={() => addItem(draft)}
          className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold cursor-pointer"
        >
          <Plus size={14} /> Add
        </button>
      </div>

      {/* Selected Items Display */}
      {items.length > 0 && (
        <div
          className={
            asBulletRows
              ? "space-y-1.5 pt-1"
              : "flex flex-wrap gap-1.5 pt-1"
          }
        >
          {items.map((item) =>
            asBulletRows ? (
              <div
                key={item}
                className="flex items-center justify-between gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5 text-xs text-gray-800"
              >
                <span className="truncate">• {item}</span>
                <button
                  type="button"
                  onClick={() => onChange(items.filter((x) => x !== item))}
                  className="text-gray-400 hover:text-red-600 shrink-0 cursor-pointer"
                  aria-label="Remove item"
                >
                  <X size={13} />
                </button>
              </div>
            ) : (
              !suggestions.includes(item) && (
                <span
                  key={item}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-orange-100 text-[#FF6E04] text-xs font-semibold"
                >
                  <span>{item}</span>
                  <button
                    type="button"
                    onClick={() => onChange(items.filter((x) => x !== item))}
                    className="hover:text-red-600 cursor-pointer"
                  >
                    <X size={12} />
                  </button>
                </span>
              )
            )
          )}
        </div>
      )}

      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}

/**
 * Right Sidebar Posting Tips Card matching AE Marketplace & Property Posting Tips.
 */
export function PostingTipsCard({
  title,
  tips,
}: {
  title: string;
  tips: { heading: string; text: string }[];
}) {
  return (
    <div className="bg-white border border-orange-200 rounded-2xl p-5 shadow-xs space-y-4">
      <div className="flex items-center gap-2.5 pb-3 border-b border-orange-100">
        <div className="w-8 h-8 rounded-full bg-orange-100 text-[#FF6E04] flex items-center justify-center shrink-0">
          <Lightbulb size={17} />
        </div>
        <div>
          <h3 className="text-sm font-bold text-gray-900">{title}</h3>
          <p className="text-[11px] text-gray-500">Quick checklist for faster approval</p>
        </div>
      </div>

      <div className="space-y-3">
        {tips.map((tip) => (
          <div key={tip.heading} className="bg-orange-50/40 border border-orange-100/80 rounded-xl p-3">
            <h4 className="text-xs font-bold text-gray-800 mb-1">{tip.heading}</h4>
            <p className="text-xs text-gray-600 leading-relaxed">{tip.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Validates all required fields inside any `AdditionalFieldConfig[]` array cleanly.
 */
export function validateAdditionalFields(
  fields: AdditionalFieldConfig[],
  values: Record<string, string | string[]>
): Record<string, string> {
  const errs: Record<string, string> = {};
  for (const field of fields) {
    if (!field.required) continue;
    const val = values[field.id];
    if (Array.isArray(val)) {
      if (val.length === 0) errs[field.id] = `${field.label} is required`;
    } else if (!val || !String(val).trim()) {
      errs[field.id] = `${field.label} is required`;
    }
  }
  return errs;
}

/**
 * Smoothly scrolls to the first visible validation error in the active form step.
 */
export function scrollToFirstError(): void {
  if (typeof window === "undefined") return;
  requestAnimationFrame(() => {
    const target =
      document.querySelector('[data-error="true"]') ||
      document.querySelector(".border-red-500, .border-red-400, .text-red-600, .text-red-500");
    if (target instanceof HTMLElement) {
      target.scrollIntoView({ behavior: "smooth", block: "center" });
      const focusable = target.querySelector("input, textarea, select") || target;
      if (focusable instanceof HTMLElement && typeof focusable.focus === "function") {
        focusable.focus({ preventScroll: true });
      }
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  });
}
