"use client";

import React, { useEffect, useState } from "react";
import { Check, Edit2, Crown, Plus, Zap, Trash2, ChevronDown, ChevronUp } from "lucide-react";
import { MOCK_PLANS } from "@/data/mock";
import { FlashDealItem, Plan } from "@/types";
import { useToast } from "@/providers/ToastProvider";
import { useAdminContext } from "@/components/admin/AdminContext";
import { formatCurrency } from "@/utils/formatters";
import { ConfirmModal, Modal } from "@/components/common/Modals";
import { apiClient } from "@/lib/http/apiClient";
import { catalogService } from "@/services/catalog.service";

export default function AdminPlansPage() {
  const { showToast } = useToast();
  const { flashDeals, setFlashDeals } = useAdminContext();

  const [plans, setPlans] = useState<Plan[]>(
    MOCK_PLANS.map((p) => ({ ...p, planType: p.planType || "business", isActive: p.isActive ?? true }))
  );

  useEffect(() => {
    let active = true;
    catalogService.getPlans().then((rows) => {
      if (!active || !Array.isArray(rows) || rows.length === 0) return;
      setPlans(
        rows.map((p: any) => ({
          ...p,
          id: String(p.id),
          planType: String(p.planType || "business").toLowerCase() as Plan["planType"],
          billingPeriod:
            p.billingCycle === "MONTH"
              ? "monthly"
              : p.billingCycle === "ONE_TIME"
                ? "one-time"
                : p.billingPeriod || "yearly",
          features: Array.isArray(p.features) ? p.features : [],
          isActive: p.isActive ?? true,
        }))
      );
    }).catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  const [activeTab, setActiveTab] = useState<"business" | "marketplace" | "property" | "job">("business");
  const [expandedFlash, setExpandedFlash] = useState<Record<string, boolean>>({});

  // Plan Create / Edit Modal
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<Plan | null>(null);
  const [planForm, setPlanForm] = useState({
    name: "",
    tagline: "",
    price: "0",
    actualPrice: "",
    billingPeriod: "yearly" as Plan["billingPeriod"],
    theme: "standard" as Plan["theme"],
    featuresText: "",
  });

  // Flash Deal Modal
  const [flashModalOpen, setFlashModalOpen] = useState(false);
  const [flashForm, setFlashForm] = useState({
    name: "Now or Never Deal",
    description: "",
    basePlanId: MOCK_PLANS[2]?.id || "",
    dealPrice: "2499",
    durationMinutes: "15",
    eligibility: "first_listing_only" as FlashDealItem["eligibility"],
  });

  const [deleteTarget, setDeleteTarget] = useState<Plan | null>(null);

  const visiblePlans = plans.filter((p) => (p.planType || "business") === activeTab);

  const openCreatePlan = () => {
    setEditingPlan(null);
    setPlanForm({
      name: "",
      tagline: "",
      price: "0",
      actualPrice: "",
      billingPeriod: "yearly",
      theme: "standard",
      featuresText: "Verified Business Badge\nDedicated Lead Form\nPriority City Listing",
    });
    setPlanModalOpen(true);
  };

  const openEditPlan = (p: Plan) => {
    setEditingPlan(p);
    setPlanForm({
      name: p.name,
      tagline: p.tagline || "",
      price: String(p.price),
      actualPrice: p.actualPrice ? String(p.actualPrice) : "",
      billingPeriod: p.billingPeriod,
      theme: p.theme,
      featuresText: p.features.join("\n"),
    });
    setPlanModalOpen(true);
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    const featureList = planForm.featuresText
      .split("\n")
      .map((x) => x.trim())
      .filter(Boolean);
    const priceNum = Number(planForm.price) || 0;
    const actualNum = Number(planForm.actualPrice) || undefined;
    const billingCycle =
      planForm.billingPeriod === "monthly"
        ? "MONTH"
        : planForm.billingPeriod === "one-time"
          ? "ONE_TIME"
          : "YEAR";
    const apiTheme =
      planForm.theme === "gold"
        ? "gold"
        : planForm.theme === "platinum"
          ? "blue"
          : "default";

    const payload = {
      name: planForm.name.trim(),
      tagline: planForm.tagline.trim() || null,
      price: priceNum,
      actualPrice: actualNum ?? null,
      billingCycle,
      planType: activeTab.toUpperCase(),
      planCode: `${activeTab.toUpperCase()}_${planForm.name
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, "_")
        .slice(0, 30)}`,
      features: featureList,
      theme: apiTheme,
      isHighlighted: planForm.theme === "gold",
    };

    try {
      if (editingPlan) {
        await apiClient.put(`/plans/${editingPlan.id}`, payload);
        setPlans((prev) =>
          prev.map((p) =>
            p.id === editingPlan.id
              ? {
                  ...p,
                  name: planForm.name.trim(),
                  tagline: planForm.tagline.trim(),
                  price: priceNum,
                  actualPrice: actualNum,
                  billingPeriod: planForm.billingPeriod,
                  theme: planForm.theme,
                  features: featureList,
                }
              : p
          )
        );
        showToast(`Updated "${planForm.name}"`);
      } else {
        const created = await apiClient.post<any>("/plans", payload);
        const nextPlan: Plan = {
          id: String(created?.id ?? `plan-${Date.now()}`),
          name: planForm.name.trim(),
          slug: created?.slug || planForm.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-"),
          price: priceNum,
          actualPrice: actualNum,
          currency: "INR",
          billingPeriod: planForm.billingPeriod,
          planType: activeTab,
          theme: planForm.theme,
          tagline: planForm.tagline.trim(),
          isActive: true,
          isHighlighted: planForm.theme === "gold",
          features: featureList,
          flags: {
            highlightBadge: planForm.theme === "gold" || planForm.theme === "platinum",
            trustedBadge: priceNum > 0,
            websiteLinkAllowed: priceNum > 0,
            leadEnquiryForm: true,
            topSearchPlacement: planForm.theme === "platinum",
          },
        };
        setPlans((prev) => [...prev, nextPlan]);
        showToast(`Created plan "${nextPlan.name}" for ${activeTab}`);
      }
      setPlanModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save plan", "error");
    }
  };

  const handleCreateFlashDeal = (e: React.FormEvent) => {
    e.preventDefault();
    const base = plans.find((p) => p.id === flashForm.basePlanId) || plans[0];
    const nextDeal: FlashDealItem = {
      id: `fd-${Date.now()}`,
      name: flashForm.name.trim() || "Flash Deal",
      description: flashForm.description.trim(),
      basePlanId: base.id,
      basePlanName: base.name,
      dealPrice: Number(flashForm.dealPrice) || 0,
      durationMinutes: Number(flashForm.durationMinutes) || 10,
      eligibility: flashForm.eligibility,
      planType: activeTab,
      isActive: true,
    };
    setFlashDeals((prev) => [nextDeal, ...prev]);
    showToast(`Created Flash Deal "${nextDeal.name}" ⚡`);
    setFlashModalOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Header + Action Buttons matching AE plans/index.js */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-2xs">
        <div>
          <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Crown className="w-5 h-5 text-[#FF6E04]" />
            <span>Membership Plans &amp; Flash Deals (INR ₹)</span>
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Configure package tariffs, benefits &amp; limited-time flash deals across portals
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1.5 mr-2">
            {(["business", "marketplace", "property", "job"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setActiveTab(t)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize border cursor-pointer ${
                  activeTab === t
                    ? "bg-orange-500 border-orange-500 text-white"
                    : "bg-gray-50 border-gray-200 text-gray-600"
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setFlashModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-300 text-amber-800 hover:bg-amber-100 text-xs font-bold cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5" /> Create Flash Deal
          </button>

          <button
            type="button"
            onClick={openCreatePlan}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Create Plan
          </button>
        </div>
      </div>

      {/* Plans Grid */}
      {visiblePlans.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center space-y-3">
          <p className="text-sm font-bold text-gray-800">No plans configured for {activeTab}</p>
          <button
            type="button"
            onClick={openCreatePlan}
            className="px-4 py-2 rounded-xl bg-[#FF6E04] text-white text-xs font-bold cursor-pointer"
          >
            + Create First {activeTab} Plan
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {visiblePlans.map((plan) => {
            const isPopular = plan.theme === "gold" || plan.isHighlighted;
            const planDeals = flashDeals.filter((d) => d.basePlanId === plan.id);
            const isFlashOpen = Boolean(expandedFlash[plan.id]);

            return (
              <div
                key={plan.id}
                className={`relative bg-white rounded-2xl border-2 p-5 flex flex-col justify-between shadow-2xs transition ${
                  isPopular ? "border-orange-500 shadow-md" : "border-gray-200"
                }`}
              >
                {isPopular && (
                  <span className="absolute -top-3 left-5 px-3 py-0.5 rounded-full bg-orange-500 text-white text-[10px] font-extrabold uppercase tracking-wider shadow-xs">
                    POPULAR
                  </span>
                )}

                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-black text-gray-900">{plan.name}</h3>
                      <p className="text-[11px] text-gray-500">{plan.tagline}</p>
                    </div>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-gray-100 text-gray-600">
                      {plan.billingPeriod}
                    </span>
                  </div>

                  <div className="my-4 pb-4 border-b border-gray-100">
                    {plan.actualPrice && plan.actualPrice > plan.price && (
                      <span className="text-xs text-gray-400 line-through mr-2">
                        {formatCurrency(plan.actualPrice)}
                      </span>
                    )}
                    <span className="text-3xl font-black text-[#FF6E04]">
                      {plan.price === 0 ? "FREE" : formatCurrency(plan.price)}
                    </span>
                    {plan.price > 0 && (
                      <span className="text-xs text-gray-500"> / {plan.billingPeriod}</span>
                    )}
                  </div>

                  <ul className="space-y-2 text-xs text-gray-700">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>

                  {/* Flash Deals Collapsible Accordion (AE PlanList.js) */}
                  {planDeals.length > 0 && (
                    <div className="mt-4 pt-3 border-t border-gray-100">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedFlash((p) => ({ ...p, [plan.id]: !p[plan.id] }))
                        }
                        className="w-full flex items-center justify-between text-[11px] font-bold text-amber-700 cursor-pointer"
                      >
                        <span className="flex items-center gap-1">
                          <Zap className="w-3 h-3" /> {planDeals.length} Flash Deal(s)
                        </span>
                        {isFlashOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                      </button>
                      {isFlashOpen && (
                        <div className="mt-2 space-y-1.5">
                          {planDeals.map((d) => (
                            <div
                              key={d.id}
                              className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-[11px] flex items-center justify-between gap-2"
                            >
                              <div>
                                <p className="font-bold text-gray-900">{d.name}</p>
                                <p className="text-amber-800 font-semibold">
                                  {formatCurrency(d.dealPrice)} · {d.durationMinutes} min
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setFlashDeals((prev) =>
                                    prev.map((x) =>
                                      x.id === d.id ? { ...x, isActive: !x.isActive } : x
                                    )
                                  );
                                  showToast(`Toggled "${d.name}"`);
                                }}
                                className={`px-2 py-0.5 rounded font-bold text-[10px] cursor-pointer ${
                                  d.isActive
                                    ? "bg-emerald-600 text-white"
                                    : "bg-gray-200 text-gray-600"
                                }`}
                              >
                                {d.isActive ? "Active" : "Paused"}
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="mt-5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditPlan(plan)}
                    className="flex-1 py-2 rounded-xl border border-gray-300 hover:border-orange-500 hover:text-orange-600 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition"
                  >
                    <Edit2 className="w-3.5 h-3.5" /> Edit Plan
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(plan)}
                    className="p-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                    title="Delete Plan"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Plan Create / Edit Modal */}
      <Modal
        isOpen={planModalOpen}
        onClose={() => setPlanModalOpen(false)}
        title={editingPlan ? `Edit Plan — ${editingPlan.name}` : `Create ${activeTab} Plan`}
      >
        <form onSubmit={handleSavePlan} className="space-y-3 text-xs">
          <div>
            <label className="block font-bold text-gray-700 mb-1">Plan Name *</label>
            <input
              type="text"
              required
              value={planForm.name}
              onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:outline-none focus:border-[#FF6E04]"
            />
          </div>
          <div>
            <label className="block font-bold text-gray-700 mb-1">Tagline</label>
            <input
              type="text"
              value={planForm.tagline}
              onChange={(e) => setPlanForm({ ...planForm, tagline: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:outline-none focus:border-[#FF6E04]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-gray-700 mb-1">Price (INR ₹)</label>
              <input
                type="number"
                min={0}
                value={planForm.price}
                onChange={(e) => setPlanForm({ ...planForm, price: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:outline-none focus:border-[#FF6E04]"
              />
            </div>
            <div>
              <label className="block font-bold text-gray-700 mb-1">MRP / Strikethrough</label>
              <input
                type="number"
                min={0}
                value={planForm.actualPrice}
                onChange={(e) => setPlanForm({ ...planForm, actualPrice: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:outline-none focus:border-[#FF6E04]"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-gray-700 mb-1">Billing Period</label>
              <select
                value={planForm.billingPeriod}
                onChange={(e) =>
                  setPlanForm({ ...planForm, billingPeriod: e.target.value as Plan["billingPeriod"] })
                }
                className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white"
              >
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
                <option value="one-time">One-Time</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-gray-700 mb-1">Card Theme</label>
              <select
                value={planForm.theme}
                onChange={(e) =>
                  setPlanForm({ ...planForm, theme: e.target.value as Plan["theme"] })
                }
                className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white"
              >
                <option value="free">Free</option>
                <option value="standard">Standard</option>
                <option value="gold">Gold (Popular)</option>
                <option value="platinum">Platinum</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block font-bold text-gray-700 mb-1">Features (one per line)</label>
            <textarea
              rows={4}
              value={planForm.featuresText}
              onChange={(e) => setPlanForm({ ...planForm, featuresText: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:outline-none focus:border-[#FF6E04]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setPlanModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-gray-200 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-[#FF6E04] text-white font-bold cursor-pointer"
            >
              {editingPlan ? "Save Changes" : "Create Plan"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Flash Deal Form Modal */}
      <Modal
        isOpen={flashModalOpen}
        onClose={() => setFlashModalOpen(false)}
        title="Create Flash Deal ⚡"
      >
        <form onSubmit={handleCreateFlashDeal} className="space-y-3 text-xs">
          <div>
            <label className="block font-bold text-gray-700 mb-1">Deal Name</label>
            <input
              type="text"
              required
              value={flashForm.name}
              onChange={(e) => setFlashForm({ ...flashForm, name: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-gray-300"
            />
          </div>
          <div>
            <label className="block font-bold text-gray-700 mb-1">Base Plan</label>
            <select
              value={flashForm.basePlanId}
              onChange={(e) => setFlashForm({ ...flashForm, basePlanId: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white"
            >
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — {formatCurrency(p.price)}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-gray-700 mb-1">Deal Price (₹ INR)</label>
              <input
                type="number"
                required
                value={flashForm.dealPrice}
                onChange={(e) => setFlashForm({ ...flashForm, dealPrice: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-gray-300"
              />
            </div>
            <div>
              <label className="block font-bold text-gray-700 mb-1">Duration (Minutes)</label>
              <input
                type="number"
                min={1}
                value={flashForm.durationMinutes}
                onChange={(e) => setFlashForm({ ...flashForm, durationMinutes: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-gray-300"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFlashModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-gray-200 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold cursor-pointer"
            >
              Launch Flash Deal
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Plan?"
        message={`Delete "${deleteTarget?.name}" from this tier list?`}
        confirmText="Delete Plan"
        danger
        onConfirm={async () => {
          if (!deleteTarget) return;
          try {
            await apiClient.delete(`/plans/${deleteTarget.id}`);
            setPlans((prev) => prev.filter((p) => p.id !== deleteTarget.id));
            showToast(`Removed plan "${deleteTarget.name}"`, "info");
          } catch (err) {
            showToast(err instanceof Error ? err.message : "Failed to delete plan", "error");
          } finally {
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
}
