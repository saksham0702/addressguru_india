"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Search, Loader2 } from "lucide-react";
import { PlatformFeature } from "@/types";
import { useToast } from "@/providers/ToastProvider";
import { ConfirmModal, Modal } from "@/components/common/Modals";
import { apiClient } from "@/lib/http/apiClient";
import { catalogService } from "@/services/catalog.service";
import { AdminPaginationBar } from "@/components/admin/AdminTablePrimitives";

type ApiFeatureType = "FACILITY" | "SERVICE" | "COURSE" | "PAYMENT_MODE";

const FEATURE_TYPE_TO_API: Record<PlatformFeature["type"], ApiFeatureType> = {
  facilities: "FACILITY",
  services: "SERVICE",
  courses: "COURSE",
  paymentModes: "PAYMENT_MODE",
};

const TABS: {
  key: PlatformFeature["type"];
  apiType: ApiFeatureType;
  label: string;
  singular: string;
}[] = [
  { key: "facilities", apiType: "FACILITY", label: "Facilities", singular: "Facility" },
  { key: "services", apiType: "SERVICE", label: "Services", singular: "Service" },
  { key: "courses", apiType: "COURSE", label: "Courses", singular: "Course" },
  { key: "paymentModes", apiType: "PAYMENT_MODE", label: "Payment Modes", singular: "Payment Mode" },
];

export default function AdminFeaturesPage() {
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<PlatformFeature["type"]>("facilities");
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(50);

  const [items, setItems] = useState<PlatformFeature[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [countsByType, setCountsByType] = useState<Record<string, number>>({
    FACILITY: 0,
    SERVICE: 0,
    COURSE: 0,
    PAYMENT_MODE: 0,
  });
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PlatformFeature | null>(null);
  const [nameInput, setNameInput] = useState("");
  const [descInput, setDescInput] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<PlatformFeature | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchTerm.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(t);
  }, [searchTerm]);

  const currentTab = TABS.find((t) => t.key === activeTab) || TABS[0];

  const loadFeatures = useCallback(async () => {
    setLoading(true);
    try {
      const res = await catalogService.getFeaturesPaginated({
        type: currentTab.apiType,
        page,
        limit: perPage,
        search: debouncedSearch || undefined,
      });
      setItems(
        (res?.items || []).map((f) => ({
          id: String(f.id),
          name: f.name,
          type: activeTab,
          description: "",
          createdAt: f.createdAt,
        }))
      );
      setTotal(Number(res?.total ?? 0));
      setTotalPages(Math.max(1, Number(res?.totalPages ?? 1)));
      if (res?.countsByType) setCountsByType(res.countsByType);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load features", "error");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [currentTab.apiType, activeTab, page, perPage, debouncedSearch, showToast]);

  useEffect(() => {
    loadFeatures();
  }, [loadFeatures]);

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
        await apiClient.put<any>(`/features/${editing.id}`, {
          name: nameInput.trim(),
        });
        showToast(`Updated ${currentTab.singular}: "${nameInput.trim()}"`);
      } else {
        await apiClient.post<any>("/features", {
          name: nameInput.trim(),
          type: FEATURE_TYPE_TO_API[activeTab],
        });
        showToast(`Added ${currentTab.singular}: "${nameInput.trim()}"`);
      }
      setModalOpen(false);
      await loadFeatures();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save feature", "error");
    }
  };

  return (
    <div className="w-full bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h1 className="text-lg font-bold text-gray-900">Manage Platform Features</h1>
          <p className="text-xs text-gray-500">
            Configure reusable Facilities, Services, Courses, and Payment Modes (50/page server-side)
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

      {/* Tabs Bar */}
      <div className="flex justify-center">
        <div className="flex flex-wrap bg-gray-100 p-1 rounded-xl gap-1">
          {TABS.map((tab) => {
            const count = countsByType[tab.apiType] ?? 0;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setActiveTab(tab.key);
                  setSearchTerm("");
                  setDebouncedSearch("");
                  setPage(1);
                }}
                className={`px-5 py-2 text-xs font-bold rounded-lg transition cursor-pointer ${
                  activeTab === tab.key
                    ? "bg-white text-indigo-600 shadow-sm"
                    : "text-gray-500 hover:text-gray-800"
                }`}
              >
                {tab.label} ({count.toLocaleString("en-IN")})
              </button>
            );
          })}
        </div>
      </div>

      {/* Items Grid */}
      {loading ? (
        <div className="py-16 text-center text-xs text-gray-400 border border-dashed border-gray-200 rounded-xl">
          <Loader2 size={22} className="animate-spin mx-auto mb-2 text-indigo-500" />
          Loading {currentTab.label.toLowerCase()}...
        </div>
      ) : items.length === 0 ? (
        <div className="py-16 text-center text-xs text-gray-400 border border-dashed border-gray-200 rounded-xl">
          No {currentTab.label.toLowerCase()} found.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {items.map((item) => (
            <div
              key={item.id}
              className="p-4 rounded-xl border border-gray-200 bg-slate-50/50 hover:border-indigo-200 hover:bg-white transition flex items-start justify-between gap-3"
            >
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-gray-900 break-words line-clamp-2" title={item.name}>
                  {item.name}
                </h3>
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

      {/* Server-side Pagination */}
      <div className="pt-2 border-t border-gray-100">
        <AdminPaginationBar
          page={page}
          totalPages={totalPages}
          totalItems={total}
          entriesPerPage={perPage}
          itemLabel={currentTab.label.toLowerCase()}
          entriesOptions={[25, 50, 100]}
          onEntriesPerPageChange={(n) => {
            setPerPage(n);
            setPage(1);
          }}
          onPageChange={(p) => setPage(p)}
        />
      </div>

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
              className="px-4 py-2 rounded-lg border border-gray-200 font-semibold cursor-pointer"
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
            showToast(`Deleted "${deleteTarget.name}"`, "info");
            await loadFeatures();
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
