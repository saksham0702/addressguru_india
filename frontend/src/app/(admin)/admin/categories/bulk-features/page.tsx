"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Plus, Trash2, ChevronDown, Check, X } from "lucide-react";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { useAdminContext } from "@/components/admin/AdminContext";
import { useToast } from "@/providers/ToastProvider";
import { apiClient } from "@/lib/http/apiClient";

export default function AdminBulkFeaturesPage() {
  const { categories } = useClassifieds();
  const { setFeatures } = useAdminContext();
  const { showToast } = useToast();

  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [featureType, setFeatureType] = useState<"facilities" | "services" | "courses">("facilities");
  const [items, setItems] = useState([{ name: "" }]);
  const [openDropdown, setOpenDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpenDropdown(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const toggleCategory = (id: string) => {
    setSelectedCategories((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  };

  const handleSaveBulk = async () => {
    if (selectedCategories.length === 0) {
      showToast("Please select at least one category", "error");
      return;
    }
    const validItems = items.map((x) => x.name.trim()).filter(Boolean);
    if (validItems.length === 0) {
      showToast(`Please add at least one ${featureType} name`, "error");
      return;
    }

    const typeApiMap = {
      facilities: "FACILITY",
      services: "SERVICE",
      courses: "COURSE",
    } as const;

    try {
      const createdIds: number[] = [];
      const newEntries: Array<{
        id: string;
        name: string;
        type: "facilities" | "services" | "courses";
        description: string;
        createdAt: string;
      }> = [];

      for (const name of validItems) {
        const created = await apiClient.post<any>("/features", {
          name,
          type: typeApiMap[featureType],
        });
        const numId = Number(created?.id);
        if (Number.isInteger(numId) && numId > 0) {
          createdIds.push(numId);
        }
        newEntries.push({
          id: String(created?.id ?? `bulk-${Date.now()}`),
          name: created?.name || name,
          type: featureType,
          description: `Bulk assigned to ${selectedCategories.length} categories`,
          createdAt: created?.createdAt || new Date().toISOString(),
        });
      }

      if (createdIds.length > 0) {
        for (const catId of selectedCategories) {
          const numericCatId = Number(catId);
          if (!Number.isInteger(numericCatId) || numericCatId <= 0) continue;
          await apiClient.post("/features/category/assign", {
            categoryId: numericCatId,
            [featureType]: createdIds,
          });
        }
      }

      setFeatures((prev) => [...newEntries, ...prev]);
      showToast(
        `Assigned ${validItems.length} ${featureType} item(s) across ${selectedCategories.length} categories`
      );
      setItems([{ name: "" }]);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save bulk features", "error");
    }
  };

  return (
    <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-6">
      <div className="flex items-center justify-between border-b border-gray-200 pb-4">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/categories"
            className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center text-gray-600 hover:bg-gray-200"
          >
            <ArrowLeft size={16} />
          </Link>
          <div>
            <h1 className="text-lg font-bold text-gray-900">Bulk Add Category Features</h1>
            <p className="text-xs text-gray-500">
              Select multiple categories and batch-publish facilities, services, or courses
            </p>
          </div>
        </div>
      </div>

      {/* Multi-Select Categories Dropdown matching AE bulk-features */}
      <div className="space-y-2 text-xs" ref={dropdownRef}>
        <label className="font-bold text-gray-700 block">Select Target Categories *</label>
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenDropdown((v) => !v)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 bg-white flex items-center justify-between text-left cursor-pointer"
          >
            <span className="font-semibold text-gray-700">
              {selectedCategories.length === 0
                ? "Choose categories..."
                : `${selectedCategories.length} category selected`}
            </span>
            <ChevronDown size={15} className="text-gray-400" />
          </button>

          {openDropdown && (
            <div className="absolute left-0 right-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-xl z-20 max-h-60 overflow-y-auto p-1.5">
              {categories.map((cat) => {
                const selected = selectedCategories.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => toggleCategory(cat.id)}
                    className={`w-full px-3 py-2 rounded-lg text-left flex items-center justify-between cursor-pointer ${
                      selected ? "bg-orange-50 text-orange-800 font-bold" : "hover:bg-gray-50"
                    }`}
                  >
                    <span>{cat.name}</span>
                    {selected && <Check size={14} className="text-orange-600" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {selectedCategories.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {selectedCategories.map((id) => {
              const cat = categories.find((c) => c.id === id);
              return (
                <span
                  key={id}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-orange-50 border border-orange-200 text-orange-800 font-semibold"
                >
                  {cat?.name || id}
                  <button
                    type="button"
                    onClick={() => toggleCategory(id)}
                    className="cursor-pointer hover:text-red-600"
                  >
                    <X size={12} />
                  </button>
                </span>
              );
            })}
          </div>
        )}
      </div>

      {/* Feature Type */}
      <div className="space-y-2 text-xs">
        <label className="font-bold text-gray-700 block">Feature Group</label>
        <div className="flex flex-wrap gap-2">
          {(
            [
              { key: "facilities", label: "Facility" },
              { key: "services", label: "Service" },
              { key: "courses", label: "Course" },
            ] as const
          ).map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setFeatureType(t.key)}
              className={`px-4 py-2 rounded-xl font-bold border cursor-pointer ${
                featureType === t.key
                  ? "bg-orange-500 border-orange-500 text-white"
                  : "bg-gray-50 border-gray-200 text-gray-700"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Dynamic Input Items */}
      <div className="space-y-2.5 text-xs">
        <div className="flex items-center justify-between">
          <label className="font-bold text-gray-700">Items to Add</label>
          <button
            type="button"
            onClick={() => setItems([...items, { name: "" }])}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 font-bold text-slate-700 cursor-pointer"
          >
            <Plus size={13} /> Add Row
          </button>
        </div>

        <div className="space-y-2">
          {items.map((item, idx) => (
            <div key={idx} className="flex gap-2">
              <input
                type="text"
                value={item.name}
                onChange={(e) => {
                  const next = [...items];
                  next[idx].name = e.target.value;
                  setItems(next);
                }}
                placeholder={`Enter ${featureType} item #${idx + 1}...`}
                className="flex-1 px-3 py-2 rounded-xl border border-gray-300 focus:outline-none focus:border-orange-500"
              />
              {items.length > 1 && (
                <button
                  type="button"
                  onClick={() => setItems(items.filter((_, i) => i !== idx))}
                  className="p-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-end pt-3 border-t border-gray-100">
        <button
          type="button"
          onClick={handleSaveBulk}
          className="px-6 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-xs cursor-pointer"
        >
          Save Bulk Features
        </button>
      </div>
    </div>
  );
}
