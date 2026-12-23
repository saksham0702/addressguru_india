"use client";

import React, { useState } from "react";
import { Plus, Pencil, Trash2, X } from "lucide-react";
import { FollowUpConfigOption } from "@/types";
import { useAdminContext } from "@/components/admin/AdminContext";
import { useToast } from "@/providers/ToastProvider";

function ToggleSwitch({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
  description?: string;
}) {
  return (
    <button
      type="button"
      onClick={onChange}
      className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl border text-left transition cursor-pointer ${
        checked ? "border-orange-200 bg-orange-50/70" : "border-slate-200 bg-slate-50"
      }`}
    >
      <div>
        <p className={`text-xs font-bold ${checked ? "text-orange-800" : "text-slate-700"}`}>
          {label}
        </p>
        {description && <p className="text-[11px] text-slate-400 mt-0.5">{description}</p>}
      </div>
      <span
        className={`w-9 h-5 rounded-full relative transition-colors shrink-0 ml-3 ${
          checked ? "bg-orange-500" : "bg-slate-300"
        }`}
      >
        <span
          className={`w-4 h-4 rounded-full bg-white shadow absolute top-0.5 transition-all ${
            checked ? "left-4.5" : "left-0.5"
          }`}
        />
      </span>
    </button>
  );
}

export default function AdminFollowupConfigsPage() {
  const { followupConfigs, setFollowupConfigs } = useAdminContext();
  const { showToast } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<FollowUpConfigOption | null>(null);
  const [form, setForm] = useState({
    label: "",
    hasRemark: true,
    remarkRequired: false,
    remarkPlaceholder: "",
    isActive: true,
  });

  const openCreate = () => {
    setEditing(null);
    setForm({
      label: "",
      hasRemark: true,
      remarkRequired: false,
      remarkPlaceholder: "",
      isActive: true,
    });
    setModalOpen(true);
  };

  const openEdit = (cfg: FollowUpConfigOption) => {
    setEditing(cfg);
    setForm({
      label: cfg.label,
      hasRemark: cfg.hasRemark,
      remarkRequired: cfg.remarkRequired,
      remarkPlaceholder: cfg.remarkPlaceholder || "",
      isActive: cfg.isActive,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.label.trim()) return;
    if (editing) {
      setFollowupConfigs((prev) =>
        prev.map((c) =>
          c.id === editing.id
            ? {
                ...c,
                label: form.label.trim(),
                hasRemark: form.hasRemark,
                remarkRequired: form.hasRemark ? form.remarkRequired : false,
                remarkPlaceholder: form.remarkPlaceholder.trim(),
                isActive: form.isActive,
              }
            : c
        )
      );
      showToast(`Updated follow-up option "${form.label.trim()}"`);
    } else {
      const next: FollowUpConfigOption = {
        id: `fc-${Date.now()}`,
        label: form.label.trim(),
        hasRemark: form.hasRemark,
        remarkRequired: form.hasRemark ? form.remarkRequired : false,
        remarkPlaceholder: form.remarkPlaceholder.trim(),
        isActive: form.isActive,
        createdAt: new Date().toISOString(),
      };
      setFollowupConfigs((prev) => [...prev, next]);
      showToast(`Created follow-up option "${next.label}"`);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Header matching AE business-configs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">
            CRM Follow-Up Reason Configs
          </h1>
          <p className="text-xs text-slate-500">
            Configure standardized call outcomes rendered inside listing Follow-Up CRM modals
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-sm cursor-pointer w-fit"
        >
          <Plus size={15} /> Add Config
        </button>
      </div>

      {/* Exact AE Stats Strip */}
      <div className="flex flex-wrap gap-3">
        {[
          { label: "Total", val: followupConfigs.length, cls: "bg-indigo-50 border-indigo-200 text-indigo-700" },
          { label: "Active", val: followupConfigs.filter((c) => c.isActive).length, cls: "bg-emerald-50 border-emerald-200 text-emerald-700" },
          { label: "With Remarks", val: followupConfigs.filter((c) => c.hasRemark).length, cls: "bg-orange-50 border-orange-200 text-orange-700" },
        ].map((st) => (
          <div
            key={st.label}
            className={`px-4 py-2 rounded-xl border flex items-center gap-2 ${st.cls}`}
          >
            <span className="text-lg font-black font-mono">{st.val}</span>
            <span className="text-xs font-semibold text-slate-600">{st.label}</span>
          </div>
        ))}
      </div>

      {/* Config Table Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse min-w-[700px]">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[11px]">
              <th className="py-3.5 px-5">Outcome Label</th>
              <th className="py-3.5 px-4 text-center">Has Remark</th>
              <th className="py-3.5 px-4 text-center">Required</th>
              <th className="py-3.5 px-4">Placeholder Hint</th>
              <th className="py-3.5 px-4">Status</th>
              <th className="py-3.5 px-5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {followupConfigs.map((cfg) => (
              <tr key={cfg.id} className="hover:bg-orange-50/25 transition-colors">
                <td className="py-3.5 px-5 font-bold text-slate-900">{cfg.label}</td>
                <td className="py-3.5 px-4 text-center">
                  <span
                    className={`inline-flex items-center justify-center w-7 h-7 rounded-lg border font-bold ${
                      cfg.hasRemark
                        ? "bg-orange-50 border-orange-200 text-orange-600"
                        : "bg-slate-50 border-slate-200 text-slate-400"
                    }`}
                  >
                    {cfg.hasRemark ? "✓" : "–"}
                  </span>
                </td>
                <td className="py-3.5 px-4 text-center">
                  <span
                    className={`inline-flex items-center justify-center w-7 h-7 rounded-lg border font-bold ${
                      cfg.remarkRequired
                        ? "bg-orange-50 border-orange-200 text-orange-600"
                        : "bg-slate-50 border-slate-200 text-slate-400"
                    }`}
                  >
                    {cfg.remarkRequired ? "✓" : "–"}
                  </span>
                </td>
                <td className="py-3.5 px-4 text-slate-500 italic">
                  {cfg.remarkPlaceholder || "—"}
                </td>
                <td className="py-3.5 px-4">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase border ${
                      cfg.isActive
                        ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                        : "bg-slate-50 border-slate-200 text-slate-400"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        cfg.isActive ? "bg-emerald-500" : "bg-slate-300"
                      }`}
                    />
                    {cfg.isActive ? "Active" : "Inactive"}
                  </span>
                </td>
                <td className="py-3.5 px-5 text-right">
                  <div className="inline-flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(cfg)}
                      className="p-1.5 rounded-lg border border-slate-200 text-blue-600 hover:bg-blue-50 cursor-pointer"
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFollowupConfigs((prev) => prev.filter((x) => x.id !== cfg.id));
                        showToast(`Deleted config "${cfg.label}"`, "info");
                      }}
                      className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* AE FollowupConfigModal with Smooth Switches */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                {editing ? "Edit Follow-Up Option" : "New Follow-Up Option"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Option Label *</label>
                <input
                  type="text"
                  required
                  value={form.label}
                  onChange={(e) => setForm({ ...form, label: e.target.value })}
                  placeholder="e.g. Callback Scheduled"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:border-orange-500"
                />
              </div>

              <ToggleSwitch
                checked={form.hasRemark}
                onChange={() => setForm({ ...form, hasRemark: !form.hasRemark })}
                label="Enable Agent Remark Box"
                description="Allow CRM staff to write notes when choosing this outcome"
              />

              {form.hasRemark && (
                <>
                  <ToggleSwitch
                    checked={form.remarkRequired}
                    onChange={() => setForm({ ...form, remarkRequired: !form.remarkRequired })}
                    label="Make Remark Mandatory"
                  />
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Remark Placeholder Hint
                    </label>
                    <input
                      type="text"
                      value={form.remarkPlaceholder}
                      onChange={(e) => setForm({ ...form, remarkPlaceholder: e.target.value })}
                      placeholder="Write prompt shown inside textarea..."
                      className="w-full px-3 py-2 rounded-xl border border-slate-300"
                    />
                  </div>
                </>
              )}

              <ToggleSwitch
                checked={form.isActive}
                onChange={() => setForm({ ...form, isActive: !form.isActive })}
                label="Active Status"
              />

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 font-semibold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold cursor-pointer"
                >
                  {editing ? "Update Option" : "Save Option"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
