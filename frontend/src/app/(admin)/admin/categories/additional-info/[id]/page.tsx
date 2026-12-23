"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Pencil,
  Type,
  AlignLeft,
  Hash,
  DollarSign,
  CheckSquare,
  ChevronDown,
} from "lucide-react";
import { AdditionalFieldConfig } from "@/types";
import { useAdminContext } from "@/components/admin/AdminContext";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { useToast } from "@/providers/ToastProvider";
import { apiClient } from "@/lib/http/apiClient";

const FIELD_TYPES: {
  value: AdditionalFieldConfig["fieldType"];
  label: string;
  icon: React.ComponentType<{ size?: number }>;
}[] = [
  { value: "text", label: "Text", icon: Type },
  { value: "textarea", label: "Text Area", icon: AlignLeft },
  { value: "number", label: "Number", icon: Hash },
  { value: "price", label: "Price", icon: DollarSign },
  { value: "checkbox", label: "Checkbox", icon: CheckSquare },
  { value: "dropdown", label: "Dropdown", icon: ChevronDown },
];

export default function AdminAdditionalInfoPage() {
  const params = useParams();
  const categoryId = String(params?.id || "");
  const { categories } = useClassifieds();
  const { additionalFields, setAdditionalFields } = useAdminContext();
  const { showToast } = useToast();

  const category = categories.find((c) => String(c.id) === categoryId) || categories[0];
  const fieldsList = additionalFields.filter((f) => String(f.categoryId) === String(category?.id || categoryId));

  const [editingId, setEditingId] = useState<string | null>(null);
  const [fieldLabel, setFieldLabel] = useState("");
  const [fieldType, setFieldType] = useState<AdditionalFieldConfig["fieldType"]>("text");
  const [placeholder, setPlaceholder] = useState("");
  const [optionsText, setOptionsText] = useState("");
  const [location, setLocation] = useState<AdditionalFieldConfig["location"]>("additional");
  const [showInsideForm, setShowInsideForm] = useState(true);
  const [filterOut, setFilterOut] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setFieldLabel("");
    setFieldType("text");
    setPlaceholder("");
    setOptionsText("");
    setLocation("additional");
    setShowInsideForm(true);
    setFilterOut(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fieldLabel.trim()) return;
    const opts = optionsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const targetCategoryId = Number(category?.id || categoryId);
    const payload = {
      categoryId: Number.isFinite(targetCategoryId) && targetCategoryId > 0 ? targetCategoryId : undefined,
      fieldLabel: fieldLabel.trim(),
      fieldType,
      placeholder: placeholder.trim() || null,
      checkboxItems: fieldType === "checkbox" ? opts : [],
      dropdownItems: fieldType === "dropdown" ? opts : [],
      isLogo: location === "logo",
      isQuickinfo: location === "quickinfo",
      isDescription: location === "description",
      isAdditional: location === "additional",
      isInsideForm: showInsideForm,
      isFilterOut: filterOut,
    };

    try {
      if (editingId) {
        await apiClient.put(`/additional-fields/${editingId}`, payload);
        setAdditionalFields((prev) =>
          prev.map((f) =>
            f.id === editingId
              ? {
                  ...f,
                  fieldLabel: fieldLabel.trim(),
                  fieldType,
                  placeholder: placeholder.trim(),
                  options: opts,
                  location,
                  showInsideForm,
                  filterOut,
                }
              : f
          )
        );
        showToast(`Updated field "${fieldLabel.trim()}"`);
      } else {
        const created = await apiClient.post<any>("/additional-fields", payload);
        const next: AdditionalFieldConfig = {
          id: String(created?.id ?? `af-${Date.now()}`),
          categoryId: String(created?.categoryId ?? category?.id ?? categoryId),
          fieldLabel: fieldLabel.trim(),
          fieldType,
          placeholder: placeholder.trim(),
          options: opts,
          location,
          showInsideForm,
          filterOut,
        };
        setAdditionalFields((prev) => [...prev, next]);
        showToast(`Added dynamic field "${next.fieldLabel}"`);
      }
      resetForm();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save field", "error");
    }
  };

  const startEdit = (item: AdditionalFieldConfig) => {
    setEditingId(item.id);
    setFieldLabel(item.fieldLabel);
    setFieldType(item.fieldType);
    setPlaceholder(item.placeholder || "");
    setOptionsText(item.options.join(", "));
    setLocation(item.location);
    setShowInsideForm(item.showInsideForm);
    setFilterOut(item.filterOut);
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-gray-200 p-5 flex items-center justify-between gap-4 shadow-2xs">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/categories"
            className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center text-gray-600 hover:bg-gray-200"
          >
            <ArrowLeft size={16} />
          </Link>
          <div>
            <h1 className="text-lg font-extrabold text-gray-900">
              Additional Form Fields — {category?.name || categoryId}
            </h1>
            <p className="text-xs text-gray-500">
              Configure dynamic category specification attributes for listing create/edit forms
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Builder Form matching AE additionalinfo.js */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-5 bg-white rounded-2xl border border-gray-200 p-5 space-y-4 text-xs shadow-2xs h-fit"
        >
          <h2 className="text-sm font-bold text-gray-900">
            {editingId ? "Edit Field" : "Add Dynamic Field"}
          </h2>

          <div>
            <label className="block font-bold text-gray-700 mb-1">Field Label *</label>
            <input
              type="text"
              required
              value={fieldLabel}
              onChange={(e) => setFieldLabel(e.target.value)}
              placeholder="e.g. RERA ID or Seater Capacity"
              className="w-full px-3 py-2 rounded-xl border border-gray-300 focus:outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label className="block font-bold text-gray-700 mb-1.5">Input Type</label>
            <div className="grid grid-cols-3 gap-2">
              {FIELD_TYPES.map((ft) => {
                const Icon = ft.icon;
                const active = fieldType === ft.value;
                return (
                  <button
                    key={ft.value}
                    type="button"
                    onClick={() => setFieldType(ft.value)}
                    className={`p-2 rounded-xl border text-left flex items-center gap-1.5 font-semibold cursor-pointer ${
                      active
                        ? "border-orange-500 bg-orange-50 text-orange-800"
                        : "border-gray-200 bg-gray-50 text-gray-700"
                    }`}
                  >
                    <Icon size={13} /> {ft.label}
                  </button>
                );
              })}
            </div>
          </div>

          {(fieldType === "dropdown" || fieldType === "checkbox") && (
            <div>
              <label className="block font-bold text-gray-700 mb-1">
                Options (comma separated)
              </label>
              <input
                type="text"
                value={optionsText}
                onChange={(e) => setOptionsText(e.target.value)}
                placeholder="Option A, Option B, Option C"
                className="w-full px-3 py-2 rounded-xl border border-gray-300"
              />
            </div>
          )}

          <div>
            <label className="block font-bold text-gray-700 mb-1">Placeholder</label>
            <input
              type="text"
              value={placeholder}
              onChange={(e) => setPlaceholder(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-gray-300"
            />
          </div>

          <div>
            <label className="block font-bold text-gray-700 mb-1.5">Display Placement</label>
            <div className="flex flex-wrap gap-1.5">
              {(["additional", "quickinfo", "description", "logo"] as const).map((loc) => (
                <button
                  key={loc}
                  type="button"
                  onClick={() => setLocation(loc)}
                  className={`px-3 py-1 rounded-lg font-bold capitalize border cursor-pointer ${
                    location === loc
                      ? "bg-slate-800 border-slate-800 text-white"
                      : "bg-gray-50 border-gray-200 text-gray-700"
                  }`}
                >
                  {loc}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-1">
            <label className="inline-flex items-center gap-2 cursor-pointer font-semibold">
              <input
                type="checkbox"
                checked={showInsideForm}
                onChange={(e) => setShowInsideForm(e.target.checked)}
                className="accent-orange-500"
              />
              Show Inside Public Listing Form
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer font-semibold">
              <input
                type="checkbox"
                checked={filterOut}
                onChange={(e) => setFilterOut(e.target.checked)}
                className="accent-orange-500"
              />
              Enable Search Filter Pill on Category Page
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 rounded-xl border border-gray-200 font-semibold"
              >
                Cancel Edit
              </button>
            )}
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold cursor-pointer"
            >
              <Plus size={14} /> {editingId ? "Update Field" : "Add Field"}
            </button>
          </div>
        </form>

        {/* Right Fields List */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-gray-200 p-5 space-y-3 shadow-2xs">
          <h2 className="text-sm font-bold text-gray-900">
            Configured Attributes ({fieldsList.length})
          </h2>

          {fieldsList.length === 0 ? (
            <div className="py-12 text-center text-xs text-gray-400 border border-dashed border-gray-200 rounded-xl">
              No custom fields added for this category yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {fieldsList.map((f) => (
                <div
                  key={f.id}
                  className="p-3.5 rounded-xl border border-gray-200 bg-slate-50/60 flex items-start justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-gray-900">{f.fieldLabel}</span>
                      <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-bold uppercase">
                        {f.fieldType}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-orange-50 text-orange-700 text-[10px] font-bold uppercase">
                        {f.location}
                      </span>
                    </div>
                    {f.options.length > 0 && (
                      <p className="text-[11px] text-gray-500 mt-1">
                        Options: {f.options.join(" · ")}
                      </p>
                    )}
                  </div>

                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => startEdit(f)}
                      className="p-1.5 rounded-lg border border-gray-200 bg-white text-blue-600 cursor-pointer"
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await apiClient.delete(`/additional-fields/${f.id}`);
                          setAdditionalFields((prev) => prev.filter((x) => x.id !== f.id));
                          showToast("Field deleted", "info");
                        } catch (err) {
                          showToast(err instanceof Error ? err.message : "Failed to delete field", "error");
                        }
                      }}
                      className="p-1.5 rounded-lg border border-gray-200 bg-white text-red-600 cursor-pointer"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
