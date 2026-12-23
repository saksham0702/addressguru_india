"use client";

import React, { useState } from "react";
import { Plus, Pencil, Trash2, Search } from "lucide-react";
import { PlatformFeature } from "@/types";
import { useAdminContext } from "@/components/admin/AdminContext";
import { useToast } from "@/providers/ToastProvider";
import { ConfirmModal, Modal } from "@/components/common/Modals";
import { apiClient } from "@/lib/http/apiClient";

const FEATURE_TYPE_TO_API: Record<PlatformFeature["type"], string> = {
  facilities: "FACILITY",
  services: "SERVICE",
  courses: "COURSE",
  paymentModes: "PAYMENT_MODE",
};

const TABS: {
  key: PlatformFeature["type"];
  label: string;
  singular: string;
}[] = [
  { key: "facilities", label: "Facilities", singular: "Facility" },
  { key: "services", label: "Services", singular: "Service" },
  { key: "courses", label: "Courses", singular: "Course" },
  { key: "paymentModes", label: "Payment Modes", singular: "Payment Mode" },
];

export default function AdminFeaturesPage() {
  const { features, setFeatures } = useAdminContext();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<PlatformFeature["type"]>("facilities");
  const [searchTerm, setSearchTerm] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PlatformFeature | null>(null);
  const [nameInput, setNameInput] = useState("");
  const [descInput, setDescInput] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<PlatformFeature | null>(null);

  const currentTab = TABS.find((t) => t.key === activeTab) || TABS[0];
  const visible = features.filter(
    (f) =>
      f.type === activeTab &&
      f.name.toLowerCase().includes(searchTerm.trim().toLowerCase())
  );

  const openCreate = () => {
    setEditing(null);
    setNameInput("");
    setDescInput("");
    setModalOpen(true);
  };

  const openEdit = (item: PlatformFeature) => {
    setEditing(item);
    setNameInput(item.name);
    setDescInput(item.description || "");
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) return;

    try {
      if (editing) {
        const updated = await apiClient.put<any>(`/features/${editing.id}`, {
          name: nameInput.trim(),
        });
        setFeatures((prev) =>
          prev.map((x) =>
            x.id === editing.id
              ? {
                  ...x,
                  name: updated?.name || nameInput.trim(),
                  description: descInput.trim(),
                }
              : x
          )
        );
        showToast(`Updated ${currentTab.singular}: "${nameInput.trim()}"`);
      } else {
        const created = await apiClient.post<any>("/features", {
          name: nameInput.trim(),
          type: FEATURE_TYPE_TO_API[activeTab],
        });
        const next: PlatformFeature = {
          id: String(created?.id ?? `feat-${Date.now()}`),
          name: created?.name || nameInput.trim(),
          type: activeTab,
          description: descInput.trim(),
          createdAt: created?.createdAt || new Date().toISOString(),
        };
        setFeatures((prev) => [next, ...prev]);
        showToast(`Added ${currentTab.singular}: "${next.name}"`);
      }
      setModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save feature", "error");
    }
  };

  return (
    <div className="w-full bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-6">
      {/* Header matching AE add-feature/feature.js */}
      <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h1 className="text-lg font-bold text-gray-900">Manage Platform Features</h1>
          <p className="text-xs text-gray-500">
            Configure reusable Facilities, Services, Courses, and Payment Modes across India categories
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder={`Search ${currentTab.label}`}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-indigo-500 w-56"
            />
          </div>

          <button
            type="button"
            onClick={openCreate}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-gradient-to-r from-indigo-500 to-purple-500 rounded-xl shadow hover:opacity-90 cursor-pointer"
          >
            <Plus size={15} /> Add {currentTab.singular}
          </button>
        </div>
      </div>

      {/* Centered Tabs Bar matching AE */}
      <div className="flex justify-center">
        <div className="flex flex-wrap bg-gray-100 p-1 rounded-xl gap-1">
          {TABS.map((tab) => {
            const count = features.filter((f) => f.type === tab.key).length;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setActiveTab(tab.key);
                  setSearchTerm("");
                }}
                className={`px-5 py-2 text-xs font-bold rounded-lg transition cursor-pointer ${
                  activeTab === tab.key
                    ? "bg-white text-indigo-600 shadow-sm"
                    : "text-gray-500 hover:text-gray-800"
                }`}
              >
                {tab.label} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Items Grid */}
      {visible.length === 0 ? (
        <div className="py-16 text-center text-xs text-gray-400 border border-dashed border-gray-200 rounded-xl">
          No {currentTab.label.toLowerCase()} found.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {visible.map((item) => (
            <div
              key={item.id}
              className="p-4 rounded-xl border border-gray-200 bg-slate-50/50 hover:border-indigo-200 hover:bg-white transition flex items-start justify-between gap-3"
            >
              <div>
                <h3 className="text-sm font-bold text-gray-900">{item.name}</h3>
                {item.description && (
                  <p className="text-xs text-gray-500 mt-0.5">{item.description}</p>
                )}
                <span className="inline-block mt-2 px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px] font-bold uppercase">
                  {currentTab.singular}
                </span>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  className="p-1.5 rounded-lg border border-gray-200 text-blue-600 hover:bg-blue-50 cursor-pointer"
                >
                  <Pencil size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(item)}
                  className="p-1.5 rounded-lg border border-gray-200 text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${currentTab.singular}` : `Add ${currentTab.singular}`}
      >
        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div>
            <label className="block font-bold text-gray-700 mb-1">
              {currentTab.singular} Name *
            </label>
            <input
              type="text"
              required
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block font-bold text-gray-700 mb-1">Short Description</label>
            <input
              type="text"
              value={descInput}
              onChange={(e) => setDescInput(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-gray-200 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-indigo-600 text-white font-bold cursor-pointer"
            >
              Save
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={`Delete ${currentTab.singular}?`}
        message={`Remove "${deleteTarget?.name}"?`}
        confirmText="Delete"
        danger
        onConfirm={async () => {
          if (!deleteTarget) return;
          try {
            await apiClient.delete(`/features/${deleteTarget.id}`);
            setFeatures((prev) => prev.filter((x) => x.id !== deleteTarget.id));
            showToast(`Deleted "${deleteTarget.name}"`, "info");
          } catch (err) {
            showToast(err instanceof Error ? err.message : "Failed to delete feature", "error");
          } finally {
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
}
