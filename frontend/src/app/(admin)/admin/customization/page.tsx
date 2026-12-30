"use client";

import React, { useMemo, useState } from "react";
import {
  Search,
  Sliders,
  Check,
  LayoutGrid,
  SlidersHorizontal,
  Bookmark,
  CalendarCheck,
  Sparkles,
} from "lucide-react";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { CategoryVisual } from "@/components/common/CategoryVisual";
import { useToast } from "@/providers/ToastProvider";
import { catalogService } from "@/services/catalog.service";

const TABS = [
  { key: "business", label: "Business Listings" },
  { key: "marketplace", label: "Marketplace" },
  { key: "property", label: "Property" },
  { key: "job", label: "Jobs" },
];

export default function AdminCategoryCustomizationPage() {
  const { categories } = useClassifieds();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState("business");
  const [searchQuery, setSearchQuery] = useState("");
  const [editState, setEditState] = useState<
    Record<
      string,
      {
        imageLayout: "slider" | "grid";
        ctaButtonText: string;
        enableBookingRooms: boolean;
        isDirty: boolean;
      }
    >
  >({});

  const visibleCats = useMemo(() => {
    return categories
      .filter((c) => (!c.type ? activeTab === "business" : c.type === activeTab))
      .filter((c) => c.name.toLowerCase().includes(searchQuery.trim().toLowerCase()));
  }, [categories, activeTab, searchQuery]);

  const getSetting = (
    id: string,
    fallback?: { imageLayout?: "slider" | "grid"; ctaButtonText?: string; enableBookingRooms?: boolean }
  ) =>
    editState[id] || {
      imageLayout: (fallback?.imageLayout === "grid" ? "grid" : "slider") as "slider" | "grid",
      ctaButtonText: fallback?.ctaButtonText || "Enquire Now",
      enableBookingRooms: Boolean(fallback?.enableBookingRooms),
      isDirty: false,
    };

  const metrics = useMemo(() => {
    const settings = visibleCats.map((c) => getSetting(c.id, c));
    return {
      total: visibleCats.length,
      gridCount: settings.filter((s) => s.imageLayout === "grid").length,
      bookNowCount: settings.filter((s) => s.ctaButtonText.toLowerCase().includes("book")).length,
      bookingEnabledCount: settings.filter((s) => s.enableBookingRooms).length,
    };
  }, [visibleCats, editState]);

  const updateField = (
    catId: string,
    field: "imageLayout" | "ctaButtonText" | "enableBookingRooms",
    value: string | boolean
  ) => {
    const cat = visibleCats.find((c) => c.id === catId);
    setEditState((prev) => {
      const current = prev[catId] || {
        imageLayout: cat?.imageLayout === "grid" ? "grid" : "slider",
        ctaButtonText: cat?.ctaButtonText || "Enquire Now",
        enableBookingRooms: Boolean(cat?.enableBookingRooms),
      };
      return {
        ...prev,
        [catId]: {
          ...current,
          [field]: value,
          isDirty: true,
        },
      };
    });
  };

  const handleSave = async (catId: string, catName: string) => {
    const cat = visibleCats.find((c) => c.id === catId);
    const current = getSetting(catId, cat);
    try {
      await catalogService.updateCategory(catId, {
        imageLayout: current.imageLayout,
        ctaButtonText: current.ctaButtonText,
        enableBookingRooms: current.enableBookingRooms,
      });
      setEditState((prev) => ({
        ...prev,
        [catId]: { ...current, isDirty: false },
      }));
      showToast(`Saved UI customization settings for "${catName}"`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save customization", "error");
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center justify-between gap-4 shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
            <Sliders size={20} />
          </div>
          <div>
            <h1 className="text-lg font-extrabold text-slate-900">
              Category Page UI Customization
            </h1>
            <p className="text-xs text-slate-500">
              Control image gallery layouts, CTA button text, and Hotel/Yoga room booking per category
            </p>
          </div>
        </div>
      </div>

      {/* Exact AE 4-Col Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-orange-500" /> Categories
          </span>
          <div className="mt-1 text-2xl font-black text-gray-900">{metrics.total}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs">
          <span className="text-xs font-semibold text-blue-600 uppercase tracking-wider flex items-center gap-1.5">
            <LayoutGrid className="w-3.5 h-3.5" /> Bento Grid (≥5)
          </span>
          <div className="mt-1 text-2xl font-black text-blue-600">{metrics.gridCount}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs">
          <span className="text-xs font-semibold text-orange-600 uppercase tracking-wider flex items-center gap-1.5">
            <Bookmark className="w-3.5 h-3.5" /> Custom Booking CTA
          </span>
          <div className="mt-1 text-2xl font-black text-orange-600">{metrics.bookNowCount}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs">
          <span className="text-xs font-semibold text-emerald-600 uppercase tracking-wider flex items-center gap-1.5">
            <CalendarCheck className="w-3.5 h-3.5" /> Room / Yoga Booking
          </span>
          <div className="mt-1 text-2xl font-black text-emerald-600">
            {metrics.bookingEnabledCount}
          </div>
        </div>
      </div>

      {/* Tabs & Search */}
      <div className="bg-white rounded-2xl border border-gray-200 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
        <div className="flex flex-wrap gap-2">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === tab.key
                  ? "bg-orange-500 text-white shadow-xs"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search category..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:border-orange-500"
          />
        </div>
      </div>

      {/* Customization Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs min-w-[780px]">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-bold uppercase tracking-wider">
                <th className="py-3.5 px-5">Category</th>
                <th className="py-3.5 px-5">Image Layout (≥5 Photos)</th>
                <th className="py-3.5 px-5">CTA Button Text</th>
                <th className="py-3.5 px-5">Room / Yoga Booking</th>
                <th className="py-3.5 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {visibleCats.map((cat) => {
                const state = getSetting(cat.id, cat);
                return (
                  <tr
                    key={cat.id}
                    className={`hover:bg-slate-50/80 transition ${
                      state.isDirty ? "bg-orange-50/35" : ""
                    }`}
                  >
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-orange-50 border border-orange-200/70 flex items-center justify-center">
                          <CategoryVisual
                            name={cat.name}
                            image={cat.image}
                            iconPng={cat.iconPng}
                            iconSvg={cat.iconSvg}
                            icon={cat.icon}
                            imgClassName="w-5 h-5 object-contain"
                            iconClassName="w-4 h-4 text-[#FF6E04]"
                            emojiClassName="text-base leading-none"
                          />
                        </div>
                        <div>
                          <p className="font-bold text-gray-900">{cat.name}</p>
                          <p className="text-[11px] font-mono text-gray-400">/{cat.slug}</p>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-5">
                      <div className="inline-flex bg-gray-100 p-1 rounded-xl">
                        {(
                          [
                            { key: "slider", label: "Slider", Icon: SlidersHorizontal },
                            { key: "grid", label: "Grid", Icon: LayoutGrid },
                          ] as const
                        ).map(({ key, label, Icon }) => (
                          <button
                            key={key}
                            type="button"
                            onClick={() => updateField(cat.id, "imageLayout", key)}
                            className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg font-bold cursor-pointer ${
                              state.imageLayout === key
                                ? "bg-white text-orange-600 shadow-2xs"
                                : "text-gray-500"
                            }`}
                          >
                            <Icon size={12} /> {label}
                          </button>
                        ))}
                      </div>
                    </td>

                    <td className="py-4 px-5">
                      <select
                        value={state.ctaButtonText}
                        onChange={(e) => updateField(cat.id, "ctaButtonText", e.target.value)}
                        className="px-3 py-1.5 rounded-lg border border-gray-300 bg-white font-semibold"
                      >
                        <option value="Enquire Now">Enquire Now</option>
                        <option value="Book Now">Book Now</option>
                        <option value="Get Free Quote">Get Free Quote</option>
                        <option value="Schedule Visit">Schedule Visit</option>
                        <option value="Request Demo">Request Demo</option>
                      </select>
                    </td>

                    <td className="py-4 px-5">
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={state.enableBookingRooms}
                          onChange={(e) =>
                            updateField(cat.id, "enableBookingRooms", e.target.checked)
                          }
                          className="accent-emerald-600 w-4 h-4"
                        />
                        <span className="font-semibold text-gray-700">
                          {state.enableBookingRooms ? "Enabled" : "Disabled"}
                        </span>
                      </label>
                    </td>

                    <td className="py-4 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => handleSave(cat.id, cat.name)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-bold cursor-pointer transition ${
                          state.isDirty
                            ? "bg-orange-500 hover:bg-orange-600 text-white shadow-xs"
                            : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                        }`}
                      >
                        <Check size={13} /> {state.isDirty ? "Save Changes" : "Saved"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
