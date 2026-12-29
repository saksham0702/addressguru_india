"use client";

import React, { useState, useMemo } from "react";
import { Search, X } from "lucide-react";
import { CategoryVisual } from "@/components/common/CategoryVisual";

export interface CategoryPickerOption {
  id: string;
  name: string;
  slug: string;
  icon?: string;
  image?: string;
}

/**
 * Searchable Category Switcher Modal matching AE Forms/ChangeCategoryModal.js
 */
export default function ChangeCategoryModal({
  isOpen,
  onClose,
  currentCategoryId,
  categories,
  onSelectCategory,
  title = "Change Category",
  description = "Select a new category for your listing. Fields and details will update accordingly.",
}: {
  isOpen: boolean;
  onClose: () => void;
  currentCategoryId?: string;
  categories: CategoryPickerOption[];
  onSelectCategory: (cat: CategoryPickerOption) => void;
  title?: string;
  description?: string;
}) {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredCategories = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return [...categories]
      .sort((a, b) => a.name.localeCompare(b.name))
      .filter((c) => !q || c.name.toLowerCase().includes(q));
  }, [categories, searchQuery]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl max-h-[85vh] bg-white rounded-2xl shadow-2xl border border-gray-100 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/50">
          <div>
            <h3 className="text-lg font-bold text-gray-900">{title}</h3>
            <p className="text-xs text-gray-500 mt-0.5">{description}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Search */}
        <div className="px-6 pt-4 pb-2 bg-white">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search category by name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-4 py-2.5 pl-10 pr-4 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6E04] focus:border-transparent"
              autoFocus
            />
          </div>
        </div>

        {/* Grid */}
        <div className="p-6 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 custom-scrollbar">
          {filteredCategories.map((cat) => {
            const isSelected = String(currentCategoryId) === String(cat.id);
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  if (!isSelected) onSelectCategory(cat);
                  onClose();
                }}
                className={`p-3.5 rounded-xl border text-left flex items-center gap-3 transition cursor-pointer ${
                  isSelected
                    ? "bg-orange-50 border-[#FF6E04] ring-2 ring-orange-200"
                    : "bg-white border-gray-200 hover:border-orange-300 hover:bg-orange-50/30"
                }`}
              >
                <div className="w-10 h-10 rounded-lg bg-orange-50 border border-orange-100 flex items-center justify-center shrink-0">
                  <CategoryVisual
                    name={cat.name}
                    image={cat.image}
                    icon={cat.icon}
                    imgClassName="w-6 h-6 object-contain"
                    iconClassName="w-5 h-5 text-[#FF6E04]"
                    emojiClassName="text-lg leading-none"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-gray-900 truncate">{cat.name}</p>
                  <p className="text-[11px] text-gray-500">
                    {isSelected ? "Current Selection" : "Switch category"}
                  </p>
                </div>
              </button>
            );
          })}
          {filteredCategories.length === 0 && (
            <p className="col-span-full text-center text-sm text-gray-400 py-8">
              No matching categories found.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
