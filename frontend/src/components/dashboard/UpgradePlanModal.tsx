"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Sparkles } from "lucide-react";
import { Modal } from "@/components/common/Modals";
import { MOCK_PLANS } from "@/data/mock";
import { catalogService } from "@/services/catalog.service";
import { Plan } from "@/types";

export function UpgradePlanModal({
  isOpen,
  onClose,
  listingTitle,
}: {
  isOpen: boolean;
  onClose: () => void;
  listingTitle?: string;
}) {
  const [plans, setPlans] = useState<Plan[]>(MOCK_PLANS);

  useEffect(() => {
    if (!isOpen) return;
    catalogService
      .getPlans()
      .then((list) => {
        if (Array.isArray(list) && list.length > 0) setPlans(list);
      })
      .catch(() => {});
  }, [isOpen]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={listingTitle ? `Upgrade Plan — ${listingTitle}` : "Upgrade Listing Plan"}
      maxWidth="max-w-3xl"
    >
      <div className="space-y-4">
        <p className="text-xs text-gray-600">
          Boost visibility across Indian metro search pages, unlock the Golden AG Trusted Badge, and receive direct customer leads without caps.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {plans.slice(0, 3).map((plan, idx) => {
            const isPopular = Boolean((plan as unknown as Record<string, unknown>).isPopular) || idx === 1;
            return (
            <div
              key={plan.id}
              className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                isPopular
                  ? "border-[#FF6E04] bg-orange-50/40 shadow-sm"
                  : "border-gray-200 bg-white"
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-1">
                  <h4 className="font-bold text-sm text-gray-900">{plan.name}</h4>
                  {isPopular && (
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-[#FF6E04] text-white">
                      Popular
                    </span>
                  )}
                </div>
                <p className="text-xl font-extrabold text-gray-900">
                  {plan.price > 0 ? `₹${plan.price.toLocaleString("en-IN")}` : "Free"}
                  {plan.durationInDays ? (
                    <span className="text-[11px] font-normal text-gray-500">
                      {" "}
                      / {plan.durationInDays} days
                    </span>
                  ) : null}
                </p>
                <ul className="space-y-1 text-[11px] text-gray-600 pt-1">
                  {(plan.features || []).slice(0, 4).map((feat, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <Check size={12} className="text-emerald-600 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                href={`/our-plans?plan=${encodeURIComponent(plan.slug || plan.id)}`}
                onClick={onClose}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-xs font-bold transition"
              >
                <Sparkles size={13} />
                {plan.price > 0 ? "Choose Plan" : "Current Free Tier"}
              </Link>
            </div>
            );
          })}
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50 cursor-pointer"
          >
            Close
          </button>
          <Link
            href="/our-plans"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-gray-900 hover:bg-black text-white text-xs font-semibold"
          >
            Compare All Plans
          </Link>
        </div>
      </div>
    </Modal>
  );
}
