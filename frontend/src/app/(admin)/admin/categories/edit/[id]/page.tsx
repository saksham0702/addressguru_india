"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  Wrench,
  GraduationCap,
  Check,
  Save,
  Globe,
  CreditCard,
  Upload,
  Sparkles,
  Plus,
} from "lucide-react";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { useAdminContext } from "@/components/admin/AdminContext";
import { useToast } from "@/providers/ToastProvider";
import { catalogService } from "@/services/catalog.service";
import { apiClient } from "@/lib/http/apiClient";
import { ENV } from "@/config/env";
import { PlatformFeature } from "@/types";
import { extractInlineSvg } from "@/components/common/CategoryVisual";

type TabKey = "details" | "seo" | "facilities" | "services" | "courses" | "payment_mode";

export default function AdminEditCategoryPage() {
  const params = useParams();
  const id = String(params?.id || "");
  const { categories } = useClassifieds();
  const { features, setFeatures } = useAdminContext();
  const { showToast } = useToast();

  const contextCat = categories.find((c) => String(c.id) === id);

  const [activeTab, setActiveTab] = useState<TabKey>("details");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Category details & visuals
  const [name, setName] = useState(contextCat?.name || "");
  const [slug, setSlug] = useState(contextCat?.slug || "");
  const [description, setDescription] = useState(contextCat?.description || "");
  const [icon, setIcon] = useState(contextCat?.icon || "");
  const [iconSvg, setIconSvg] = useState("");
  const [iconPng, setIconPng] = useState("");
  const [visualMode, setVisualMode] = useState<"image" | "svg">("image");
  const [color, setColor] = useState("#FFF7ED");
  const [textColor, setTextColor] = useState("#EA580C");
  const [tagsText, setTagsText] = useState("");
  const [isPopular, setIsPopular] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [imageLayout, setImageLayout] = useState<"slider" | "grid">("slider");
  const [ctaButtonText, setCtaButtonText] = useState("Enquire Now");
  const [enableBookingRooms, setEnableBookingRooms] = useState(false);
  const [uploadingIcon, setUploadingIcon] = useState(false);

  // SEO fields
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [seoOgImage, setSeoOgImage] = useState("");

  // Assigned feature IDs per group
  const [facilityIds, setFacilityIds] = useState<string[]>([]);
  const [serviceIds, setServiceIds] = useState<string[]>([]);
  const [courseIds, setCourseIds] = useState<string[]>([]);
  const [paymentIds, setPaymentIds] = useState<string[]>([]);
  const [quickFeatureName, setQuickFeatureName] = useState("");

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    Promise.all([
      apiClient.get<any>(`/categories/${id}`).catch(() => null),
      apiClient.get<any>(`/features/category/${id}`).catch(() => null),
    ])
      .then(([catRes, featRes]) => {
        if (!active) return;
        const c = catRes?.data || catRes;
        if (c && c.id) {
          setName(c.name || "");
          setSlug(c.slug || "");
          setDescription(c.description || "");
          const imgVal = c.image || c.iconPng || "";
          setIcon(c.icon || "");
          setIconSvg(c.iconSvg || "");
          setIconPng(imgVal);
          setVisualMode(c.iconSvg ? "svg" : "image");
          setColor(c.color || "#FFF7ED");
          setTextColor(c.textColor || "#EA580C");
          setTagsText(Array.isArray(c.tags) ? c.tags.join(", ") : "");
          setIsPopular(Boolean(c.isPopular));
          setIsActive(c.isActive !== false);
          setImageLayout(c.imageLayout === "grid" ? "grid" : "slider");
          setCtaButtonText(c.ctaButtonText || "Enquire Now");
          setEnableBookingRooms(Boolean(c.enableBookingRooms));
          setSeoTitle(c.seoTitle || "");
          setSeoDescription(c.seoDescription || "");
          setSeoOgImage(c.seoOgImage || "");
        }
        const f = featRes?.data || featRes;
        if (f) {
          setFacilityIds(Array.isArray(f.facilities) ? f.facilities.map(String) : []);
          setServiceIds(Array.isArray(f.services) ? f.services.map(String) : []);
          setCourseIds(Array.isArray(f.courses) ? f.courses.map(String) : []);
          setPaymentIds(Array.isArray(f.paymentModes) ? f.paymentModes.map(String) : []);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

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

  const handleSaveDetails = async () => {
    setSaving(true);
    try {
      const tags = tagsText
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean);

      await catalogService.updateCategory(id, {
        name: name.trim(),
        slug: slug.trim(),
        description: description.trim(),
        ...(visualMode === "image"
          ? { image: iconPng.trim() || null, iconPng: iconPng.trim() || null }
          : { iconSvg: iconSvg.trim() || null }),
        color: color || null,
        textColor: textColor || null,
        tags,
        isPopular,
        isActive,
        imageLayout,
        ctaButtonText,
        enableBookingRooms,
        seoTitle: seoTitle.trim() || null,
        seoDescription: seoDescription.trim() || null,
        seoOgImage: seoOgImage.trim() || null,
      });

      showToast(`Saved category "${name.trim()}"`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save category", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveFeatures = async () => {
    setSaving(true);
    try {
      const toIntIds = (arr: string[]) =>
        arr.map(Number).filter((n) => Number.isInteger(n) && n > 0);
      await apiClient.post("/features/category/assign", {
        categoryId: Number(id),
        facilities: toIntIds(facilityIds),
        services: toIntIds(serviceIds),
        courses: toIntIds(courseIds),
        paymentModes: toIntIds(paymentIds),
      });
      showToast(`Saved assigned features for ${name || "category"}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to assign features", "error");
    } finally {
      setSaving(false);
    }
  };

  const featureMap: Record<
    Exclude<TabKey, "details" | "seo">,
    {
      type: PlatformFeature["type"];
      aliases: string[];
      apiType: "FACILITY" | "SERVICE" | "COURSE" | "PAYMENT_MODE";
      ids: string[];
      setter: React.Dispatch<React.SetStateAction<string[]>>;
    }
  > = {
    facilities: {
      type: "facilities",
      aliases: ["facilities", "facility"],
      apiType: "FACILITY",
      ids: facilityIds,
      setter: setFacilityIds,
    },
    services: {
      type: "services",
      aliases: ["services", "service"],
      apiType: "SERVICE",
      ids: serviceIds,
      setter: setServiceIds,
    },
    courses: {
      type: "courses",
      aliases: ["courses", "course"],
      apiType: "COURSE",
      ids: courseIds,
      setter: setCourseIds,
    },
    payment_mode: {
      type: "paymentModes",
      aliases: ["paymentmodes", "payment_mode", "payment_modes"],
      apiType: "PAYMENT_MODE",
      ids: paymentIds,
      setter: setPaymentIds,
    },
  };

  const activeFeatureCfg =
    activeTab !== "details" && activeTab !== "seo" ? featureMap[activeTab] : null;

  const handleQuickAddFeature = async () => {
    if (!quickFeatureName.trim() || !activeFeatureCfg) return;
    try {
      const created = await apiClient.post<any>("/features", {
        name: quickFeatureName.trim(),
        type: activeFeatureCfg.apiType,
        isActive: true,
      });
      const feat: PlatformFeature = {
        id: String(created.id),
        name: created.name || quickFeatureName.trim(),
        type: activeFeatureCfg.type,
        createdAt: created.createdAt || new Date().toISOString(),
      };
      setFeatures((prev) => [feat, ...prev]);
      activeFeatureCfg.setter((prev) => [...prev, feat.id]);
      setQuickFeatureName("");
      showToast(`Added ${feat.name}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to add feature", "error");
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto bg-white rounded-2xl border border-gray-200 p-10 text-center text-xs text-gray-400">
        Loading category configuration...
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
      <div className="px-6 py-4 bg-slate-50 border-b border-gray-200 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/categories"
            className="w-9 h-9 rounded-full bg-white border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-100"
          >
            <ArrowLeft size={16} />
          </Link>
          <div>
            <h1 className="text-base font-bold text-gray-900">
              Edit Category — {name || contextCat?.name || "Category"}
            </h1>
            <p className="text-xs text-gray-500">
              Configure icon, colors, SEO metadata, listing customization &amp; assigned features
            </p>
          </div>
        </div>
      </div>

      {/* Tabs matching AE */}
      <div className="px-6 pt-3 border-b border-gray-200 flex flex-wrap gap-2 text-xs">
        {(
          [
            { key: "details", label: "Details & Icon", Icon: Building2 },
            { key: "seo", label: "SEO Metadata", Icon: Globe },
            { key: "facilities", label: `Facilities (${facilityIds.length})`, Icon: Wrench },
            { key: "services", label: `Services (${serviceIds.length})`, Icon: Wrench },
            { key: "courses", label: `Courses (${courseIds.length})`, Icon: GraduationCap },
            { key: "payment_mode", label: `Payment Modes (${paymentIds.length})`, Icon: CreditCard },
          ] as const
        ).map(({ key, label, Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key)}
            className={`inline-flex items-center gap-1.5 px-4 py-2 border-b-2 font-bold cursor-pointer ${
              activeTab === key
                ? "border-orange-500 text-orange-600"
                : "border-transparent text-gray-500 hover:text-gray-800"
            }`}
          >
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      <div className="p-6 text-xs space-y-5">
        {activeTab === "details" && (
          <div className="space-y-5 max-w-3xl">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Category Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300"
                />
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">SEO URL Slug</label>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-gray-700 mb-1">Description</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-gray-300"
              />
            </div>

            {/* Visual Mode: Image Upload/URL OR Inline SVG Code */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-gray-800 flex items-center gap-1.5">
                    <Sparkles size={14} className="text-[#FF6E04]" /> Category Visual &amp; Theme Colors
                  </span>
                  <p className="text-[11px] text-gray-500 mt-0.5">
                    Choose either an Image (upload/URL) or custom SVG code. No dummy icons are shown.
                  </p>
                </div>
                <div
                  className="w-12 h-12 rounded-xl border border-gray-200 flex items-center justify-center overflow-hidden bg-white"
                  style={{ backgroundColor: color, color: textColor }}
                >
                  {visualMode === "image" && iconPng ? (
                    <img
                      src={
                        iconPng.startsWith("http") || iconPng.startsWith("/") || iconPng.startsWith("data:")
                          ? iconPng
                          : `${(process.env.NEXT_PUBLIC_LEGACY_MEDIA_URL || "https://www.addressguru.in/images").replace(/\/+$/, "")}/${iconPng}`
                      }
                      alt="Category Visual"
                      className="w-8 h-8 object-contain"
                    />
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
                    <label className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-dashed border-gray-300 bg-white hover:border-[#FF6E04] cursor-pointer font-semibold">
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
                      className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white"
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block font-semibold text-gray-600 mb-1">Inline SVG Code</label>
                  <textarea
                    rows={4}
                    value={iconSvg}
                    onChange={(e) => setIconSvg(e.target.value)}
                    placeholder='<svg viewBox="0 0 24 24" ...>...</svg>'
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 font-mono text-[11px] bg-white"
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

            {/* Tags & Customization */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Image Layout</label>
                <select
                  value={imageLayout}
                  onChange={(e) => setImageLayout(e.target.value as "slider" | "grid")}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white"
                >
                  <option value="slider">Slider Carousel</option>
                  <option value="grid">Photo Grid</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">CTA Button Text</label>
                <select
                  value={ctaButtonText}
                  onChange={(e) => setCtaButtonText(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white"
                >
                  <option value="Enquire Now">Enquire Now</option>
                  <option value="Book Now">Book Now</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">Search Tags (comma separated)</label>
                <input
                  type="text"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="tag1, tag2"
                  className="w-full px-3 py-2 rounded-xl border border-gray-300"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-6 pt-1">
              <label className="flex items-center gap-2 font-bold text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPopular}
                  onChange={(e) => setIsPopular(e.target.checked)}
                  className="w-4 h-4 accent-[#FF6E04]"
                />
                Popular Category
              </label>
              <label className="flex items-center gap-2 font-bold text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={enableBookingRooms}
                  onChange={(e) => setEnableBookingRooms(e.target.checked)}
                  className="w-4 h-4 accent-[#FF6E04]"
                />
                Enable Room / Booking Inventory
              </label>
              <label className="flex items-center gap-2 font-bold text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 accent-[#FF6E04]"
                />
                Active
              </label>
            </div>

            <button
              type="button"
              disabled={saving}
              onClick={handleSaveDetails}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold cursor-pointer disabled:opacity-60"
            >
              <Save size={14} /> {saving ? "Saving..." : "Save Category Details"}
            </button>
          </div>
        )}

        {activeTab === "seo" && (
          <div className="space-y-4 max-w-2xl">
            <div>
              <label className="block font-bold text-gray-700 mb-1">SEO Meta Title</label>
              <input
                type="text"
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                placeholder={`Best ${name || "Category"} in India | AddressGuru`}
                className="w-full px-3 py-2 rounded-xl border border-gray-300"
              />
            </div>
            <div>
              <label className="block font-bold text-gray-700 mb-1">SEO Meta Description</label>
              <textarea
                rows={3}
                value={seoDescription}
                onChange={(e) => setSeoDescription(e.target.value)}
                placeholder="Compelling meta description (120–160 characters)..."
                className="w-full px-3 py-2 rounded-xl border border-gray-300"
              />
            </div>
            <div>
              <label className="block font-bold text-gray-700 mb-1">OG Image URL</label>
              <input
                type="text"
                value={seoOgImage}
                onChange={(e) => setSeoOgImage(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 rounded-xl border border-gray-300"
              />
            </div>

            {/* Google Snippet Preview */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <p className="text-[10px] font-bold uppercase text-gray-400">Google Search Preview</p>
              <p className="text-sm font-semibold text-blue-700">
                {seoTitle || `Best ${name || "Category"} in India | AddressGuru`}
              </p>
              <p className="text-[11px] text-emerald-700 font-mono">
                https://addressguru.in/{slug || "category"}
              </p>
              <p className="text-xs text-gray-600">
                {seoDescription ||
                  description ||
                  `Explore verified ${name || "directory"} listings across India with contact numbers and reviews.`}
              </p>
            </div>

            <button
              type="button"
              disabled={saving}
              onClick={handleSaveDetails}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold cursor-pointer disabled:opacity-60"
            >
              <Save size={14} /> {saving ? "Saving..." : "Save SEO Metadata"}
            </button>
          </div>
        )}

        {activeFeatureCfg && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-gray-500">
                Toggle {activeTab.replace("_", " ")} enabled for <strong>{name}</strong>:
              </p>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={quickFeatureName}
                  onChange={(e) => setQuickFeatureName(e.target.value)}
                  placeholder="Quick-add new feature..."
                  className="px-3 py-1.5 rounded-lg border border-gray-300"
                />
                <button
                  type="button"
                  onClick={handleQuickAddFeature}
                  disabled={!quickFeatureName.trim()}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 text-white font-bold cursor-pointer disabled:opacity-50"
                >
                  <Plus size={12} /> Add
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {features
                .filter((f) => activeFeatureCfg.aliases.includes(String(f.type || "").toLowerCase()))
                .map((feat) => {
                  const selected = activeFeatureCfg.ids.includes(feat.id);
                  return (
                    <button
                      key={feat.id}
                      type="button"
                      onClick={() =>
                        activeFeatureCfg.setter((prev) =>
                          prev.includes(feat.id)
                            ? prev.filter((x) => x !== feat.id)
                            : [...prev, feat.id]
                        )
                      }
                      className={`p-3 rounded-xl border text-left flex items-center justify-between cursor-pointer ${
                        selected
                          ? "bg-orange-50 border-orange-400 text-orange-950 font-bold"
                          : "bg-gray-50 border-gray-200 text-gray-700"
                      }`}
                    >
                      <span>{feat.name}</span>
                      {selected && <Check size={14} className="text-orange-600" />}
                    </button>
                  );
                })}
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveFeatures}
              className="mt-3 px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold cursor-pointer disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save Feature Assignments"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
