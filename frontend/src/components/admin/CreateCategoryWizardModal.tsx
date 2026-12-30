"use client";

import React, { useMemo, useState } from "react";
import {
  X,
  ChevronRight,
  ChevronLeft,
  Check,
  Tag,
  Building2,
  Wrench,
  GraduationCap,
  Search,
  Plus,
  Upload,
  Sparkles,
} from "lucide-react";
import { useAdminContext } from "@/components/admin/AdminContext";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { useToast } from "@/providers/ToastProvider";
import { extractInlineSvg } from "@/components/common/CategoryVisual";
import { apiClient } from "@/lib/http/apiClient";
import { ENV } from "@/config/env";
import { PlatformFeature } from "@/types";

interface CreateCategoryWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeType: string;
}

const STEPS = [
  { id: 1, label: "Basics & Icon", icon: Tag },
  { id: 2, label: "Facilities", icon: Building2 },
  { id: 3, label: "Services", icon: Wrench },
  { id: 4, label: "Courses", icon: GraduationCap },
];

export default function CreateCategoryWizardModal({
  isOpen,
  onClose,
  activeType,
}: CreateCategoryWizardModalProps) {
  const { features, setFeatures } = useAdminContext();
  const { addCategory } = useClassifieds();
  const { showToast } = useToast();

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  // Step 1: Basics, Icon, Colors, Tags & SEO
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [icon, setIcon] = useState("");
  const [iconSvg, setIconSvg] = useState("");
  const [iconPng, setIconPng] = useState("");
  const [visualMode, setVisualMode] = useState<"image" | "svg">("image");
  const [color, setColor] = useState("#FFF7ED");
  const [textColor, setTextColor] = useState("#EA580C");
  const [tagsText, setTagsText] = useState("");
  const [isPopular, setIsPopular] = useState(false);
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [seoOgImage, setSeoOgImage] = useState("");
  const [uploadingIcon, setUploadingIcon] = useState(false);

  // Steps 2-4: Feature Assignments
  const [selectedFacilities, setSelectedFacilities] = useState<string[]>([]);
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [selectedCourses, setSelectedCourses] = useState<string[]>([]);
  const [featureQuery, setFeatureQuery] = useState("");
  const [quickFeatureName, setQuickFeatureName] = useState("");
  const [addingFeature, setAddingFeature] = useState(false);

  const stepFeatureType =
    step === 2 ? "facilities" : step === 3 ? "services" : step === 4 ? "courses" : null;

  const currentFeatures = useMemo(() => {
    if (!stepFeatureType) return [];
    const q = featureQuery.trim().toLowerCase();
    const singular =
      stepFeatureType === "facilities"
        ? "facility"
        : stepFeatureType === "services"
          ? "service"
          : "course";
    return features.filter((f) => {
      const fType = String(f.type || "").toLowerCase();
      if (fType !== stepFeatureType && fType !== singular) return false;
      if (!q) return true;
      return f.name.toLowerCase().includes(q);
    });
  }, [features, stepFeatureType, featureQuery]);

  if (!isOpen) return null;

  const resetAll = () => {
    setStep(1);
    setName("");
    setSlug("");
    setDescription("");
    setIcon("");
    setIconSvg("");
    setIconPng("");
    setVisualMode("image");
    setColor("#FFF7ED");
    setTextColor("#EA580C");
    setTagsText("");
    setIsPopular(false);
    setSeoTitle("");
    setSeoDescription("");
    setSeoOgImage("");
    setSelectedFacilities([]);
    setSelectedServices([]);
    setSelectedCourses([]);
    setFeatureQuery("");
    setQuickFeatureName("");
  };

  const handleClose = () => {
    resetAll();
    onClose();
  };

  const handlePngUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingIcon(true);
    try {
      const formData = new FormData();
      formData.append("file", file, file.name);
      const res = await apiClient.post<{ url: string }>("/media/single?profile=listingImage", formData);
      if (res?.url) {
        const base = ENV.MEDIA_URL.replace(/\/+$/, "");
        const absUrl = res.url.startsWith("http")
          ? res.url
          : `${base}${res.url.startsWith("/") ? "" : "/"}${res.url}`;
        setIconPng(absUrl);
        showToast("Category icon uploaded!");
      }
    } catch {
      showToast("Failed to upload icon image", "error");
    } finally {
      setUploadingIcon(false);
      e.target.value = "";
    }
  };

  const toggleSelection = (id: string) => {
    const setter =
      step === 2
        ? setSelectedFacilities
        : step === 3
          ? setSelectedServices
          : setSelectedCourses;
    setter((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const activeSelected =
    step === 2 ? selectedFacilities : step === 3 ? selectedServices : selectedCourses;

  const handleQuickAddFeature = async () => {
    if (!quickFeatureName.trim() || !stepFeatureType) return;
    setAddingFeature(true);
    try {
      const apiType =
        stepFeatureType === "facilities"
          ? "FACILITY"
          : stepFeatureType === "services"
            ? "SERVICE"
            : "COURSE";
      const created = await apiClient.post<any>("/features", {
        name: quickFeatureName.trim(),
        type: apiType,
        isActive: true,
      });
      const newFeat: PlatformFeature = {
        id: String(created.id),
        name: created.name || quickFeatureName.trim(),
        type: stepFeatureType,
        createdAt: created.createdAt || new Date().toISOString(),
      };
      setFeatures((prev) => [newFeat, ...prev]);
      toggleSelection(newFeat.id);
      setQuickFeatureName("");
      showToast(`Added ${stepFeatureType}: ${newFeat.name}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to add feature", "error");
    } finally {
      setAddingFeature(false);
    }
  };

  const handleSubmit = async () => {
    if (!name.trim()) {
      setStep(1);
      showToast("Category name is required", "error");
      return;
    }

    setSubmitting(true);
    try {
      const tags = tagsText
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean);

      const created = await addCategory(
        name.trim(),
        slug.trim() || undefined,
        description.trim() || undefined,
        activeType.toUpperCase(),
        null,
        {
          ...(visualMode === "image"
            ? { image: iconPng.trim() || null, iconPng: iconPng.trim() || null }
            : { iconSvg: iconSvg.trim() || null }),
          color: color || null,
          textColor: textColor || null,
          tags,
          isPopular,
          seoTitle: seoTitle.trim() || null,
          seoDescription: seoDescription.trim() || null,
          seoOgImage: seoOgImage.trim() || null,
        }
      );

      const numericCatId = Number(created?.id);
      const toIntIds = (arr: string[]) =>
        arr.map(Number).filter((n) => Number.isInteger(n) && n > 0);

      if (
        Number.isInteger(numericCatId) &&
        numericCatId > 0 &&
        (selectedFacilities.length > 0 ||
          selectedServices.length > 0 ||
          selectedCourses.length > 0)
      ) {
        await apiClient
          .post("/features/category/assign", {
            categoryId: numericCatId,
            facilities: toIntIds(selectedFacilities),
            services: toIntIds(selectedServices),
            courses: toIntIds(selectedCourses),
          })
          .catch(() => {});
      }

      handleClose();
    } catch {
      // Error toast already shown by addCategory
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl max-w-3xl w-full shadow-2xl border border-gray-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between bg-slate-50">
          <div>
            <h2 className="text-base font-black text-gray-900">
              Create {activeType.toUpperCase()} Category
            </h2>
            <p className="text-[11px] text-gray-500">
              Configure icon, colors, SEO metadata &amp; assign facilities, services, and courses
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-200 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* 4-Step Stepper */}
        <div className="px-6 py-3 border-b border-gray-100 grid grid-cols-4 gap-2 bg-white">
          {STEPS.map((s) => {
            const Icon = s.icon;
            const active = step === s.id;
            const done = step > s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setStep(s.id)}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-left transition cursor-pointer ${
                  active
                    ? "border-[#FF6E04] bg-orange-50 text-[#FF6E04]"
                    : done
                      ? "border-emerald-200 bg-emerald-50/50 text-emerald-700"
                      : "border-gray-200 text-gray-500 hover:bg-gray-50"
                }`}
              >
                <div className="w-6 h-6 rounded-lg flex items-center justify-center bg-white border border-current/20 shrink-0">
                  {done ? <Check size={12} /> : <Icon size={12} />}
                </div>
                <span className="text-xs font-bold truncate">{s.label}</span>
              </button>
            );
          })}
        </div>

        {/* Step Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4 text-xs">
          {step === 1 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">
                    Category Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Cosmetic Clinics"
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 outline-none focus:border-[#FF6E04]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">URL Slug (optional)</label>
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="cosmetic-clinics"
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 font-mono outline-none focus:border-[#FF6E04]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short directory description..."
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 outline-none focus:border-[#FF6E04]"
                />
              </div>

              {/* Visual Mode: Image Upload/URL OR Inline SVG Code (admin choice) */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-gray-800 flex items-center gap-1.5">
                      <Sparkles size={14} className="text-[#FF6E04]" /> Category Visual &amp; Theme Colors
                    </span>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                      Choose either an Image (upload/URL) or custom SVG code. No dummy icons are used.
                    </p>
                  </div>
                  <div
                    className="w-12 h-12 rounded-xl border border-gray-200 flex items-center justify-center overflow-hidden bg-white"
                    style={{ backgroundColor: color, color: textColor }}
                  >
                    {visualMode === "image" && iconPng ? (
                      <img src={iconPng} alt="Preview" className="w-8 h-8 object-contain" />
                    ) : visualMode === "svg" && extractInlineSvg(iconSvg) ? (
                      <span
                        className="w-7 h-7 inline-flex items-center justify-center [&>svg]:w-7 [&>svg]:h-7"
                        dangerouslySetInnerHTML={{ __html: extractInlineSvg(iconSvg)! }}
                      />
                    ) : (
                      <span className="text-sm font-bold text-slate-400">
                        {(name || "?").trim().charAt(0).toUpperCase() || "?"}
                      </span>
                    )}
                  </div>
                </div>

                {/* Toggle: Image vs SVG Code */}
                <div className="inline-flex rounded-lg border border-gray-200 bg-white p-0.5">
                  <button
                    type="button"
                    onClick={() => setVisualMode("image")}
                    className={`px-3 py-1.5 rounded-md text-[11px] font-bold cursor-pointer transition ${
                      visualMode === "image"
                        ? "bg-[#FF6E04] text-white shadow-xs"
                        : "text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    Image (Upload / URL)
                  </button>
                  <button
                    type="button"
                    onClick={() => setVisualMode("svg")}
                    className={`px-3 py-1.5 rounded-md text-[11px] font-bold cursor-pointer transition ${
                      visualMode === "svg"
                        ? "bg-[#FF6E04] text-white shadow-xs"
                        : "text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    SVG Code
                  </button>
                </div>

                {visualMode === "image" ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-gray-600 mb-1">Upload Image</label>
                      <label className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-dashed border-gray-300 bg-white hover:border-[#FF6E04] cursor-pointer text-gray-700 font-semibold">
                        <Upload size={13} />
                        {uploadingIcon ? "Uploading..." : iconPng ? "Replace Image" : "Upload Image"}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/svg+xml"
                          onChange={handlePngUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                    <div>
                      <label className="block font-semibold text-gray-600 mb-1">Or Image URL / Filename</label>
                      <input
                        type="text"
                        value={iconPng}
                        onChange={(e) => setIconPng(e.target.value)}
                        placeholder="https://... or 177519278.jpg"
                        className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white outline-none focus:border-[#FF6E04]"
                      />
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="block font-semibold text-gray-600 mb-1">Inline SVG Code</label>
                    <textarea
                      rows={3}
                      value={iconSvg}
                      onChange={(e) => setIconSvg(e.target.value)}
                      placeholder='<svg viewBox="0 0 24 24" ...>...</svg>'
                      className="w-full px-3 py-2 rounded-lg border border-gray-300 font-mono text-[11px] bg-white outline-none focus:border-[#FF6E04]"
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-gray-600 mb-1">Background Color</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={color}
                        onChange={(e) => setColor(e.target.value)}
                        className="h-9 w-10 rounded border border-gray-300 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={color}
                        onChange={(e) => setColor(e.target.value)}
                        className="w-full px-2 py-1.5 rounded-lg border border-gray-300 font-mono bg-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-600 mb-1">Text / Icon Color</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={textColor}
                        onChange={(e) => setTextColor(e.target.value)}
                        className="h-9 w-10 rounded border border-gray-300 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={textColor}
                        onChange={(e) => setTextColor(e.target.value)}
                        className="w-full px-2 py-1.5 rounded-lg border border-gray-300 font-mono bg-white"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Tags & Popular */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                <div className="sm:col-span-2">
                  <label className="block font-bold text-gray-700 mb-1">
                    Search Tags (comma separated)
                  </label>
                  <input
                    type="text"
                    value={tagsText}
                    onChange={(e) => setTagsText(e.target.value)}
                    placeholder="clinic, dermatologist, skin care"
                    className="w-full px-3 py-2 rounded-lg border border-gray-300"
                  />
                </div>
                <label className="flex items-center gap-2 font-bold text-gray-700 pt-4 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPopular}
                    onChange={(e) => setIsPopular(e.target.checked)}
                    className="w-4 h-4 accent-[#FF6E04]"
                  />
                  Mark as Popular
                </label>
              </div>

              {/* SEO Fields */}
              <div className="p-4 rounded-xl border border-gray-200 space-y-3">
                <p className="font-bold text-gray-800">SEO Metadata (Optional)</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-gray-600 mb-1">SEO Meta Title</label>
                    <input
                      type="text"
                      value={seoTitle}
                      onChange={(e) => setSeoTitle(e.target.value)}
                      placeholder="Best Cosmetic Clinics in India"
                      className="w-full px-3 py-2 rounded-lg border border-gray-300"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-600 mb-1">SEO OG Image URL</label>
                    <input
                      type="text"
                      value={seoOgImage}
                      onChange={(e) => setSeoOgImage(e.target.value)}
                      placeholder="https://..."
                      className="w-full px-3 py-2 rounded-lg border border-gray-300"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-gray-600 mb-1">SEO Meta Description</label>
                  <textarea
                    rows={2}
                    value={seoDescription}
                    onChange={(e) => setSeoDescription(e.target.value)}
                    placeholder="Find top verified listings..."
                    className="w-full px-3 py-2 rounded-lg border border-gray-300"
                  />
                </div>
              </div>
            </div>
          )}

          {step > 1 && stepFeatureType && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="relative flex-1 min-w-[200px]">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={featureQuery}
                    onChange={(e) => setFeatureQuery(e.target.value)}
                    placeholder={`Search ${stepFeatureType}s...`}
                    className="w-full pl-8 pr-3 py-2 rounded-lg border border-gray-300 outline-none focus:border-[#FF6E04]"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={quickFeatureName}
                    onChange={(e) => setQuickFeatureName(e.target.value)}
                    placeholder={`New ${stepFeatureType} name...`}
                    className="px-3 py-2 rounded-lg border border-gray-300 outline-none focus:border-[#FF6E04]"
                  />
                  <button
                    type="button"
                    disabled={addingFeature || !quickFeatureName.trim()}
                    onClick={handleQuickAddFeature}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-slate-900 text-white font-bold cursor-pointer disabled:opacity-50"
                  >
                    <Plus size={13} /> Add
                  </button>
                </div>
              </div>

              {currentFeatures.length === 0 ? (
                <div className="p-8 rounded-xl border border-dashed border-gray-200 text-center text-gray-400">
                  No {stepFeatureType}s found. Add one above or continue to the next step.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 max-h-[300px] overflow-y-auto pr-1">
                  {currentFeatures.map((feat) => {
                    const checked = activeSelected.includes(feat.id);
                    return (
                      <button
                        key={feat.id}
                        type="button"
                        onClick={() => toggleSelection(feat.id)}
                        className={`p-3 rounded-xl border text-left flex items-center justify-between transition cursor-pointer ${
                          checked
                            ? "border-[#FF6E04] bg-orange-50 text-orange-950 font-bold"
                            : "border-gray-200 bg-white text-gray-700 hover:border-gray-300"
                        }`}
                      >
                        <span className="truncate">{feat.name}</span>
                        {checked && <Check size={14} className="text-[#FF6E04] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 bg-slate-50 flex items-center justify-between">
          <button
            type="button"
            onClick={() => (step === 1 ? handleClose() : setStep((s) => s - 1))}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-gray-300 bg-white text-gray-700 text-xs font-bold cursor-pointer hover:bg-gray-50"
          >
            <ChevronLeft size={14} /> {step === 1 ? "Cancel" : "Previous"}
          </button>

          <div className="flex items-center gap-2">
            {step < 4 ? (
              <button
                type="button"
                onClick={() => {
                  if (step === 1 && !name.trim()) {
                    showToast("Category name is required", "error");
                    return;
                  }
                  setFeatureQuery("");
                  setStep((s) => s + 1);
                }}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
              >
                Next <ChevronRight size={14} />
              </button>
            ) : null}
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#FF6E04] hover:bg-orange-600 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
            >
              <Check size={14} /> {submitting ? "Creating..." : "Create Category"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
