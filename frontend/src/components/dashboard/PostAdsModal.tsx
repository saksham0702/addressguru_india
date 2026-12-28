"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  Home,
  ShoppingBag,
  Briefcase,
  X,
  ArrowRight,
  ArrowLeft,
  FolderOpen,
  Search,
  Loader2,
} from "lucide-react";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { catalogService } from "@/services/catalog.service";
import { CategoryVisual } from "@/components/common/CategoryVisual";
import { Category, SubCategory } from "@/types";

export type PostAdModuleType = "business" | "property" | "marketplace" | "job";

interface PostAdsModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialModule?: PostAdModuleType;
}

type PropertyPurpose = "sale" | "rent" | "lease";

const POST_OPTIONS: {
  type: PostAdModuleType;
  title: string;
  subtitle: string;
  href: string;
  icon: React.ComponentType<{ size?: number }>;
  accent: string;
}[] = [
  {
    type: "business",
    title: "Business Listings",
    subtitle: "Publish company profile at /{slug}, receive direct calls & leads",
    href: "/dashboard/listing-forms",
    icon: Building2,
    accent: "bg-orange-50 text-[#FF6E04] border-orange-200",
  },
  {
    type: "property",
    title: "Properties",
    subtitle: "Post flats, villas, commercial offices or plots for rent, sale or lease",
    href: "/dashboard/properties-listing",
    icon: Home,
    accent: "bg-blue-50 text-blue-700 border-blue-200",
  },
  {
    type: "job",
    title: "Jobs",
    subtitle: "Hire across Indian metros with zero agency commission",
    href: "/dashboard/jobs-listing",
    icon: Briefcase,
    accent: "bg-purple-50 text-purple-700 border-purple-200",
  },
  {
    type: "marketplace",
    title: "Marketplace",
    subtitle: "Sell electronics, furniture, vehicles or industrial supplies",
    href: "/dashboard/marketplace-listing",
    icon: ShoppingBag,
    accent: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
];

function isTopLevelCategory(cat: Category): boolean {
  const parentId = (cat as Category & { parentId?: number | string | null }).parentId;
  return parentId == null && !/\btest\b/i.test(cat.name || "");
}

function getModuleTopCategories(categories: Category[], moduleType: PostAdModuleType): Category[] {
  return categories
    .filter((c) => {
      const t = String(c.type || "business").toLowerCase();
      return t === moduleType && isTopLevelCategory(c);
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

function buildFormUrl(
  mod: (typeof POST_OPTIONS)[number],
  category: Category,
  subCategory?: Pick<SubCategory, "id" | "slug" | "name"> | null,
  propertyPurpose?: PropertyPurpose
): string {
  const params = new URLSearchParams();
  params.set("categoryId", String(category.id));
  if (mod.type !== "business") {
    params.set("id", String(category.id));
  }
  params.set("category", category.slug);
  params.set("categoryName", category.slug);

  if (mod.type === "property" && propertyPurpose) {
    params.set("type", propertyPurpose);
  }

  if (subCategory) {
    params.set("subCategoryId", String(subCategory.id));
    params.set("subCategory", String(subCategory.id));
    params.set("subCategoryName", subCategory.slug || subCategory.name);
  }

  return `${mod.href}?${params.toString()}`;
}

/**
 * 3-step AE-parity Post Ads selector modal:
 * Step 1: Modules (Business Listings, Properties, Jobs, Marketplace)
 * Step 2: Searchable live top-level Categories (+ For Sale/Rent/Lease toggle for Properties)
 * Step 3: Searchable live Sub-Categories (when available) so categoryId & subCategoryId are stored on submit.
 */
export function PostAdsModal({ isOpen, onClose, initialModule }: PostAdsModalProps) {
  const router = useRouter();
  const { categories } = useClassifieds();

  const [selectedModule, setSelectedModule] = useState<(typeof POST_OPTIONS)[number] | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [subCategories, setSubCategories] = useState<SubCategory[]>([]);
  const [autoEnteredCategory, setAutoEnteredCategory] = useState(false);
  const [loadingSubs, setLoadingSubs] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [propertyPurpose, setPropertyPurpose] = useState<PropertyPurpose>("sale");

  const openCategory = async (
    mod: (typeof POST_OPTIONS)[number],
    cat: Category,
    autoEntered = false
  ) => {
    setSearchQuery("");
    const embeddedSubs = Array.isArray(cat.subCategories) ? cat.subCategories : [];

    // Fetch latest subcategories from backend API (mirrors AE BusinessListingCategories.js)
    setLoadingSubs(true);
    let resolvedSubs: SubCategory[] = embeddedSubs;
    try {
      const apiSubs = await catalogService.getSubCategories(cat.id);
      if (Array.isArray(apiSubs) && apiSubs.length > 0) {
        resolvedSubs = apiSubs.map((s) => ({
          id: String(s.id),
          name: s.name,
          slug: s.slug,
          categoryId: String(cat.id),
        }));
      }
    } catch {
      // Fallback to embedded subcategories when API call fails
    } finally {
      setLoadingSubs(false);
    }

    if (resolvedSubs.length > 0) {
      setSelectedCategory(cat);
      setSubCategories(resolvedSubs);
      setAutoEnteredCategory(autoEntered);
      return;
    }

    // No subcategories -> redirect straight with categoryId + category (+ property purpose)
    const targetUrl = buildFormUrl(mod, cat, null, propertyPurpose);
    resetState();
    onClose();
    router.push(targetUrl);
  };

  const resetState = () => {
    setSelectedModule(null);
    setSelectedCategory(null);
    setSubCategories([]);
    setAutoEnteredCategory(false);
    setLoadingSubs(false);
    setSearchQuery("");
    setPropertyPurpose("sale");
  };

  // Sync modal state whenever opened or initialModule changes
  useEffect(() => {
    if (!isOpen) return;
    setSelectedCategory(null);
    setSubCategories([]);
    setAutoEnteredCategory(false);
    setLoadingSubs(false);
    setSearchQuery("");
    setPropertyPurpose("sale");

    if (initialModule) {
      const found = POST_OPTIONS.find((o) => o.type === initialModule) || null;
      setSelectedModule(found);
      if (found) {
        const topCats = getModuleTopCategories(categories, found.type);
        if (topCats.length === 1 && (topCats[0].subCategories?.length || 0) > 0) {
          setSelectedCategory(topCats[0]);
          setSubCategories(topCats[0].subCategories || []);
          setAutoEnteredCategory(true);
        }
      }
    } else {
      setSelectedModule(null);
    }
  }, [isOpen, initialModule, categories]);

  const moduleCategories = useMemo(() => {
    if (!selectedModule) return [];
    return getModuleTopCategories(categories, selectedModule.type);
  }, [categories, selectedModule]);

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return moduleCategories;
    return moduleCategories.filter(
      (c) => c.name.toLowerCase().includes(q) || c.slug.toLowerCase().includes(q)
    );
  }, [moduleCategories, searchQuery]);

  const filteredSubCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return subCategories;
    return subCategories.filter(
      (s) => s.name.toLowerCase().includes(q) || (s.slug || "").toLowerCase().includes(q)
    );
  }, [subCategories, searchQuery]);

  if (!isOpen) return null;

  const handleClose = () => {
    resetState();
    onClose();
  };

  const handleSelectModule = (mod: (typeof POST_OPTIONS)[number]) => {
    setSelectedModule(mod);
    setSelectedCategory(null);
    setSubCategories([]);
    setAutoEnteredCategory(false);
    setSearchQuery("");

    const topCats = getModuleTopCategories(categories, mod.type);
    // Single top-level category (e.g. Jobs & Hiring) -> jump straight into its subcategories
    if (topCats.length === 1 && (topCats[0].subCategories?.length || 0) > 0) {
      setSelectedCategory(topCats[0]);
      setSubCategories(topCats[0].subCategories || []);
      setAutoEnteredCategory(true);
    }
  };

  const handleBack = () => {
    setSearchQuery("");
    if (selectedCategory && !autoEnteredCategory) {
      setSelectedCategory(null);
      setSubCategories([]);
      return;
    }
    setSelectedCategory(null);
    setSubCategories([]);
    setAutoEnteredCategory(false);
    setSelectedModule(null);
  };

  const handleSelectSubCategory = (sub: SubCategory | null) => {
    if (!selectedModule || !selectedCategory) return;
    const targetUrl = buildFormUrl(selectedModule, selectedCategory, sub, propertyPurpose);
    resetState();
    onClose();
    router.push(targetUrl);
  };

  const headerTitle = selectedCategory
    ? `Select ${selectedCategory.name} Sub-Category`
    : selectedModule
    ? `Select ${selectedModule.title} Category`
    : "Post Ads — Choose a Module";

  const headerSubtitle = selectedCategory
    ? `Step 3: Choose a specific ${selectedCategory.name} sub-category so its ID is saved with your listing.`
    : selectedModule
    ? `Step 2: Pick a category under ${selectedModule.title}${
        selectedModule.type === "property" ? " and select Sale, Rent, or Lease." : "."
      }`
    : "Step 1: Select a module (Business Listings, Properties, Jobs, or Marketplace).";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="bg-white rounded-2xl max-w-3xl w-full p-6 shadow-2xl border border-gray-200 animate-in fade-in zoom-in-95 duration-150 max-h-[88vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-gray-100 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {selectedModule && (
              <button
                type="button"
                onClick={handleBack}
                className="p-1.5 rounded-lg text-gray-500 hover:text-gray-800 hover:bg-gray-100 cursor-pointer shrink-0"
                aria-label="Go back"
              >
                <ArrowLeft size={16} />
              </button>
            )}
            <div className="min-w-0">
              <h2 className="text-lg font-black text-gray-900 truncate">{headerTitle}</h2>
              <p className="text-xs text-gray-500 mt-0.5">{headerSubtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-2 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 cursor-pointer shrink-0"
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto pt-5">
          {!selectedModule ? (
            /* STEP 1: Modules */
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {POST_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const catCount = getModuleTopCategories(categories, opt.type).length;
                return (
                  <button
                    key={opt.type}
                    type="button"
                    onClick={() => handleSelectModule(opt)}
                    className="text-left group p-4 rounded-xl border border-gray-200 hover:border-[#FF6E04] hover:shadow-md transition-all flex flex-col justify-between gap-3 bg-white cursor-pointer"
                  >
                    <div className="flex items-start justify-between w-full">
                      <div
                        className={`w-10 h-10 rounded-xl border flex items-center justify-center ${opt.accent}`}
                      >
                        <Icon size={18} />
                      </div>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                        {catCount} {catCount === 1 ? "Category" : "Categories"}
                      </span>
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-gray-900 group-hover:text-[#FF6E04] flex items-center justify-between">
                        <span>{opt.title}</span>
                        <ArrowRight
                          size={14}
                          className="opacity-0 group-hover:opacity-100 transition-opacity"
                        />
                      </h3>
                      <p className="text-[11px] text-gray-500 mt-1 leading-relaxed">
                        {opt.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : loadingSubs ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2.5 text-gray-500">
              <Loader2 size={24} className="animate-spin text-[#FF6E04]" />
              <p className="text-xs font-medium">Loading sub-categories...</p>
            </div>
          ) : selectedCategory ? (
            /* STEP 3: Sub-Categories */
            <div className="space-y-4">
              {selectedModule.type === "property" && (
                <div className="flex justify-center">
                  <div className="bg-gray-100 p-1 rounded-full inline-flex gap-1">
                    {(["sale", "rent", "lease"] as PropertyPurpose[]).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setPropertyPurpose(t)}
                        className={`px-5 py-1.5 rounded-full text-xs font-bold capitalize cursor-pointer transition-all ${
                          propertyPurpose === t
                            ? "bg-[#FF6E04] text-white shadow-sm"
                            : "bg-transparent text-gray-600 hover:bg-gray-200"
                        }`}
                      >
                        For {t}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="relative">
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`Search ${selectedCategory.name} sub-categories...`}
                  className="w-full pl-9 pr-8 py-2 text-xs border border-gray-200 rounded-lg focus:outline-none focus:border-[#FF6E04] focus:ring-2 focus:ring-orange-100"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              {filteredSubCategories.length === 0 ? (
                <div className="p-6 rounded-xl border border-dashed border-gray-200 text-center space-y-2">
                  <p className="text-xs text-gray-500">
                    No sub-categories matched &ldquo;{searchQuery}&rdquo;.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 max-h-[340px] overflow-y-auto pr-1">
                  {filteredSubCategories.map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => handleSelectSubCategory(sub)}
                      className="flex items-center justify-between p-3 rounded-xl border border-gray-200 hover:border-[#FF6E04] hover:bg-orange-50/40 text-left transition cursor-pointer"
                    >
                      <div className="min-w-0 pr-2">
                        <p className="text-xs font-bold text-gray-900 truncate">{sub.name}</p>
                        <p className="text-[10px] text-gray-400 truncate">ID #{sub.id}</p>
                      </div>
                      <ArrowRight size={14} className="text-[#FF6E04] shrink-0" />
                    </button>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap justify-between items-center gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={handleBack}
                  className="text-xs font-semibold text-gray-500 hover:text-gray-800 cursor-pointer"
                >
                  &larr; {autoEnteredCategory ? "Change Module" : "Back to Categories"}
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectSubCategory(null)}
                  className="text-xs font-bold text-[#FF6E04] hover:underline cursor-pointer"
                >
                  Continue with General {selectedCategory.name} &rarr;
                </button>
              </div>
            </div>
          ) : (
            /* STEP 2: Categories */
            <div className="space-y-4">
              {selectedModule.type === "property" && (
                <div className="flex justify-center">
                  <div className="bg-gray-100 p-1 rounded-full inline-flex gap-1">
                    {(["sale", "rent", "lease"] as PropertyPurpose[]).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setPropertyPurpose(t)}
                        className={`px-5 py-1.5 rounded-full text-xs font-bold capitalize cursor-pointer transition-all ${
                          propertyPurpose === t
                            ? "bg-[#FF6E04] text-white shadow-sm"
                            : "bg-transparent text-gray-600 hover:bg-gray-200"
                        }`}
                      >
                        For {t}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {moduleCategories.length > 0 && (
                <div className="relative">
                  <Search
                    size={15}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={`Search ${selectedModule.title.toLowerCase()} categories...`}
                    className="w-full pl-9 pr-8 py-2 text-xs border border-gray-200 rounded-lg focus:outline-none focus:border-[#FF6E04] focus:ring-2 focus:ring-orange-100"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
                      aria-label="Clear search"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              )}

              {moduleCategories.length === 0 ? (
                <div className="p-6 rounded-xl border border-dashed border-gray-200 text-center space-y-3">
                  <FolderOpen size={24} className="mx-auto text-gray-300" />
                  <p className="text-xs text-gray-500">
                    No categories configured for {selectedModule.title} yet. You can still open the
                    posting form directly.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      const href = selectedModule.href;
                      handleClose();
                      router.push(
                        selectedModule.type === "property"
                          ? `${href}?type=${propertyPurpose}`
                          : href
                      );
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#FF6E04] hover:bg-orange-600 text-white text-xs font-bold cursor-pointer"
                  >
                    Continue to {selectedModule.title} Form <ArrowRight size={14} />
                  </button>
                </div>
              ) : filteredCategories.length === 0 ? (
                <div className="p-6 rounded-xl border border-dashed border-gray-200 text-center">
                  <p className="text-xs text-gray-500">
                    No categories matched &ldquo;{searchQuery}&rdquo;.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 max-h-[340px] overflow-y-auto pr-1">
                  {filteredCategories.map((cat) => {
                    const subCount = cat.subCategories?.length || 0;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => openCategory(selectedModule, cat)}
                        className="flex items-center gap-3 p-3 rounded-xl border border-gray-200 hover:border-[#FF6E04] hover:bg-orange-50/40 text-left transition cursor-pointer"
                      >
                        <div className="w-9 h-9 rounded-lg bg-gray-50 border border-gray-100 flex items-center justify-center shrink-0 overflow-hidden">
                          <CategoryVisual
                            name={cat.name}
                            image={cat.image}
                            iconPng={cat.iconPng}
                            iconSvg={cat.iconSvg}
                            icon={cat.icon}
                            imgClassName="w-7 h-7 object-contain"
                            iconClassName="w-6 h-6 text-[#FF6E04]"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-gray-900 truncate">{cat.name}</p>
                          <p className="text-[10px] text-gray-400 truncate">
                            {subCount > 0 ? `${subCount} sub-categories` : `ID #${cat.id}`}
                          </p>
                        </div>
                        <ArrowRight size={14} className="text-[#FF6E04] shrink-0" />
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex justify-between items-center pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedModule(null);
                    setSearchQuery("");
                  }}
                  className="text-xs font-semibold text-gray-500 hover:text-gray-800 cursor-pointer"
                >
                  &larr; Change Module
                </button>
                <span className="text-[10px] text-gray-400">
                  Category ID is attached automatically
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
