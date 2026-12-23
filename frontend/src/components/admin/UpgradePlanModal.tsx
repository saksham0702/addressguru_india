"use client";

import React, { useState } from "react";
import { X, Crown, Check } from "lucide-react";
import { MOCK_PLANS } from "@/data/mock";
import { Plan } from "@/types";
import { formatCurrency } from "@/utils/formatters";

export function UpgradePlanModal({
  isOpen,
  onClose,
  title,
  currentPlanId,
  onConfirm,
}: {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  currentPlanId?: string;
  onConfirm: (plan: Plan) => Promise<void> | void;
}) {
  const [selectedId, setSelectedId] = useState(currentPlanId || MOCK_PLANS[1]?.id);
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const chosenPlan = MOCK_PLANS.find((p) => p.id === selectedId) || MOCK_PLANS[0];

  const handleSave = async () => {
    setSaving(true);
    try {
      await onConfirm(chosenPlan);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 bg-orange-50/70 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-orange-500 text-white flex items-center justify-center">
              <Crown size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Change / Upgrade Membership Plan</h3>
              <p className="text-xs text-slate-500 truncate max-w-md">{title}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-white cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[65vh] overflow-y-auto">
          {MOCK_PLANS.map((plan) => {
            const active = selectedId === plan.id;
            const isCurrent = currentPlanId === plan.id;
            return (
              <div
                key={plan.id}
                onClick={() => setSelectedId(plan.id)}
                className={`p-4 rounded-xl border-2 cursor-pointer transition relative ${
                  active
                    ? "border-orange-500 bg-orange-50/40 shadow-xs"
                    : "border-slate-200 hover:border-slate-300 bg-white"
                }`}
              >
                {isCurrent && (
                  <span className="absolute top-2.5 right-2.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                    Current
                  </span>
                )}
                <h4 className="text-sm font-black text-slate-900">{plan.name}</h4>
                <p className="text-lg font-black text-[#FF6E04] mt-1">
                  {plan.price === 0 ? "FREE" : formatCurrency(plan.price)}
                  <span className="text-xs font-medium text-slate-500"> / {plan.billingPeriod}</span>
                </p>
                <ul className="mt-2.5 space-y-1 text-[11px] text-slate-600">
                  {plan.features.slice(0, 4).map((f) => (
                    <li key={f} className="flex items-start gap-1.5">
                      <Check size={12} className="text-emerald-600 mt-0.5 shrink-0" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200 rounded-lg cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="px-5 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            {saving ? "Updating..." : `Activate ${chosenPlan.name}`}
          </button>
        </div>
      </div>
    </div>
  );
}
