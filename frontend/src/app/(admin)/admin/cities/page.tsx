"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  MapPin,
  Eye,
  Plus,
  X,
  Trash2,
  Pencil,
  Check,
  Search,
  Star,
  Map,
  Building2,
  Navigation,
  RotateCcw,
  Loader2,
  ArrowRight,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { catalogService } from "@/services/catalog.service";
import { useToast } from "@/providers/ToastProvider";
import { ConfirmModal, Modal } from "@/components/common/Modals";
import { AdminPaginationBar } from "@/components/admin/AdminTablePrimitives";

type SectionTab = "cities" | "metros" | "states" | "localities";

interface AdminLocationItem {
  id: number;
  name: string;
  slug: string;
  type: "STATE" | "CITY" | "LOCALITY";
  parentId: number | null;
  parentName: string | null;
  stateName: string | null;
  isPopular: boolean;
  displayOrder: number;
  isDefault: boolean;
  status: boolean;
  pincodes: string[];
  metaTitle: string;
  metaDescription: string;
  childCount: number;
  listingCount: number;
}

interface StateSummaryItem {
  id: number;
  name: string;
  slug: string;
  status: boolean;
  displayOrder: number;
  citiesCount: number;
  popularCitiesCount: number;
  activeCitiesCount: number;
  inactiveCitiesCount: number;
  localitiesCount: number;
}

const DEFAULT_PER_PAGE = 50;

export default function AdminCitiesPage() {
  const { showToast } = useToast();

  // Active section
  const [section, setSection] = useState<SectionTab>("cities");

  // Counts & state summary
  const [statesSummary, setStatesSummary] = useState<StateSummaryItem[]>([]);
  const [counts, setCounts] = useState({
    states: 0,
    cities: 0,
    localities: 0,
    popularCities: 0,
    active: 0,
    inactive: 0,
  });

  // Table state (Cities / Metros / Localities)
  const [items, setItems] = useState<AdminLocationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(DEFAULT_PER_PAGE);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Filters
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedStateId, setSelectedStateId] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<"all" | "popular" | "active" | "inactive">("all");
  const [sortBy, setSortBy] = useState<"default" | "name_asc" | "name_desc" | "popular" | "order">("default");
  const [stateSearch, setStateSearch] = useState("");

  // Localities slide-over manager (for a specific city) — 50 per page server-side
  const [drawerCity, setDrawerCity] = useState<AdminLocationItem | null>(null);
  const [drawerLocalities, setDrawerLocalities] = useState<AdminLocationItem[]>([]);
  const [drawerLoading, setDrawerLoading] = useState(false);
  const [drawerSearch, setDrawerSearch] = useState("");
  const [drawerDebouncedSearch, setDrawerDebouncedSearch] = useState("");
  const [drawerPage, setDrawerPage] = useState(1);
  const [drawerTotal, setDrawerTotal] = useState(0);
  const [drawerTotalPages, setDrawerTotalPages] = useState(1);
  const [newLocalityName, setNewLocalityName] = useState("");
  const [editingLocId, setEditingLocId] = useState<number | null>(null);
  const [editingLocValue, setEditingLocValue] = useState("");

  // Add / Edit Location modal
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState<"STATE" | "CITY" | "LOCALITY">("CITY");
  const [editingItem, setEditingItem] = useState<AdminLocationItem | StateSummaryItem | null>(null);
  const [formName, setFormName] = useState("");
  const [formSlug, setFormSlug] = useState("");
  const [formStateId, setFormStateId] = useState("");
  const [formCityId, setFormCityId] = useState("");
  const [formCitySearch, setFormCitySearch] = useState("");
  const [formCityOptions, setFormCityOptions] = useState<Array<{ id: string; name: string; state: string }>>([]);
  const [formIsPopular, setFormIsPopular] = useState(false);
  const [formStatus, setFormStatus] = useState(true);
  const [formDisplayOrder, setFormDisplayOrder] = useState(0);
  const [formMetaTitle, setFormMetaTitle] = useState("");
  const [formMetaDesc, setFormMetaDesc] = useState("");
  const [saving, setSaving] = useState(false);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<{
    id: number;
    name: string;
    type: "STATE" | "CITY" | "LOCALITY";
  } | null>(null);

  // Debounce main search
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(t);
  }, [search]);

  // Debounce drawer locality search
  useEffect(() => {
    const t = setTimeout(() => {
      setDrawerDebouncedSearch(drawerSearch.trim());
      setDrawerPage(1);
    }, 250);
    return () => clearTimeout(t);
  }, [drawerSearch]);

  // Load state-wise summary (cached server-side)
  const loadStatesSummary = useCallback(async () => {
    try {
      const list = await catalogService.getStatesSummary();
      setStatesSummary(Array.isArray(list) ? list : []);
      if (Array.isArray(list)) {
        setCounts((prev) => ({ ...prev, states: list.length }));
      }
    } catch {
      setStatesSummary([]);
    }
  }, []);

  useEffect(() => {
    loadStatesSummary();
  }, [loadStatesSummary]);

  // Load paginated Cities / Metros / Localities
  const loadLocations = useCallback(async () => {
    if (section === "states") return;
    setLoading(true);
    try {
      const type: "CITY" | "LOCALITY" = section === "localities" ? "LOCALITY" : "CITY";
      const effectiveFilter = section === "metros" ? "popular" : statusFilter;
      const res = await catalogService.getAdminLocations({
        type,
        page,
        limit: perPage,
        search: debouncedSearch || undefined,
        stateId: selectedStateId ? Number(selectedStateId) : undefined,
        filter: effectiveFilter,
        sortBy,
      });
      setItems(Array.isArray(res?.items) ? res.items : []);
      setTotal(Number(res?.total ?? 0));
      setTotalPages(Math.max(1, Number(res?.totalPages ?? 1)));
      if (res?.counts) setCounts(res.counts);
    } catch (err: any) {
      showToast(err?.message || "Failed to load locations", "error");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [section, page, perPage, debouncedSearch, selectedStateId, statusFilter, sortBy, showToast]);

  useEffect(() => {
    loadLocations();
  }, [loadLocations]);

  // Load paginated localities inside drawer (50 per page server-side)
  const loadDrawerLocalities = useCallback(async () => {
    if (!drawerCity) return;
    setDrawerLoading(true);
    try {
      const res = await catalogService.getAdminLocations({
        type: "LOCALITY",
        cityId: drawerCity.id,
        page: drawerPage,
        limit: 50,
        search: drawerDebouncedSearch || undefined,
      });
      setDrawerLocalities(Array.isArray(res?.items) ? res.items : []);
      setDrawerTotal(Number(res?.total ?? 0));
      setDrawerTotalPages(Math.max(1, Number(res?.totalPages ?? 1)));
    } catch {
      setDrawerLocalities([]);
    } finally {
      setDrawerLoading(false);
    }
  }, [drawerCity, drawerPage, drawerDebouncedSearch]);

  useEffect(() => {
    loadDrawerLocalities();
  }, [loadDrawerLocalities]);

  // Search parent cities for Add Locality modal
  useEffect(() => {
    if (!modalOpen || modalType !== "LOCALITY") return;
    let active = true;
    const t = setTimeout(async () => {
      try {
        const list = await catalogService.searchCities(formCitySearch || "", 40);
        if (active) {
          setFormCityOptions(
            list.map((c) => ({ id: String(c.id), name: c.name, state: c.state }))
          );
        }
      } catch {
        if (active) setFormCityOptions([]);
      }
    }, 200);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [modalOpen, modalType, formCitySearch]);

  const filteredStates = useMemo(() => {
    const q = stateSearch.trim().toLowerCase();
    if (!q) return statesSummary;
    return statesSummary.filter(
      (s) => s.name.toLowerCase().includes(q) || s.slug.toLowerCase().includes(q)
    );
  }, [statesSummary, stateSearch]);

  const switchSection = (next: SectionTab) => {
    setSection(next);
    setPage(1);
    if (next === "metros") setStatusFilter("popular");
    else if (statusFilter === "popular" && next === "localities") setStatusFilter("all");
  };

  const resetFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setSelectedStateId("");
    setStatusFilter(section === "metros" ? "popular" : "all");
    setSortBy("default");
    setPage(1);
  };

  const openCreateModal = (type: "STATE" | "CITY" | "LOCALITY", presetStateId?: number) => {
    setModalType(type);
    setEditingItem(null);
    setFormName("");
    setFormSlug("");
    setFormStateId(presetStateId ? String(presetStateId) : selectedStateId || "");
    setFormCityId("");
    setFormCitySearch("");
    setFormIsPopular(section === "metros" && type === "CITY");
    setFormStatus(true);
    setFormDisplayOrder(0);
    setFormMetaTitle("");
    setFormMetaDesc("");
    setModalOpen(true);
  };

  const openEditCityOrLocality = (item: AdminLocationItem) => {
    setModalType(item.type);
    setEditingItem(item);
    setFormName(item.name);
    setFormSlug(item.slug);
    setFormStateId(item.type === "CITY" && item.parentId ? String(item.parentId) : "");
    setFormCityId(item.type === "LOCALITY" && item.parentId ? String(item.parentId) : "");
    setFormCitySearch(item.type === "LOCALITY" ? item.parentName || "" : "");
    setFormIsPopular(Boolean(item.isPopular));
    setFormStatus(Boolean(item.status));
    setFormDisplayOrder(Number(item.displayOrder || 0));
    setFormMetaTitle(item.metaTitle || "");
    setFormMetaDesc(item.metaDescription || "");
    setModalOpen(true);
  };

  const openEditState = (st: StateSummaryItem) => {
    setModalType("STATE");
    setEditingItem(st);
    setFormName(st.name);
    setFormSlug(st.slug);
    setFormStateId("");
    setFormCityId("");
    setFormIsPopular(false);
    setFormStatus(Boolean(st.status));
    setFormDisplayOrder(Number(st.displayOrder || 0));
    setFormMetaTitle("");
    setFormMetaDesc("");
    setModalOpen(true);
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;
    setSaving(true);
    try {
      const selectedState = statesSummary.find((s) => String(s.id) === formStateId);
      const payload: Record<string, any> = {
        name: formName.trim(),
        ...(formSlug.trim() ? { slug: formSlug.trim() } : {}),
        status: formStatus,
        displayOrder: Number(formDisplayOrder) || 0,
      };

      if (modalType === "CITY") {
        payload.type = "CITY";
        payload.isPopular = formIsPopular;
        payload.metaTitle = formMetaTitle.trim() || null;
        payload.metaDescription = formMetaDesc.trim() || null;
        if (selectedState) {
          payload.parentId = selectedState.id;
          payload.stateName = selectedState.name;
        }
      } else if (modalType === "LOCALITY") {
        payload.type = "LOCALITY";
        if (formCityId) payload.parentId = Number(formCityId);
        payload.metaTitle = formMetaTitle.trim() || null;
        payload.metaDescription = formMetaDesc.trim() || null;
      } else {
        payload.type = "STATE";
      }

      if (editingItem) {
        await catalogService.updateLocation(editingItem.id, payload);
        showToast(`Updated ${modalType.toLowerCase()} "${formName.trim()}"`);
      } else {
        if (modalType === "LOCALITY" && !payload.parentId) {
          showToast("Please select a parent city for the locality", "error");
          setSaving(false);
          return;
        }
        await catalogService.createLocation(payload as any);
        showToast(`Added ${modalType.toLowerCase()} "${formName.trim()}"`);
      }

      setModalOpen(false);
      await Promise.all([loadStatesSummary(), loadLocations(), loadDrawerLocalities()]);
    } catch (err: any) {
      showToast(err?.message || "Failed to save location", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleFlag = async (
    item: AdminLocationItem,
    field: "isPopular" | "status"
  ) => {
    try {
      const nextVal = !item[field];
      await catalogService.updateLocation(item.id, { [field]: nextVal });
      setItems((prev) =>
        prev.map((row) => (row.id === item.id ? { ...row, [field]: nextVal } : row))
      );
      if (field === "isPopular") {
        showToast(
          nextVal
            ? `"${item.name}" marked as Popular Metro`
            : `"${item.name}" removed from Popular Metros`
        );
      } else {
        showToast(`"${item.name}" marked ${nextVal ? "Active" : "Inactive"}`);
      }
      loadStatesSummary();
      loadLocations();
    } catch (err: any) {
      showToast(err?.message || "Failed to update location", "error");
    }
  };

  const handleAddDrawerLocality = async () => {
    if (!drawerCity || !newLocalityName.trim()) return;
    try {
      await catalogService.createLocation({
        name: newLocalityName.trim(),
        type: "LOCALITY",
        parentId: drawerCity.id,
        stateName: drawerCity.stateName,
        status: true,
      });
      showToast(`Added locality "${newLocalityName.trim()}" to ${drawerCity.name}`);
      setNewLocalityName("");
      await Promise.all([loadDrawerLocalities(), loadLocations(), loadStatesSummary()]);
    } catch (err: any) {
      showToast(err?.message || "Failed to add locality", "error");
    }
  };

  const handleSaveDrawerRename = async (locId: number) => {
    if (!editingLocValue.trim()) return;
    try {
      await catalogService.updateLocation(locId, { name: editingLocValue.trim() });
      setEditingLocId(null);
      showToast("Locality renamed");
      await Promise.all([loadDrawerLocalities(), loadLocations()]);
    } catch (err: any) {
      showToast(err?.message || "Failed to rename locality", "error");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await catalogService.deleteLocation(deleteTarget.id);
      showToast(`Deleted "${deleteTarget.name}"`, "info");
      setDeleteTarget(null);
      await Promise.all([loadStatesSummary(), loadLocations(), loadDrawerLocalities()]);
    } catch (err: any) {
      showToast(err?.message || "Failed to delete location", "error");
    }
  };

  const activeStateObj = statesSummary.find((s) => String(s.id) === selectedStateId);

  return (
    <div className="space-y-4">
      {/* KPI Overview Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => switchSection("states")}
          className={`text-left bg-white rounded-xl border p-4 transition cursor-pointer shadow-2xs ${
            section === "states" ? "border-orange-400 ring-1 ring-orange-200" : "border-slate-200 hover:border-orange-200"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              States / UTs
            </span>
            <Map className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-black text-slate-900 mt-1">
            {counts.states.toLocaleString("en-IN")}
          </p>
        </button>

        <button
          type="button"
          onClick={() => switchSection("cities")}
          className={`text-left bg-white rounded-xl border p-4 transition cursor-pointer shadow-2xs ${
            section === "cities" ? "border-orange-400 ring-1 ring-orange-200" : "border-slate-200 hover:border-orange-200"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Total Cities
            </span>
            <Building2 className="w-4 h-4 text-[#FF6E04]" />
          </div>
          <p className="text-2xl font-black text-slate-900 mt-1">
            {counts.cities.toLocaleString("en-IN")}
          </p>
        </button>

        <button
          type="button"
          onClick={() => switchSection("metros")}
          className={`text-left bg-white rounded-xl border p-4 transition cursor-pointer shadow-2xs ${
            section === "metros" ? "border-orange-400 ring-1 ring-orange-200" : "border-slate-200 hover:border-orange-200"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Popular Metros
            </span>
            <Star className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-black text-slate-900 mt-1">
            {counts.popularCities.toLocaleString("en-IN")}
          </p>
        </button>

        <button
          type="button"
          onClick={() => switchSection("localities")}
          className={`text-left bg-white rounded-xl border p-4 transition cursor-pointer shadow-2xs ${
            section === "localities" ? "border-orange-400 ring-1 ring-orange-200" : "border-slate-200 hover:border-orange-200"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Localities
            </span>
            <Navigation className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-black text-slate-900 mt-1">
            {counts.localities.toLocaleString("en-IN")}
          </p>
        </button>
      </div>

      {/* Main Card */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-2xs overflow-hidden">
        {/* Header */}
        <div className="bg-[#f5f5f5] px-5 py-4 border-b border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-sm font-bold uppercase tracking-widest text-gray-800 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#FF6E04]" />
              <span>Metros, States, Cities &amp; Localities</span>
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">
              Fast server-side pagination (50/page), state-wise filtering, inline metro &amp; status editing
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openCreateModal("STATE")}
              className="px-3 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition"
            >
              <Plus className="w-3.5 h-3.5" /> Add State
            </button>
            <button
              type="button"
              onClick={() => openCreateModal("LOCALITY")}
              className="px-3 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition"
            >
              <Plus className="w-3.5 h-3.5" /> Add Locality
            </button>
            <button
              type="button"
              onClick={() => openCreateModal("CITY")}
              className="px-3.5 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition"
            >
              <Plus className="w-3.5 h-3.5" /> Add City
            </button>
          </div>
        </div>

        {/* Section Tabs */}
        <div className="px-5 pt-3 border-b border-gray-200 flex items-center gap-1.5 overflow-x-auto bg-white">
          {(
            [
              { key: "cities", label: `All Cities (${counts.cities.toLocaleString("en-IN")})` },
              { key: "metros", label: `Popular Metros (${counts.popularCities})` },
              { key: "states", label: `State-wise (${counts.states})` },
              { key: "localities", label: `Localities (${counts.localities.toLocaleString("en-IN")})` },
            ] as { key: SectionTab; label: string }[]
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => switchSection(tab.key)}
              className={`px-4 py-2.5 text-xs font-bold border-b-2 whitespace-nowrap transition cursor-pointer ${
                section === tab.key
                  ? "border-[#FF6E04] text-[#FF6E04] bg-orange-50/40"
                  : "border-transparent text-gray-500 hover:text-gray-800 hover:bg-gray-50"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* ── STATE-WISE SECTION ── */}
        {section === "states" ? (
          <div>
            <div className="px-5 py-3 bg-slate-50 border-b border-gray-200 flex flex-wrap items-center justify-between gap-3">
              <div className="relative w-full sm:w-72">
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={stateSearch}
                  onChange={(e) => setStateSearch(e.target.value)}
                  placeholder="Filter states / UTs..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-gray-300 bg-white focus:outline-none focus:border-[#FF6E04]"
                />
              </div>
              <span className="text-xs text-gray-500 font-medium">
                {filteredStates.length} of {statesSummary.length} states / UTs
              </span>
            </div>

            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredStates.map((st) => (
                <div
                  key={st.id}
                  className="rounded-xl border border-slate-200 p-4 hover:border-orange-300 hover:shadow-sm transition bg-white flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">{st.name}</h3>
                        <p className="text-[11px] font-mono text-slate-400">/{st.slug}</p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          st.status
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-slate-100 text-slate-500 border border-slate-200"
                        }`}
                      >
                        {st.status ? "Active" : "Inactive"}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 mt-3 text-center">
                      <div className="bg-slate-50 rounded-lg py-1.5 px-2 border border-slate-100">
                        <p className="text-xs font-extrabold text-slate-900">
                          {st.citiesCount.toLocaleString("en-IN")}
                        </p>
                        <p className="text-[10px] text-slate-500">Cities</p>
                      </div>
                      <div className="bg-amber-50/70 rounded-lg py-1.5 px-2 border border-amber-100">
                        <p className="text-xs font-extrabold text-amber-700">
                          {st.popularCitiesCount}
                        </p>
                        <p className="text-[10px] text-amber-700/80">Metros</p>
                      </div>
                      <div className="bg-emerald-50/70 rounded-lg py-1.5 px-2 border border-emerald-100">
                        <p className="text-xs font-extrabold text-emerald-700">
                          {st.localitiesCount}
                        </p>
                        <p className="text-[10px] text-emerald-700/80">Localities</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedStateId(String(st.id));
                        setStatusFilter("all");
                        setSection("cities");
                        setPage(1);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#FF6E04] hover:text-orange-700 cursor-pointer"
                    >
                      View Cities <ArrowRight className="w-3.5 h-3.5" />
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openCreateModal("CITY", st.id)}
                        className="p-1.5 rounded-lg border border-slate-200 text-emerald-600 hover:bg-emerald-50 cursor-pointer"
                        title={`Add city in ${st.name}`}
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditState(st)}
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                        title="Edit State"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteTarget({ id: st.id, name: st.name, type: "STATE" })
                        }
                        className="p-1.5 rounded-lg border border-red-100 text-red-500 hover:bg-red-50 cursor-pointer"
                        title="Delete State"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          /* ── CITIES / METROS / LOCALITIES TABLE ── */
          <div>
            {/* Filter Toolbar */}
            <div className="px-5 py-3 bg-slate-50 border-b border-gray-200 flex flex-wrap items-center justify-between gap-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={`Search ${section === "localities" ? "localities" : "cities"} or state...`}
                    className="pl-8 pr-3 py-1.5 rounded-lg border border-gray-300 bg-white focus:outline-none focus:border-[#FF6E04] w-56 sm:w-64"
                  />
                </div>

                {/* State-wise Dropdown */}
                <select
                  value={selectedStateId}
                  onChange={(e) => {
                    setSelectedStateId(e.target.value);
                    setPage(1);
                  }}
                  className="px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white text-gray-700 font-medium focus:outline-none focus:border-[#FF6E04] max-w-[220px]"
                  aria-label="Filter by state"
                >
                  <option value="">All States / UTs</option>
                  {statesSummary.map((st) => (
                    <option key={st.id} value={String(st.id)}>
                      {st.name} ({st.citiesCount})
                    </option>
                  ))}
                </select>

                {section !== "metros" && (
                  <select
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(e.target.value as any);
                      setPage(1);
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white text-gray-700 font-medium focus:outline-none focus:border-[#FF6E04]"
                    aria-label="Filter by status"
                  >
                    <option value="all">All Status</option>
                    {section === "cities" && <option value="popular">Popular Metros Only</option>}
                    <option value="active">Active Only</option>
                    <option value="inactive">Inactive Only</option>
                  </select>
                )}

                <select
                  value={sortBy}
                  onChange={(e) => {
                    setSortBy(e.target.value as any);
                    setPage(1);
                  }}
                  className="px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white text-gray-700 font-medium focus:outline-none focus:border-[#FF6E04]"
                  aria-label="Sort locations"
                >
                  <option value="default">Sort: Metros First</option>
                  <option value="name_asc">Name (A → Z)</option>
                  <option value="name_desc">Name (Z → A)</option>
                  <option value="order">Display Order</option>
                </select>

                {(search || selectedStateId || (section !== "metros" && statusFilter !== "all") || sortBy !== "default") && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white hover:bg-gray-100 text-gray-600 font-semibold cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" /> Reset
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 text-gray-600">
                {activeStateObj && (
                  <span className="px-2 py-0.5 rounded-full bg-orange-50 text-orange-700 border border-orange-200 font-bold text-[11px]">
                    State: {activeStateObj.name}
                  </span>
                )}
                <select
                  value={perPage}
                  onChange={(e) => {
                    setPerPage(Number(e.target.value));
                    setPage(1);
                  }}
                  className="px-2 py-1 rounded-lg border border-gray-300 bg-white font-bold"
                >
                  {[25, 50, 100].map((n) => (
                    <option key={n} value={n}>
                      {n} / page
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse min-w-[780px]">
                <thead className="bg-slate-50 border-b border-gray-200 text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                  <tr>
                    <th className="py-2.5 px-4 w-14">#</th>
                    <th className="py-2.5 px-4">
                      {section === "localities" ? "Locality & City" : "City & Slug"}
                    </th>
                    <th className="py-2.5 px-4">State</th>
                    {section !== "localities" && <th className="py-2.5 px-4">Metro</th>}
                    <th className="py-2.5 px-4">Order</th>
                    <th className="py-2.5 px-4">Status</th>
                    {section !== "localities" && <th className="py-2.5 px-4">Listings</th>}
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {loading ? (
                    <tr>
                      <td colSpan={8} className="py-14 text-center text-gray-400">
                        <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-[#FF6E04]" />
                        Loading {section}...
                      </td>
                    </tr>
                  ) : items.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-14 text-center text-gray-400">
                        {section === "localities"
                          ? "No localities found yet. Click 'Add Locality' or open any city's Localities manager to add one."
                          : "No cities match your current filters."}
                      </td>
                    </tr>
                  ) : (
                    items.map((item, idx) => {
                      const rowNum = (page - 1) * perPage + idx + 1;
                      return (
                        <tr
                          key={item.id}
                          className="hover:bg-orange-50/25 transition-colors"
                        >
                          <td className="py-3 px-4 font-mono text-gray-400">{rowNum}</td>
                          <td className="py-3 px-4">
                            <p className="font-bold text-gray-900 text-[13px]">{item.name}</p>
                            <p className="text-[11px] font-mono text-gray-400">
                              /{item.slug}
                              {section === "localities" && item.parentName && (
                                <span className="font-sans text-blue-600 ml-2 font-semibold">
                                  City: {item.parentName}
                                </span>
                              )}
                            </p>
                          </td>
                          <td className="py-3 px-4">
                            <span className="inline-block px-2 py-0.5 rounded bg-gray-100 text-gray-700 font-semibold text-[11px]">
                              {item.stateName || item.parentName || "—"}
                            </span>
                          </td>
                          {section !== "localities" && (
                            <td className="py-3 px-4">
                              <button
                                type="button"
                                onClick={() => handleToggleFlag(item, "isPopular")}
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border transition cursor-pointer ${
                                  item.isPopular
                                    ? "bg-orange-50 text-orange-700 border-orange-300"
                                    : "bg-white text-gray-400 border-gray-200 hover:border-orange-200 hover:text-orange-600"
                                }`}
                                title="Click to toggle Popular Metro"
                              >
                                <Star
                                  className={`w-3 h-3 ${item.isPopular ? "fill-orange-500 text-orange-500" : ""}`}
                                />
                                {item.isPopular ? "Metro" : "Standard"}
                              </button>
                            </td>
                          )}
                          <td className="py-3 px-4 font-mono text-gray-600">
                            {item.displayOrder}
                          </td>
                          <td className="py-3 px-4">
                            <button
                              type="button"
                              onClick={() => handleToggleFlag(item, "status")}
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border transition cursor-pointer ${
                                item.status
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : "bg-red-50 text-red-600 border-red-200"
                              }`}
                              title="Click to toggle Active / Inactive"
                            >
                              {item.status ? (
                                <CheckCircle2 className="w-3 h-3" />
                              ) : (
                                <XCircle className="w-3 h-3" />
                              )}
                              {item.status ? "Active" : "Inactive"}
                            </button>
                          </td>
                          {section !== "localities" && (
                            <td className="py-3 px-4 font-bold text-slate-700">
                              {item.listingCount.toLocaleString("en-IN")}
                            </td>
                          )}
                          <td className="py-3 px-4">
                            <div className="flex items-center justify-end gap-1.5">
                              {section !== "localities" && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDrawerCity(item);
                                    setDrawerPage(1);
                                    setDrawerSearch("");
                                    setDrawerDebouncedSearch("");
                                    setEditingLocId(null);
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white hover:border-orange-400 hover:text-orange-600 text-[11px] font-semibold text-gray-700 cursor-pointer transition"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>Localities ({item.childCount})</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => openEditCityOrLocality(item)}
                                className="p-1.5 text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-100 cursor-pointer"
                                title="Edit"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setDeleteTarget({
                                    id: item.id,
                                    name: item.name,
                                    type: item.type,
                                  })
                                }
                                className="p-1.5 text-red-500 border border-red-100 rounded-lg hover:bg-red-50 cursor-pointer"
                                title="Delete"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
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

            {/* Server-side Pagination Bar */}
            <div className="px-5 py-3 border-t border-gray-200 bg-slate-50/70">
              <AdminPaginationBar
                page={page}
                totalPages={totalPages}
                totalItems={total}
                entriesPerPage={perPage}
                itemLabel={section === "localities" ? "localities" : "cities"}
                onPageChange={(p) => setPage(p)}
              />
            </div>
          </div>
        )}
      </div>

      {/* ── SLIDE-OVER LOCALITIES MANAGER (50/page server-side) ── */}
      {drawerCity && (
        <div
          className="fixed inset-0 z-50 bg-black/30 flex justify-end"
          onClick={() => setDrawerCity(null)}
        >
          <div
            className="fixed right-0 top-0 w-full max-w-md h-full bg-white border-l border-gray-200 shadow-2xl z-50 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center px-4 py-3.5 border-b border-gray-200 bg-gray-50">
              <div>
                <p className="text-[10px] text-gray-400 uppercase tracking-widest font-bold">
                  Localities Manager ({drawerTotal})
                </p>
                <h3 className="text-sm font-bold text-gray-900 mt-0.5">
                  {drawerCity.name}
                  {drawerCity.stateName ? `, ${drawerCity.stateName}` : ""}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDrawerCity(null)}
                className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-200 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-4 py-3 border-b border-gray-100 bg-white space-y-2.5">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newLocalityName}
                  onChange={(e) => setNewLocalityName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleAddDrawerLocality()}
                  placeholder="Add new locality (e.g. Rajpur Road)"
                  className="flex-1 text-xs px-3 py-1.5 border border-gray-200 rounded-lg focus:outline-none focus:border-[#FF6E04] bg-gray-50"
                />
                <button
                  type="button"
                  onClick={handleAddDrawerLocality}
                  disabled={!newLocalityName.trim()}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-gray-800 hover:bg-gray-700 disabled:opacity-40 rounded-lg flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> Add
                </button>
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={drawerSearch}
                  onChange={(e) => setDrawerSearch(e.target.value)}
                  placeholder="Search localities in this city..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:border-[#FF6E04]"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-1.5">
              {drawerLoading ? (
                <div className="py-12 text-center text-xs text-gray-400">
                  <Loader2 className="w-4 h-4 animate-spin mx-auto mb-2 text-[#FF6E04]" />
                  Loading localities...
                </div>
              ) : drawerLocalities.length === 0 ? (
                <p className="text-xs text-gray-400 text-center mt-8">
                  No localities yet for {drawerCity.name}.
                </p>
              ) : (
                drawerLocalities.map((loc) => (
                  <div
                    key={loc.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-gray-100 bg-gray-50 hover:border-gray-300 transition"
                  >
                    {editingLocId === loc.id ? (
                      <div className="flex items-center gap-1.5 flex-1">
                        <input
                          type="text"
                          value={editingLocValue}
                          onChange={(e) => setEditingLocValue(e.target.value)}
                          onKeyDown={(e) => e.key === "Enter" && handleSaveDrawerRename(loc.id)}
                          className="flex-1 text-xs px-2 py-1 border border-orange-400 rounded bg-white focus:outline-none"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveDrawerRename(loc.id)}
                          className="p-1 text-emerald-600 hover:bg-emerald-50 rounded cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingLocId(null)}
                          className="p-1 text-gray-400 hover:bg-gray-200 rounded cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="min-w-0">
                          <span className="text-xs font-semibold text-gray-800 block truncate">
                            {loc.name}
                          </span>
                          <span className="text-[10px] font-mono text-gray-400">/{loc.slug}</span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingLocId(loc.id);
                              setEditingLocValue(loc.name);
                            }}
                            className="p-1 text-gray-500 hover:bg-gray-200 rounded cursor-pointer"
                            title="Rename Locality"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteTarget({ id: loc.id, name: loc.name, type: "LOCALITY" })
                            }
                            className="p-1 text-red-500 hover:bg-red-50 rounded cursor-pointer"
                            title="Delete Locality"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ))
              )}
            </div>

            {drawerTotalPages > 1 && (
              <div className="px-4 py-3 border-t border-gray-200 bg-gray-50">
                <AdminPaginationBar
                  page={drawerPage}
                  totalPages={drawerTotalPages}
                  totalItems={drawerTotal}
                  entriesPerPage={50}
                  itemLabel="localities"
                  onPageChange={(p) => setDrawerPage(p)}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── ADD / EDIT LOCATION MODAL ── */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editingItem
            ? `Edit ${modalType} — ${editingItem.name}`
            : `Add New ${modalType.charAt(0) + modalType.slice(1).toLowerCase()}`
        }
      >
        <form onSubmit={handleSaveModal} className="space-y-3 text-xs">
          <div>
            <label className="block font-bold text-gray-700 mb-1">Name *</label>
            <input
              type="text"
              required
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              placeholder={
                modalType === "STATE"
                  ? "e.g. Uttarakhand"
                  : modalType === "LOCALITY"
                  ? "e.g. Rajpur Road"
                  : "e.g. Jaipur"
              }
              className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:outline-none focus:border-[#FF6E04]"
            />
          </div>

          <div>
            <label className="block font-bold text-gray-700 mb-1">Slug (optional)</label>
            <input
              type="text"
              value={formSlug}
              onChange={(e) => setFormSlug(e.target.value)}
              placeholder="Auto-generated if left blank"
              className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:outline-none focus:border-[#FF6E04] font-mono"
            />
          </div>

          {modalType === "CITY" && (
            <div>
              <label className="block font-bold text-gray-700 mb-1">State / UT *</label>
              <select
                required
                value={formStateId}
                onChange={(e) => setFormStateId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white focus:outline-none focus:border-[#FF6E04]"
              >
                <option value="">Select state...</option>
                {statesSummary.map((st) => (
                  <option key={st.id} value={String(st.id)}>
                    {st.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {modalType === "LOCALITY" && (
            <div className="space-y-1.5">
              <label className="block font-bold text-gray-700">Parent City *</label>
              <input
                type="text"
                value={formCitySearch}
                onChange={(e) => setFormCitySearch(e.target.value)}
                placeholder="Type to search city..."
                className="w-full px-3 py-1.5 rounded-lg border border-gray-200 bg-gray-50 focus:outline-none focus:border-[#FF6E04]"
              />
              <select
                required
                value={formCityId}
                onChange={(e) => setFormCityId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white focus:outline-none focus:border-[#FF6E04]"
              >
                <option value="">Select parent city...</option>
                {formCityOptions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.state ? `(${c.state})` : ""}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-gray-700 mb-1">Display Order</label>
              <input
                type="number"
                value={formDisplayOrder}
                onChange={(e) => setFormDisplayOrder(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:outline-none focus:border-[#FF6E04]"
              />
            </div>

            <div className="flex flex-col justify-end gap-2 pb-1">
              <label className="inline-flex items-center gap-2 font-semibold text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formStatus}
                  onChange={(e) => setFormStatus(e.target.checked)}
                />
                Active
              </label>
              {modalType === "CITY" && (
                <label className="inline-flex items-center gap-2 font-semibold text-orange-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formIsPopular}
                    onChange={(e) => setFormIsPopular(e.target.checked)}
                  />
                  Popular Metro City
                </label>
              )}
            </div>
          </div>

          {modalType !== "STATE" && (
            <>
              <div>
                <label className="block font-bold text-gray-700 mb-1">SEO Meta Title</label>
                <input
                  type="text"
                  value={formMetaTitle}
                  onChange={(e) => setFormMetaTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:outline-none focus:border-[#FF6E04]"
                />
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">SEO Meta Description</label>
                <textarea
                  rows={2}
                  value={formMetaDesc}
                  onChange={(e) => setFormMetaDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:outline-none focus:border-[#FF6E04]"
                />
              </div>
            </>
          )}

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
              disabled={saving}
              className="px-5 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 disabled:opacity-50 text-white font-bold cursor-pointer"
            >
              {saving ? "Saving..." : editingItem ? "Save Changes" : "Create"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={`Delete ${deleteTarget?.type || "Location"}?`}
        message={`Remove "${deleteTarget?.name}" from AddressGuru India locations?`}
        confirmText="Delete"
        danger
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
