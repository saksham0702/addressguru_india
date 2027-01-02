"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Edit2,
  Trash2,
  ExternalLink,
  Settings,
  FolderTree,
  Sliders,
  Sparkles,
  FileText,
  Eye,
  RotateCcw,
  Globe,
} from "lucide-react";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { slugController } from "@/controllers/slug.controller";
import { ConfirmModal } from "@/components/common/Modals";
import { statService, type CategoryListingCounts } from "@/services/stat.service";
import CategoryListingStatsModal from "@/components/admin/CategoryListingStatsModal";
import CreateCategoryWizardModal from "@/components/admin/CreateCategoryWizardModal";
import { Category } from "@/types";
import { CategoryVisual } from "@/components/common/CategoryVisual";
import { AdminPaginationBar } from "@/components/admin/AdminTablePrimitives";

const TYPES = [
  { key: "business", label: "Business" },
  { key: "marketplace", label: "Marketplace" },
  { key: "property", label: "Property" },
  { key: "job", label: "Job" },
];

export default function AdminCategoriesPage() {
  const { categories, cities, addCategory, deleteCategory } = useClassifieds();

  const [activeType, setActiveType] = useState("business");
  const [search, setSearch] = useState("");
  const [listingStatusFilter, setListingStatusFilter] = useState<"all" | "with_listings" | "empty">("all");
  const [defaultCityId, setDefaultCityId] = useState("");
  const [sortBy, setSortBy] = useState<"default" | "most_listings" | "least_listings" | "most_views" | "name_asc">("default");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(50);
  const [createOpen, setCreateOpen] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [localDeleted, setLocalDeleted] = useState<Record<string, boolean>>({});
  const [listingCounts, setListingCounts] = useState<CategoryListingCounts>({
    totalByCategory: {},
    byCategoryAndCity: {},
    viewsByCategory: {},
  });
  const [selectedCityByCat, setSelectedCityByCat] = useState<Record<string, string>>({});
  const [statsModal, setStatsModal] = useState<{
    isOpen: boolean;
    category: Category | null;
    cityId: string;
    cityName: string;
  }>({
    isOpen: false,
    category: null,
    cityId: "",
    cityName: "All Cities",
  });

  useEffect(() => {
    let active = true;
    statService
      .getCategoryListingCounts(activeType)
      .then((counts) => {
        if (active && counts) {
          setListingCounts({
            totalByCategory: counts.totalByCategory || {},
            byCategoryAndCity: counts.byCategoryAndCity || {},
            viewsByCategory: counts.viewsByCategory || {},
          });
        }
      })
      .catch(() => {
        if (active) {
          setListingCounts({ totalByCategory: {}, byCategoryAndCity: {}, viewsByCategory: {} });
        }
      });
    return () => {
      active = false;
    };
  }, [activeType]);

  const getCountForCat = (catId: string | number, overrideCityId?: string) => {
    const cid = overrideCityId !== undefined ? overrideCityId : selectedCityByCat[String(catId)] || defaultCityId;
    if (cid) {
      return listingCounts.byCategoryAndCity?.[String(catId)]?.[cid] ?? 0;
    }
    return listingCounts.totalByCategory?.[String(catId)] ?? 0;
  };

  const getViewsForCat = (catId: string | number) => {
    return listingCounts.viewsByCategory?.[String(catId)] ?? 0;
  };

  const visible = useMemo(() => {
    const filtered = categories
      .filter((c) => !localDeleted[c.id])
      .filter((c) => (!c.type ? activeType === "business" : c.type.toLowerCase() === activeType))
      .filter((c) => `${c.name} ${c.slug}`.toLowerCase().includes(search.toLowerCase()))
      .filter((c) => {
        if (listingStatusFilter === "all") return true;
        const cnt = getCountForCat(c.id);
        return listingStatusFilter === "with_listings" ? cnt > 0 : cnt === 0;
      });

    if (sortBy === "most_listings") {
      return [...filtered].sort((a, b) => getCountForCat(b.id) - getCountForCat(a.id));
    }
    if (sortBy === "least_listings") {
      return [...filtered].sort((a, b) => getCountForCat(a.id) - getCountForCat(b.id));
    }
    if (sortBy === "most_views") {
      return [...filtered].sort((a, b) => getViewsForCat(b.id) - getViewsForCat(a.id));
    }
    if (sortBy === "name_asc") {
      return [...filtered].sort((a, b) => a.name.localeCompare(b.name));
    }
    return filtered;
  }, [categories, localDeleted, activeType, search, listingStatusFilter, sortBy, defaultCityId, selectedCityByCat, listingCounts]);

  const totalPages = Math.max(1, Math.ceil(visible.length / perPage));
  const safePage = Math.min(page, totalPages);
  const paginatedCategories = useMemo(
    () => visible.slice((safePage - 1) * perPage, safePage * perPage),
    [visible, safePage, perPage]
  );

  const resetFilters = () => {
    setSearch("");
    setListingStatusFilter("all");
    setDefaultCityId("");
    setSortBy("default");
    setSelectedCityByCat({});
    setPage(1);
  };

  return (
    <div className="space-y-4">
      {/* Top Action Strip matching AE Category Tools */}
      <div className="bg-white rounded-xl border border-slate-200 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Link
            href="/admin/categories/bulk-features"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 font-bold hover:bg-indigo-100"
          >
            <Sparkles size={13} /> Bulk Features
          </Link>
          <Link
            href="/admin/customization"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-50 border border-orange-200 text-orange-700 font-bold hover:bg-orange-100"
          >
            <Sliders size={13} /> Customization
          </Link>
          <Link
            href="/admin/categories/seo-content"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold hover:bg-emerald-100"
          >
            <FileText size={13} /> City SEO Content
          </Link>
          <Link
            href={`/admin/pages?module=${activeType}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-50 border border-purple-200 text-purple-700 font-bold hover:bg-purple-100"
          >
            <Globe size={13} /> SEO Pages
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Create Category
        </button>
      </div>

      {/* Main Category Card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <FolderTree className="w-5 h-5 text-[#FF6E04]" />
              <span>Categories Management</span>
              <span className="px-2 py-0.5 rounded-full bg-orange-100 text-orange-700 text-xs font-bold">
                {visible.length}
              </span>
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Manage root SEO categories, sub-categories, listing counts, views, and facilities
            </p>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {TYPES.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => {
                    setActiveType(t.key);
                    setSelectedCityByCat({});
                    setPage(1);
                  }}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                    activeType === t.key
                      ? "bg-orange-500 border-orange-500 text-white"
                      : "bg-white border-slate-200 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search categories..."
              className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#FF6E04] sm:w-64"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <select
              value={listingStatusFilter}
              onChange={(e) => {
                setListingStatusFilter(e.target.value as any);
                setPage(1);
              }}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 focus:outline-none focus:border-[#FF6E04]"
              aria-label="Filter by listing count"
            >
              <option value="all">All Categories</option>
              <option value="with_listings">With Listings (&gt; 0)</option>
              <option value="empty">Empty (0 Listings)</option>
            </select>

            <select
              value={defaultCityId}
              onChange={(e) => {
                setDefaultCityId(e.target.value);
                setSelectedCityByCat({});
                setPage(1);
              }}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 focus:outline-none focus:border-[#FF6E04] max-w-[180px]"
              aria-label="Filter counts by city"
            >
              <option value="">Counts: All Cities</option>
              {cities.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  Counts: {c.name}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as any);
                setPage(1);
              }}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 focus:outline-none focus:border-[#FF6E04]"
              aria-label="Sort categories"
            >
              <option value="default">Sort: Default</option>
              <option value="most_listings">Sort: Most Listings</option>
              <option value="least_listings">Sort: Least Listings</option>
              <option value="most_views">Sort: Most Views</option>
              <option value="name_asc">Sort: Name (A–Z)</option>
            </select>

            {(search || listingStatusFilter !== "all" || defaultCityId || sortBy !== "default") && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-600 font-semibold cursor-pointer"
              >
                <RotateCcw size={12} /> Reset
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto max-h-[65vh]">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-slate-600 font-bold z-10">
              <tr>
                <th className="py-3 px-5 w-14">#</th>
                <th className="py-3 px-5">Name</th>
                <th className="py-3 px-5">Icon</th>
                <th className="py-3 px-5">Type</th>
                <th className="py-3 px-5">Sub-Categories</th>
                <th className="py-3 px-5">Listings</th>
                <th className="py-3 px-5">Views</th>
                <th className="py-3 px-5">City</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    No categories match the current filters in &quot;{activeType}&quot;.
                  </td>
                </tr>
              ) : (
                paginatedCategories.map((cat, idx) => {
                  const selectedCityId = selectedCityByCat[cat.id] ?? defaultCityId;
                  const selectedCityName = selectedCityId
                    ? cities.find((c) => String(c.id) === selectedCityId)?.name || "Selected City"
                    : "All Cities";
                  const totalCount = getCountForCat(cat.id, selectedCityId);
                  const totalViews = getViewsForCat(cat.id);

                  return (
                    <tr key={cat.id} className="hover:bg-slate-50 transition">
                      <td className="py-3.5 px-5 font-mono text-slate-400">{(safePage - 1) * perPage + idx + 1}</td>
                      <td className="py-3.5 px-5">
                        <p className="font-bold text-slate-900">{cat.name}</p>
                        <p className="text-[11px] font-mono text-blue-600">/{cat.slug}</p>
                      </td>
                      <td className="py-3.5 px-5">
                        <div
                          className="w-11 h-11 rounded-xl border border-slate-200 flex items-center justify-center text-lg shadow-2xs"
                          style={{ backgroundColor: cat.colorBg || "#f8fafc" }}
                        >
                          <CategoryVisual
                            name={cat.name}
                            image={cat.image}
                            iconPng={cat.iconPng}
                            iconSvg={cat.iconSvg}
                            icon={cat.icon}
                            imgClassName="w-6 h-6 object-contain"
                            iconClassName="w-5 h-5 text-[#FF6E04]"
                            emojiClassName="text-lg leading-none"
                          />
                        </div>
                      </td>
                      <td className="py-3.5 px-5">
                        <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-[11px] font-bold capitalize">
                          {cat.type || "business"}
                        </span>
                      </td>
                      <td className="py-3.5 px-5">
                        <Link
                          href={`/admin/categories/${cat.slug}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-[11px]"
                        >
                          {(cat.subCategories || []).length} sub-categories
                        </Link>
                      </td>
                      <td className="py-3.5 px-5">
                        <span
                          className={`inline-flex items-center justify-center min-w-[2.25rem] px-2.5 py-1 rounded-full font-bold text-xs border ${
                            totalCount === 0
                              ? "bg-slate-100 text-slate-500 border-slate-200"
                              : "bg-emerald-50 text-emerald-700 border-emerald-200"
                          }`}
                        >
                          {totalCount.toLocaleString("en-IN")}
                        </span>
                      </td>
                      <td className="py-3.5 px-5">
                        <span className="font-semibold text-slate-700">
                          {totalViews.toLocaleString("en-IN")}
                        </span>
                      </td>
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-1.5">
                          <select
                            value={selectedCityId}
                            onChange={(e) =>
                              setSelectedCityByCat((prev) => ({
                                ...prev,
                                [cat.id]: e.target.value,
                              }))
                            }
                            className="text-xs border border-slate-300 rounded-md px-2 py-1.5 bg-white text-slate-700 focus:outline-none focus:border-[#FF6E04] max-w-[150px]"
                            aria-label={`Select city for ${cat.name}`}
                          >
                            <option value="">All Cities</option>
                            {cities.map((city) => (
                              <option key={city.id} value={String(city.id)}>
                                {city.name}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() =>
                              setStatsModal({
                                isOpen: true,
                                category: cat,
                                cityId: selectedCityId,
                                cityName: selectedCityName,
                              })
                            }
                            className="rounded-md border border-slate-200 p-2 hover:bg-blue-50 text-blue-600 transition cursor-pointer shrink-0"
                            title={`View ${cat.name} listings & stats (${selectedCityName})`}
                            aria-label={`View ${cat.name} listings and stats`}
                          >
                            <Eye size={15} />
                          </button>
                        </div>
                      </td>
                      <td className="py-3.5 px-5">
                        <div className="flex justify-end gap-1.5">
                          <Link
                            href={`/admin/categories/additional-info/${cat.id}`}
                            className="rounded-md border border-slate-200 p-2 hover:bg-slate-100 text-slate-700"
                            title="Additional Form Fields"
                          >
                            <Settings size={15} />
                          </Link>
                          <Link
                            href={`/admin/categories/${cat.slug}`}
                            className="rounded-md border border-slate-200 p-2 hover:bg-emerald-50 text-emerald-600"
                            title="Manage Subcategories"
                          >
                            <Plus size={15} />
                          </Link>
                          <Link
                            href={`/admin/categories/edit/${cat.id}`}
                            className="rounded-md border border-slate-200 p-2 hover:bg-blue-50 text-blue-600"
                            title="Edit Category & Assigned Features"
                          >
                            <Edit2 size={15} />
                          </Link>
                          <Link
                            href={`/admin/pages?module=${activeType}&categoryId=${cat.id}`}
                            className="rounded-md border border-slate-200 p-2 hover:bg-purple-50 text-purple-600"
                            title={`Manage SEO Pages for ${cat.name}`}
                          >
                            <Globe size={15} />
                          </Link>
                          <Link
                            href={slugController.getCategoryUrl(cat.slug)}
                            target="_blank"
                            className="rounded-md border border-slate-200 p-2 hover:bg-orange-50 text-orange-600"
                            title="Open Public Page"
                          >
                            <ExternalLink size={15} />
                          </Link>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(cat)}
                            className="rounded-md border border-slate-200 p-2 hover:bg-red-50 text-red-600 cursor-pointer"
                            title="Delete Category"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="px-5 py-3 border-t border-slate-200 bg-slate-50/70">
          <AdminPaginationBar
            page={safePage}
            totalPages={totalPages}
            totalItems={visible.length}
            entriesPerPage={perPage}
            itemLabel="categories"
            entriesOptions={[25, 50, 100]}
            onEntriesPerPageChange={(n) => {
              setPerPage(n);
              setPage(1);
            }}
            onPageChange={(p) => setPage(p)}
          />
        </div>
      </div>

      {/* 4-Step Create Category Wizard Modal */}
      <CreateCategoryWizardModal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        activeType={activeType}
      />

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Category?"
        message={`Delete "${deleteTarget?.name}" permanently?`}
        confirmText="Delete Category"
        danger
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteCategory(String(deleteTarget.id));
          setLocalDeleted((prev) => ({ ...prev, [deleteTarget.id]: true }));
          setDeleteTarget(null);
        }}
      />

      <CategoryListingStatsModal
        isOpen={statsModal.isOpen}
        onClose={() => setStatsModal((prev) => ({ ...prev, isOpen: false }))}
        category={statsModal.category}
        cityId={statsModal.cityId}
        cityName={statsModal.cityName}
        moduleType={activeType}
        cities={cities}
      />
    </div>
  );
}
