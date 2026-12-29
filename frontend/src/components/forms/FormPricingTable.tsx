"use client";

import React from "react";
import { Check, X, Clock, Sparkles } from "lucide-react";
import { Plan } from "@/types";
import { formatCurrency } from "@/utils/formatters";

export interface FormPricingTableProps {
  plans: Plan[];
  selectedPlanId: string;
  onSelectPlan: (plan: Plan) => void;
  planType?: "business" | "job" | "property" | "marketplace";
  title?: string;
  subTitle?: string;
  error?: string;
}

const BUSINESS_COMPARISON_ROWS: {
  key: string;
  label: string;
  resolve: (plan: Plan) => boolean | string;
}[] = [
  { key: "verified", label: "AG Verified Profile", resolve: () => true },
  {
    key: "trusted",
    label: "Golden Trusted Partner Badge",
    resolve: (p) => Boolean(p.flags?.trustedBadge),
  },
  {
    key: "highlight",
    label: "Priority Category Highlight",
    resolve: (p) => Boolean(p.flags?.highlightBadge),
  },
  {
    key: "top_search",
    label: "Top 3 Search Placement",
    resolve: (p) => Boolean(p.flags?.topSearchPlacement),
  },
  {
    key: "website",
    label: "Direct Website & Social Links",
    resolve: (p) => Boolean(p.flags?.websiteLinkAllowed),
  },
  {
    key: "leads",
    label: "Direct Lead & WhatsApp Enquiries",
    resolve: (p) => Boolean(p.flags?.leadEnquiryForm),
  },
];

/**
 * Exact AE Plans/PricingTable supporting:
 * - Business Comparison Feature Table + Mobile Plan Cards
 * - Classifieds Offerings Card Grid (Jobs, Marketplace, Properties)
 * All localized cleanly in INR (₹).
 */
export default function FormPricingTable({
  plans,
  selectedPlanId,
  onSelectPlan,
  planType = "business",
  title,
  subTitle,
  error,
}: FormPricingTableProps) {
  const isBusiness = planType === "business";
  const visiblePlans = plans.filter(
    (p) => !p.planType || p.planType.toLowerCase() === planType.toLowerCase()
  );

  const displayTitle =
    title ||
    (isBusiness
      ? "Listing Plans"
      : planType === "job"
      ? "Job Promotion Plans"
      : planType === "property"
      ? "Property Listing Plans"
      : "Marketplace Ad Plans");

  const displaySubTitle =
    subTitle ||
    (isBusiness
      ? "Boost your business visibility with verified leads across India"
      : planType === "job"
      ? "Hire faster and reach verified candidates across Indian metro cities"
      : planType === "property"
      ? "Reach genuine home buyers and tenants directly in India"
      : "Sell pre-owned & commercial items faster with top placement");

  const renderPrice = (plan: Plan) => {
    if (!plan.price || plan.price === 0) {
      return <span className="text-2xl font-black text-emerald-600">FREE</span>;
    }
    const rawPeriod = String(
      plan.billingPeriod || (plan as any).billingCycle || "yearly"
    ).toLowerCase();
    const suffix =
      rawPeriod === "monthly" || rawPeriod === "month"
        ? "mo"
        : rawPeriod === "yearly" || rawPeriod === "year"
          ? "yr"
          : rawPeriod === "one_time" || rawPeriod === "one-time"
            ? "one-time"
            : rawPeriod;
    return (
      <div className="flex items-baseline justify-center gap-1">
        <span className="text-2xl font-black text-slate-900">
          {formatCurrency(plan.price, "₹")}
        </span>
        <span className="text-xs font-medium text-slate-500">
          /{suffix}
        </span>
      </div>
    );
  };

  return (
    <div className="w-full py-2">
      <div className="text-center mb-8">
        <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900">
          {displayTitle}
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-1.5 max-w-xl mx-auto">
          {displaySubTitle}
        </p>
        {error && (
          <p className="text-xs font-semibold text-red-600 mt-2">{error}</p>
        )}
      </div>

      {visiblePlans.length === 0 ? (
        <div className="max-w-xl mx-auto rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center space-y-2">
          <p className="text-sm font-bold text-slate-800">Standard Free Submission</p>
          <p className="text-xs text-slate-500">
            No promotional plans are configured yet. Click submit to send your listing for review free of charge.
          </p>
        </div>
      ) : null}

      {/* Business Comparison Table on Desktop (>= md) */}
      {isBusiness && visiblePlans.length > 0 && (
        <div className="hidden md:block max-w-5xl mx-auto overflow-x-auto rounded-2xl border border-slate-200 shadow-sm bg-white mb-6">
          <table className="w-full min-w-[700px] border-collapse text-left">
            <thead>
              <tr>
                <th className="sticky left-0 z-20 bg-slate-50/90 w-56 align-bottom px-5 py-5 border-b border-r border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Features Comparison
                </th>
                {visiblePlans.map((plan) => {
                  const isSelected = Boolean(selectedPlanId) && String(selectedPlanId) === String(plan.id);
                  return (
                    <th
                      key={plan.id}
                      onClick={() => onSelectPlan(plan)}
                      className={`relative px-4 pt-8 pb-5 text-center align-bottom border-b border-r last:border-r-0 border-slate-200 cursor-pointer transition-colors ${
                        isSelected
                          ? "bg-orange-50/60 ring-2 ring-inset ring-[#FF6E04]"
                          : "bg-white hover:bg-slate-50/40"
                      }`}
                    >
                      {isSelected ? (
                        <div className="absolute top-2 left-1/2 -translate-x-1/2">
                          <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#FF6E04] text-white shadow-xs whitespace-nowrap">
                            Selected
                          </span>
                        </div>
                      ) : plan.tagline ? (
                        <div className="absolute top-2 left-1/2 -translate-x-1/2">
                          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-800 text-white whitespace-nowrap max-w-[145px] truncate block">
                            {plan.theme === "gold" ? "Most Popular" : "Featured"}
                          </span>
                        </div>
                      ) : null}

                      <div className="text-base font-bold text-slate-900 mt-1">
                        {plan.name}
                      </div>
                      <div className="mt-2 mb-3">{renderPrice(plan)}</div>

                      <div className="mb-3">
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-200/90 px-2.5 py-0.5 rounded-full">
                          <Clock size={11} />
                          {plan.price === 0 ? "Lifetime Basic" : "30 Days Active"}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectPlan(plan);
                        }}
                        className={`w-full py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                          isSelected
                            ? "bg-gradient-to-r from-[#FF6E04] to-[#ff8528] text-white shadow-md"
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
            <tbody className="divide-y divide-slate-100">
              {BUSINESS_COMPARISON_ROWS.map((row) => (
                <tr key={row.key} className="hover:bg-slate-50/50">
                  <td className="px-5 py-3.5 border-r border-slate-200 text-xs font-semibold text-slate-700">
                    {row.label}
                  </td>
                  {visiblePlans.map((plan) => {
                    const enabled = row.resolve(plan);
                    return (
                      <td
                        key={`${row.key}-${plan.id}`}
                        className={`px-4 py-3.5 text-center border-r last:border-r-0 border-slate-200 ${
                          Boolean(selectedPlanId) && String(selectedPlanId) === String(plan.id) ? "bg-orange-50/20" : ""
                        }`}
                      >
                        {enabled ? (
                          <Check size={18} className="inline-block text-green-600" strokeWidth={2.75} />
                        ) : (
                          <X size={18} className="inline-block text-red-500" strokeWidth={2.75} />
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Card Grid (All Screen Sizes for Classifieds, Mobile Only for Business) */}
      <div
        className={`${
          isBusiness ? "md:hidden" : ""
        } grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 max-w-6xl mx-auto`}
      >
        {visiblePlans.map((plan) => {
          const isSelected = Boolean(selectedPlanId) && String(selectedPlanId) === String(plan.id);
          return (
            <div
              key={plan.id}
              onClick={() => onSelectPlan(plan)}
              className={`relative rounded-2xl border flex flex-col justify-between p-5 cursor-pointer transition-all ${
                isSelected
                  ? "border-[#FF6E04] shadow-xl ring-4 ring-orange-500/15 bg-gradient-to-b from-orange-50/50 via-white to-white"
                  : "border-slate-200 hover:border-orange-300 shadow-xs bg-white hover:-translate-y-0.5"
              }`}
            >
              {isSelected && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full bg-[#FF6E04] text-white shadow-xs whitespace-nowrap">
                    Selected Plan
                  </span>
                </div>
              )}

              <div>
                <div className="text-center pt-1 pb-4 border-b border-slate-100">
                  <h3 className="text-lg font-bold text-slate-900">{plan.name}</h3>
                  <div className="mt-2.5">{renderPrice(plan)}</div>
                  <p className="text-[11px] text-slate-500 mt-1.5">{plan.tagline}</p>
                </div>

                <div className="py-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2.5 flex items-center gap-1">
                    <Sparkles size={12} className="text-[#FF6E04]" /> Includes:
                  </p>
                  <ul className="space-y-2 text-left">
                    {(Array.isArray(plan.features) ? plan.features : []).map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-xs text-slate-700">
                        <Check size={14} className="text-green-600 shrink-0 mt-0.5" strokeWidth={2.75} />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectPlan(plan);
                }}
                className={`w-full py-2.5 rounded-xl text-xs font-bold transition cursor-pointer mt-2 ${
                  isSelected
                    ? "bg-gradient-to-r from-[#FF6E04] to-[#ff8528] text-white shadow-md"
                    : "bg-white hover:bg-orange-50 text-[#FF6E04] border border-[#FF6E04]"
                }`}
              >
                {isSelected ? "Selected ✓" : "Choose Plan"}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
