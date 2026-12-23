"use client";

import React from "react";
import { Check, X, Clock, Sparkles } from "lucide-react";
import { Plan } from "@/types";
import { formatCurrency } from "@/utils/formatters";

interface ComparisonRow {
  key: string;
  label: string;
  getValue: (plan: Plan) => boolean | string | undefined;
}

const COMPARISON_ROWS: ComparisonRow[] = [
  { key: "profile", label: "Verified Business Page (/{slug})", getValue: () => true },
  {
    key: "trusted",
    label: "AddressGuru Trusted Badge",
    getValue: (p) => Boolean(p.flags?.trustedBadge),
  },
  {
    key: "highlight",
    label: "Highlighted Card Border in Listings",
    getValue: (p) => Boolean(p.flags?.highlightBadge),
  },
  {
    key: "website",
    label: "Website & Social Links",
    getValue: (p) => Boolean(p.flags?.websiteLinkAllowed),
  },
  {
    key: "leads",
    label: "Direct Lead Enquiry Form",
    getValue: (p) => Boolean(p.flags?.leadEnquiryForm),
  },
  {
    key: "top_rank",
    label: "Priority City Search Placement",
    getValue: (p) => Boolean(p.flags?.topSearchPlacement),
  },
  {
    key: "photos",
    label: "Photo Gallery Allowance",
    getValue: (p) =>
      p.theme === "platinum"
        ? "Unlimited + Banner"
        : p.theme === "gold"
        ? "Unlimited"
        : p.theme === "standard"
        ? "Up to 10"
        : "Up to 3",
  },
  {
    key: "support",
    label: "Account & SEO Onboarding Support",
    getValue: (p) => (p.theme === "gold" || p.theme === "platinum" ? "Dedicated" : false),
  },
];

function Cell({ value }: { value?: boolean | string }) {
  if (value === undefined || value === null) {
    return <span className="text-slate-300 font-light">—</span>;
  }
  if (typeof value === "boolean") {
    return value ? (
      <Check size={18} className="inline-block text-green-600" strokeWidth={2.75} />
    ) : (
      <X size={18} className="inline-block text-red-500" strokeWidth={2.75} />
    );
  }
  return (
    <span className="inline-block text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 border border-slate-200/80">
      {value}
    </span>
  );
}

function PriceBlock({ plan }: { plan: Plan }) {
  const isFree = !plan.price || plan.price === 0;
  if (isFree) {
    return <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight text-center">FREE</div>;
  }
  return (
    <div className="text-center">
      <div className="text-2xl sm:text-3xl font-black text-slate-900 flex items-baseline gap-1.5 justify-center tracking-tight">
        <span>{formatCurrency(plan.price)}</span>
        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
          / {plan.billingPeriod === "yearly" ? "Year" : plan.billingPeriod}
        </span>
      </div>
    </div>
  );
}

interface PricingTableProps {
  plans: Plan[];
  selectedPlanId?: string;
  onSelect?: (plan: Plan) => void;
  title?: string;
  subTitle?: string;
}

/**
 * AE-matched sticky comparison PricingTable (desktop matrix + responsive mobile cards).
 */
export function PricingTable({
  plans,
  selectedPlanId,
  onSelect,
  title = "Listing Plans",
  subTitle = "Boost your business visibility with verified leads across India",
}: PricingTableProps) {
  if (!plans?.length) {
    return <div className="flex items-center justify-center py-16 text-slate-400 text-sm">No plans available</div>;
  }

  return (
    <div className="w-full px-2 sm:px-4 py-4 sm:py-6">
      <div className="text-center mb-8">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">{title}</h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-1.5 max-w-xl mx-auto">{subTitle}</p>
      </div>

      {/* Mobile View (< md) */}
      <div className="md:hidden max-w-md mx-auto space-y-4">
        {plans.map((plan) => {
          const isSelected = selectedPlanId === plan.id;
          return (
            <div
              key={plan.id}
              onClick={() => onSelect?.(plan)}
              className={`relative rounded-2xl border transition-all duration-300 p-5 cursor-pointer ${
                isSelected
                  ? "border-[#FF6E04] shadow-lg ring-4 ring-orange-500/15 bg-orange-50/20"
                  : "border-slate-200 shadow-xs bg-white hover:border-orange-300"
              }`}
            >
              {plan.tagline && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full bg-gradient-to-r from-[#FF6E04] to-amber-500 text-white shadow-xs whitespace-nowrap">
                    {plan.tagline}
                  </span>
                </div>
              )}

              <div className="text-center pt-2 pb-3">
                <div className="text-lg font-bold text-slate-900">{plan.name}</div>
                <div className="mt-2 mb-3">
                  <PriceBlock plan={plan} />
                </div>
                <div className="mb-3">
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-200/90 px-2.5 py-0.5 rounded-full">
                    <Clock size={11} />
                    {plan.price === 0 ? "Lifetime Basic" : "Valid for 365 Days"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelect?.(plan);
                  }}
                  className={`w-full py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all duration-200 active:scale-95 shadow-xs cursor-pointer ${
                    isSelected
                      ? "bg-gradient-to-r from-[#FF6E04] to-[#ff8528] text-white ring-2 ring-offset-2 ring-[#FF6E04] shadow-md"
                      : "bg-white hover:bg-orange-50 text-[#FF6E04] border border-[#FF6E04]"
                  }`}
                >
                  {isSelected ? "Selected ✓" : "Choose Plan"}
                </button>
              </div>

              <div className="mt-3 pt-3 border-t border-slate-100 space-y-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Plan Features</p>
                <div className="space-y-1.5">
                  {COMPARISON_ROWS.map((row) => {
                    const val = row.getValue(plan);
                    const isFalse = val === false;
                    return (
                      <div
                        key={row.key}
                        className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100/70 last:border-b-0"
                      >
                        <span className={`pr-2 ${isFalse ? "text-slate-400 line-through" : "text-slate-700 font-medium"}`}>
                          {row.label}
                        </span>
                        <div className="flex-shrink-0">
                          <Cell value={val} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop View (>= md): Sticky-Column Comparison Table */}
      <div className="hidden md:block max-w-5xl mx-auto overflow-x-auto rounded-2xl border border-slate-200 shadow-sm bg-white">
        <table className="w-full min-w-[700px] border-collapse text-left">
          <thead>
            <tr>
              <th className="sticky left-0 z-20 bg-slate-50/90 backdrop-blur-xs w-56 align-bottom px-5 py-5 border-b border-r border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                Features Comparison
              </th>
              {plans.map((plan) => {
                const isSelected = selectedPlanId === plan.id;
                const isPopular = plan.theme === "gold";
                return (
                  <th
                    key={plan.id}
                    className={`relative px-4 pt-7 pb-5 text-center align-bottom border-b border-r border-slate-200 transition-colors ${
                      isSelected
                        ? "bg-orange-50/60 ring-2 ring-inset ring-[#FF6E04]"
                        : isPopular
                        ? "bg-orange-50/20"
                        : "bg-white hover:bg-slate-50/40"
                    }`}
                  >
                    {isSelected ? (
                      <div className="absolute top-2 left-1/2 -translate-x-1/2">
                        <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#FF6E04] text-white shadow-xs whitespace-nowrap">
                          Selected
                        </span>
                      </div>
                    ) : isPopular ? (
                      <div className="absolute top-2 left-1/2 -translate-x-1/2">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-slate-900 text-white shadow-2xs whitespace-nowrap">
                          <Sparkles size={10} className="text-amber-400" /> Most Popular
                        </span>
                      </div>
                    ) : plan.tagline ? (
                      <div className="absolute top-2 left-1/2 -translate-x-1/2">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 whitespace-nowrap">
                          {plan.tagline}
                        </span>
                      </div>
                    ) : null}

                    <div className="text-base font-bold text-slate-900 mt-1">{plan.name}</div>
                    <div className="mt-2 mb-3">
                      <PriceBlock plan={plan} />
                    </div>

                    <div className="mb-3">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-200/90 px-2 py-0.5 rounded-full">
                        <Clock size={11} />
                        {plan.price === 0 ? "Lifetime" : "365 Days"}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelect?.(plan)}
                      className={`w-full py-2.5 rounded-xl text-xs font-bold transition-all duration-200 active:scale-95 shadow-xs cursor-pointer ${
                        isSelected
                          ? "bg-gradient-to-r from-[#FF6E04] to-[#ff8528] text-white ring-2 ring-offset-1 ring-[#FF6E04]"
                          : isPopular
                          ? "bg-[#FF6E04] hover:bg-[#e05e00] text-white"
                          : "bg-white hover:bg-orange-50 text-[#FF6E04] border border-[#FF6E04]"
                      }`}
                    >
                      {isSelected ? "Selected ✓" : "Choose Plan"}
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody>
            {COMPARISON_ROWS.map((row, i) => (
              <tr key={row.key} className={i % 2 === 0 ? "bg-white" : "bg-slate-50/40 hover:bg-slate-50/70"}>
                <td className="sticky left-0 bg-inherit z-10 px-5 py-3.5 text-xs sm:text-sm font-medium text-slate-700 border-b border-r border-slate-100">
                  {row.label}
                </td>
                {plans.map((plan) => {
                  const isSelected = selectedPlanId === plan.id;
                  return (
                    <td
                      key={plan.id}
                      className={`px-4 py-3.5 text-center border-b border-r border-slate-100 ${
                        isSelected ? "bg-orange-50/30" : ""
                      }`}
                    >
                      <Cell value={row.getValue(plan)} />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
