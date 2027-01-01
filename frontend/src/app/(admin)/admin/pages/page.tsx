"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Globe,
  RefreshCw,
  Plus,
  Edit2,
  Trash2,
  ExternalLink,
  Search,
  ArrowRightLeft,
  RotateCcw,
  CheckCircle2,
  XCircle,
  X,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  BookmarkCheck,
  Sliders,
} from "lucide-react";
import { apiClient } from "@/lib/http/apiClient";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { useToast } from "@/providers/ToastProvider";
import { ConfirmModal } from "@/components/common/Modals";
import { useAuth } from "@/providers/AuthProvider";

interface SeoPageRow {
  id: number;
  url: string;
  normalizedPath?: string | null;
  module: string;
  categoryId: number | null;
  cityId: number | null;
  cityName?: string | null;
  citySlug?: string | null;
  locality?: string | null;
  pattern?: string | null;
  isLegacy: boolean;
  isCanonical: boolean;
  status: boolean;
  listingCount: number;
  metaTitle?: string | null;
  metaDescription?: string | null;
  redirectFrom?: string[];
  category?: { id: number; name: string; slug: string; type?: string } | null;
  city?: { id: number; name: string; slug: string } | null;
}

interface SeoStats {
  total: number;
  legacy: number;
  auto: number;
  custom: number;
  redirects: number;
}

const MODULES = [
  { key: "all", label: "All Modules" },
  { key: "business", label: "Business" },
  { key: "property", label: "Property" },
  { key: "marketplace", label: "Marketplace" },
  { key: "job", label: "Job" },
];

const MODULE_BADGE: Record<string, string> = {
  business: "bg-orange-50 text-orange-700 border-orange-200",
  property: "bg-emerald-50 text-emerald-700 border-emerald-200",
  marketplace: "bg-indigo-50 text-indigo-700 border-indigo-200",
  job: "bg-blue-50 text-blue-700 border-blue-200",
};

function AdminSeoPagesContent() {
  const searchParams = useSearchParams();
  const { authReady } = useAuth();
  const { categories, cities } = useClassifieds();
  const { showToast } = useToast();

  const initialModule = (searchParams.get("module") || "all").toLowerCase();
  const initialCategoryId = searchParams.get("categoryId") || "";
  const initialCityId = searchParams.get("cityId") || "";

  const [moduleFilter, setModuleFilter] = useState(
    ["all", "business", "property", "marketplace", "job"].includes(initialModule)
      ? initialModule
      : "all"
  );
  const [categoryFilter, setCategoryFilter] = useState(initialCategoryId);
  const [cityFilter, setCityFilter] = useState(initialCityId);
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);

  const [extraCities, setExtraCities] = useState<{ id: string | number; name: string; slug: string }[]>([]);
  const [rows, setRows] = useState<SeoPageRow[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [stats, setStats] = useState<SeoStats>({ total: 0, legacy: 0, auto: 0, custom: 0, redirects: 0 });
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const [editTarget, setEditTarget] = useState<SeoPageRow | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SeoPageRow | null>(null);
  const [saving, setSaving] = useState(false);

  const [formState, setFormState] = useState({
    url: "",
    module: "business",
    categoryId: "",
    cityId: "",
    locality: "",
    metaTitle: "",
    metaDescription: "",
    status: true,
    isCanonical: true,
  });

  // Load expanded cities list once for dropdown convenience
  useEffect(() => {
    let active = true;
    apiClient
      .get<any[]>("/locations/cities", { limit: 400 })
      .then((res) => {
        if (active && Array.isArray(res)) {
          setExtraCities(res.map((c) => ({ id: c.id, name: c.name, slug: c.slug })));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const cityOptions = useMemo(() => {
    const merged = extraCities.length > 0 ? extraCities : cities;
    return [...merged].sort((a, b) => a.name.localeCompare(b.name));
  }, [extraCities, cities]);

  const categoryOptions = useMemo(() => {
    return categories
      .filter((c) => !(c as any).parentId)
      .filter((c) => {
        if (moduleFilter === "all") return true;
        return (c.type || "business").toLowerCase() === moduleFilter;
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [categories, moduleFilter]);

  const modalCategoryOptions = useMemo(() => {
    return categories
      .filter((c) => !(c as any).parentId)
      .filter((c) => (c.type || "business").toLowerCase() === formState.module)
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [categories, formState.module]);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const fetchPages = useCallback(async () => {
    if (!authReady || !apiClient.hasAuthToken()) return;
    setLoading(true);
    try {
      const res = await apiClient.get<{
        pages: SeoPageRow[];
        total: number;
        page: number;
        totalPages: number;
        stats: SeoStats;
      }>("/surls/admin", {
        module: moduleFilter,
        categoryId: categoryFilter || undefined,
        cityId: cityFilter || undefined,
        type: typeFilter,
        status: statusFilter,
        search: debouncedSearch || undefined,
        page,
        limit: 25,
      });
      setRows(Array.isArray(res?.pages) ? res.pages : []);
      setTotal(Number(res?.total || 0));
      setTotalPages(Math.max(1, Number(res?.totalPages || 1)));
      if (res?.stats) setStats(res.stats);
    } catch (err: any) {
      showToast(err?.message || "Failed to load SEO pages", "error");
    } finally {
      setLoading(false);
    }
  }, [authReady, moduleFilter, categoryFilter, cityFilter, typeFilter, statusFilter, debouncedSearch, page, showToast]);

  useEffect(() => {
    fetchPages();
  }, [fetchPages]);

  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await apiClient.post<{ created: number }>("/surls/admin/sync", {});
      showToast(`Synced SEO pages! Created ${res?.created ?? 0} new page(s).`, "success");
      fetchPages();
    } catch (err: any) {
      showToast(err?.message || "Sync failed", "error");
    } finally {
      setSyncing(false);
    }
  };

  const openCreateModal = () => {
    setFormState({
      url: "",
      module: moduleFilter !== "all" ? moduleFilter : "business",
      categoryId: categoryFilter || "",
      cityId: cityFilter || "",
      locality: "",
      metaTitle: "",
      metaDescription: "",
      status: true,
      isCanonical: true,
    });
    setCreateOpen(true);
  };

  const openEditModal = (row: SeoPageRow) => {
    setEditTarget(row);
    setFormState({
      url: row.url,
      module: (row.module || "business").toLowerCase(),
      categoryId: row.categoryId ? String(row.categoryId) : "",
      cityId: row.cityId ? String(row.cityId) : "",
      locality: row.locality || "",
      metaTitle: row.metaTitle || "",
      metaDescription: row.metaDescription || "",
      status: Boolean(row.status),
      isCanonical: Boolean(row.isCanonical),
    });
  };

  const handleSaveCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.url.trim()) {
      showToast("URL path is required", "error");
      return;
    }
    setSaving(true);
    try {
      await apiClient.post("/surls/admin", {
        url: formState.url.trim(),
        module: formState.module,
        categoryId: formState.categoryId ? Number(formState.categoryId) : null,
        cityId: formState.cityId ? Number(formState.cityId) : null,
        locality: formState.locality.trim() || null,
        metaTitle: formState.metaTitle.trim() || null,
        metaDescription: formState.metaDescription.trim() || null,
        status: formState.status,
        isCanonical: formState.isCanonical,
      });
      showToast("Custom SEO page created!", "success");
      setCreateOpen(false);
      fetchPages();
    } catch (err: any) {
      showToast(err?.message || "Could not create SEO page", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget || !formState.url.trim()) return;
    setSaving(true);
    try {
      const slugChanged = formState.url.trim() !== editTarget.url;
      await apiClient.patch(`/surls/admin/${editTarget.id}`, {
        url: formState.url.trim(),
        module: formState.module,
        categoryId: formState.categoryId ? Number(formState.categoryId) : null,
        cityId: formState.cityId ? Number(formState.cityId) : null,
        locality: formState.locality.trim() || null,
        metaTitle: formState.metaTitle.trim() || null,
        metaDescription: formState.metaDescription.trim() || null,
        status: formState.status,
        isCanonical: formState.isCanonical,
      });
      showToast(
        slugChanged
          ? `Updated! '${editTarget.url}' now permanently 301-redirects to '${formState.url.trim()}'.`
          : "SEO page updated.",
        "success"
      );
      setEditTarget(null);
      fetchPages();
    } catch (err: any) {
      showToast(err?.message || "Could not update SEO page", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (row: SeoPageRow) => {
    try {
      await apiClient.patch(`/surls/admin/${row.id}`, { status: !row.status });
      setRows((prev) => prev.map((r) => (r.id === row.id ? { ...r, status: !r.status } : r)));
      showToast(row.status ? "Page set inactive" : "Page activated", "success");
    } catch (err: any) {
      showToast(err?.message || "Failed to toggle status", "error");
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await apiClient.delete(`/surls/admin/${deleteTarget.id}`);
      showToast("SEO page deleted", "success");
      setDeleteTarget(null);
      fetchPages();
    } catch (err: any) {
      showToast(err?.message || "Failed to delete SEO page", "error");
    }
  };

  const resetFilters = () => {
    setModuleFilter("all");
    setCategoryFilter("");
    setCityFilter("");
    setTypeFilter("all");
    setStatusFilter("all");
    setSearchInput("");
    setDebouncedSearch("");
    setPage(1);
  };

  const renderTypeBadge = (row: SeoPageRow) => {
    if (!row.isCanonical) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
          <ArrowRightLeft className="w-3 h-3" /> 301 Duplicate
        </span>
      );
    }
    if (row.isLegacy) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
          <BookmarkCheck className="w-3 h-3" /> Legacy Indexed
        </span>
      );
    }
    if (row.pattern === "auto_top_cat_city") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <Sparkles className="w-3 h-3" /> Auto (top-*)
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
        <Sliders className="w-3 h-3" /> Custom
      </span>
    );
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-2xs">
        <div>
          <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Globe className="w-5 h-5 text-[#FF6E04]" />
            <span>SEO Pages &amp; 301 Redirects</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage Google-indexed legacy URLs, auto-generated <code className="bg-slate-100 px-1 rounded">/top-category-in-city</code> pages, custom slugs, and permanent HTTP 301 redirects.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSync}
            disabled={syncing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`} />
            {syncing ? "Syncing..." : "Sync & Auto-Generate Pages"}
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#FF6E04] hover:bg-orange-600 text-white text-xs font-bold shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Create Custom Page
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { label: "Total Pages", val: stats.total, color: "text-slate-900", bg: "bg-white" },
          { label: "Legacy Indexed", val: stats.legacy, color: "text-indigo-700", bg: "bg-indigo-50/40" },
          { label: "Auto (top-*)", val: stats.auto, color: "text-emerald-700", bg: "bg-emerald-50/40" },
          { label: "Custom / Edited", val: stats.custom, color: "text-purple-700", bg: "bg-purple-50/40" },
          { label: "301 Redirects", val: stats.redirects, color: "text-amber-700", bg: "bg-amber-50/40" },
        ].map((card) => (
          <div key={card.label} className={`${card.bg} rounded-xl border border-slate-200 p-4 shadow-2xs`}>
            <p className="text-[11px] font-semibold text-slate-500">{card.label}</p>
            <p className={`text-2xl font-black mt-1 ${card.color}`}>
              {card.val.toLocaleString("en-IN")}
            </p>
          </div>
        ))}
      </div>

      {/* Filters & Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 bg-slate-50 border-b border-slate-200 space-y-3">
          {/* Module tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {MODULES.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => {
                    setModuleFilter(m.key);
                    setCategoryFilter("");
                    setPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                    moduleFilter === m.key
                      ? "bg-[#FF6E04] border-[#FF6E04] text-white"
                      : "bg-white border-slate-200 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search URL, category, city, locality..."
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#FF6E04]"
              />
            </div>
          </div>

          {/* Secondary filters */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 max-w-[200px]"
            >
              <option value="">All Categories</option>
              {categoryOptions.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              value={cityFilter}
              onChange={(e) => {
                setCityFilter(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 max-w-[180px]"
            >
              <option value="">All Cities</option>
              {cityOptions.map((c) => (
                <option key={String(c.id)} value={String(c.id)}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700"
            >
              <option value="all">All Types</option>
              <option value="legacy">Legacy Indexed</option>
              <option value="auto">Auto (top-...)</option>
              <option value="custom">Custom / Edited</option>
              <option value="redirects">Has 301 Redirects</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>

            {(moduleFilter !== "all" ||
              categoryFilter ||
              cityFilter ||
              typeFilter !== "all" ||
              statusFilter !== "all" ||
              searchInput) && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-600 font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
            )}

            <span className="ml-auto text-[11px] font-semibold text-slate-500">
              {total.toLocaleString("en-IN")} page(s) matched
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
              <tr>
                <th className="py-3 px-4">Live URL &amp; Redirects</th>
                <th className="py-3 px-4">Module</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">City / Locality</th>
                <th className="py-3 px-4 text-center">Listings</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    Loading SEO pages...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    No SEO pages match the current filters.
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50 transition">
                    <td className="py-3 px-4 max-w-[340px]">
                      <div className="flex items-center gap-1.5">
                        <Link
                          href={row.url}
                          target="_blank"
                          className="font-mono text-[11px] font-semibold text-blue-600 hover:underline truncate"
                          title={row.url}
                        >
                          {row.url}
                        </Link>
                      </div>
                      {row.metaTitle && (
                        <p className="text-[10px] text-slate-500 truncate mt-0.5">{row.metaTitle}</p>
                      )}
                      {Array.isArray(row.redirectFrom) && row.redirectFrom.length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          <span
                            title={`301 redirects from:\n${row.redirectFrom.join("\n")}`}
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-[10px] font-bold text-amber-800"
                          >
                            <ArrowRightLeft className="w-2.5 h-2.5" />
                            {row.redirectFrom.length} old URL{row.redirectFrom.length > 1 ? "s" : ""} → 301
                          </span>
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border capitalize ${
                          MODULE_BADGE[row.module] || "bg-slate-100 text-slate-700 border-slate-200"
                        }`}
                      >
                        {row.module || "business"}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-800">
                      {row.category?.name || <span className="text-slate-400">—</span>}
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      <p className="font-medium">{row.city?.name || row.cityName || "—"}</p>
                      {row.locality && (
                        <p className="text-[10px] text-slate-400">{row.locality}</p>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="inline-flex min-w-[2rem] justify-center px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold text-[11px]">
                        {Number(row.listingCount || 0).toLocaleString("en-IN")}
                      </span>
                    </td>
                    <td className="py-3 px-4">{renderTypeBadge(row)}</td>
                    <td className="py-3 px-4 text-center">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(row)}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer border ${
                          row.status
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-slate-100 text-slate-500 border-slate-200"
                        }`}
                      >
                        {row.status ? (
                          <>
                            <CheckCircle2 className="w-3 h-3" /> Active
                          </>
                        ) : (
                          <>
                            <XCircle className="w-3 h-3" /> Inactive
                          </>
                        )}
                      </button>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex justify-end gap-1.5">
                        <Link
                          href={row.url}
                          target="_blank"
                          className="rounded-md border border-slate-200 p-1.5 hover:bg-orange-50 text-orange-600"
                          title="Open live page"
                        >
                          <ExternalLink size={14} />
                        </Link>
                        <button
                          type="button"
                          onClick={() => openEditModal(row)}
                          className="rounded-md border border-slate-200 p-1.5 hover:bg-blue-50 text-blue-600 cursor-pointer"
                          title="Edit Slug & SEO Meta"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(row)}
                          className="rounded-md border border-slate-200 p-1.5 hover:bg-red-50 text-red-600 cursor-pointer"
                          title="Delete SEO page"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs">
            <span className="text-slate-500">
              Page <span className="font-bold text-slate-800">{page}</span> of{" "}
              <span className="font-bold text-slate-800">{totalPages}</span> ({total.toLocaleString("en-IN")} total)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white disabled:opacity-40 cursor-pointer font-semibold"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Prev
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white disabled:opacity-40 cursor-pointer font-semibold"
              >
                Next <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      {(createOpen || editTarget) && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => {
            setCreateOpen(false);
            setEditTarget(null);
          }}
        >
          <div
            className="bg-white rounded-2xl w-full max-w-lg shadow-xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">
                {editTarget ? "Edit SEO Page Slug & Meta" : "Create Custom SEO Page"}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setCreateOpen(false);
                  setEditTarget(null);
                }}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={editTarget ? handleSaveEdit : handleSaveCreate}
              className="p-5 space-y-3.5 text-xs"
            >
              {editTarget && (
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-[11px] leading-relaxed">
                  <strong>Automatic 301 Redirect:</strong> If you change the URL slug, the old URL (
                  <code className="font-mono bg-amber-100 px-1 rounded">{editTarget.url}</code>) will automatically be saved to <code className="font-mono">redirectFrom</code> and emit a permanent <strong>HTTP 301</strong> redirect to the new URL.
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">Page URL Path *</label>
                <input
                  type="text"
                  required
                  value={formState.url}
                  onChange={(e) => setFormState((p) => ({ ...p, url: e.target.value }))}
                  placeholder="/top-book-wholesellers-in-dehradun"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-xs focus:outline-none focus:border-[#FF6E04]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Module</label>
                  <select
                    value={formState.module}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, module: e.target.value, categoryId: "" }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="business">Business</option>
                    <option value="property">Property</option>
                    <option value="marketplace">Marketplace</option>
                    <option value="job">Job</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Category</label>
                  <select
                    value={formState.categoryId}
                    onChange={(e) => setFormState((p) => ({ ...p, categoryId: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="">Select Category</option>
                    {modalCategoryOptions.map((c) => (
                      <option key={c.id} value={String(c.id)}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">City</label>
                  <select
                    value={formState.cityId}
                    onChange={(e) => setFormState((p) => ({ ...p, cityId: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="">Select City</option>
                    {cityOptions.map((c) => (
                      <option key={String(c.id)} value={String(c.id)}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Locality (Optional)</label>
                  <input
                    type="text"
                    value={formState.locality}
                    onChange={(e) => setFormState((p) => ({ ...p, locality: e.target.value }))}
                    placeholder="e.g. Rajpur Road"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">SEO Meta Title</label>
                <input
                  type="text"
                  maxLength={200}
                  value={formState.metaTitle}
                  onChange={(e) => setFormState((p) => ({ ...p, metaTitle: e.target.value }))}
                  placeholder="Top Coaching Institutes in Dehradun | AddressGuru India"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">SEO Meta Description</label>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={formState.metaDescription}
                  onChange={(e) => setFormState((p) => ({ ...p, metaDescription: e.target.value }))}
                  placeholder="Compare verified listings, reviews, services, and direct contact details..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>

              <div className="flex items-center gap-6 pt-1">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formState.status}
                    onChange={(e) => setFormState((p) => ({ ...p, status: e.target.checked }))}
                    className="accent-[#FF6E04]"
                  />
                  <span className="font-semibold text-slate-700">Active</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formState.isCanonical}
                    onChange={(e) => setFormState((p) => ({ ...p, isCanonical: e.target.checked }))}
                    className="accent-[#FF6E04]"
                  />
                  <span className="font-semibold text-slate-700">Primary Canonical URL</span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setCreateOpen(false);
                    setEditTarget(null);
                  }}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-lg bg-[#FF6E04] hover:bg-orange-600 text-white font-bold cursor-pointer disabled:opacity-50"
                >
                  {saving ? "Saving..." : editTarget ? "Save Changes" : "Create Page"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete SEO Page?"
        message={`Delete "${deleteTarget?.url}" from SEO Pages? This does not delete any listings.`}
        confirmText="Delete Page"
        danger
        onConfirm={handleDelete}
      />
    </div>
  );
}

export default function AdminSeoPagesPage() {
  return (
    <Suspense fallback={<div className="p-8 text-xs text-slate-400">Loading SEO Pages...</div>}>
      <AdminSeoPagesContent />
    </Suspense>
  );
}
