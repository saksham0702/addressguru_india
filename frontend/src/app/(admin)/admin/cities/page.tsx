"use client";

import React, { useState } from "react";
import { MapPin, Eye, Plus, X, Trash2, Pencil, Check } from "lucide-react";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { useToast } from "@/providers/ToastProvider";
import { LocationCity } from "@/types";
import { ConfirmModal, Modal } from "@/components/common/Modals";

export default function AdminCitiesPage() {
  const { cities, addCity, updateCity, deleteCity } = useClassifieds();
  const { showToast } = useToast();

  const [viewCity, setViewCity] = useState<LocationCity | null>(null);
  const [localitiesOverride, setLocalitiesOverride] = useState<Record<string, string[]>>({});
  const [cityEdits, setCityEdits] = useState<Record<string, { name: string; state: string }>>({});
  const [deletedCities, setDeletedCities] = useState<Record<string, boolean>>({});

  const [newLocality, setNewLocality] = useState("");
  const [editingLocIndex, setEditingLocIndex] = useState<number | null>(null);
  const [editingLocValue, setEditingLocValue] = useState("");

  const [cityModalOpen, setCityModalOpen] = useState(false);
  const [editingCity, setEditingCity] = useState<LocationCity | null>(null);
  const [cityName, setCityName] = useState("");
  const [cityState, setCityState] = useState("");
  const [deleteCityTarget, setDeleteCityTarget] = useState<LocationCity | null>(null);

  const visibleCities = cities
    .filter((c) => !deletedCities[c.id])
    .map((c) => ({
      ...c,
      name: cityEdits[c.id]?.name ?? c.name,
      state: cityEdits[c.id]?.state ?? c.state,
    }));

  const getLocalities = (c: LocationCity) =>
    localitiesOverride[c.id] ?? c.localities ?? [];

  const handleAddLocality = () => {
    if (!viewCity || !newLocality.trim()) return;
    const current = getLocalities(viewCity);
    setLocalitiesOverride((prev) => ({
      ...prev,
      [viewCity.id]: [newLocality.trim(), ...current],
    }));
    showToast(`Added locality "${newLocality.trim()}" to ${viewCity.name}`);
    setNewLocality("");
  };

  const handleSaveRenameLocality = (idx: number) => {
    if (!viewCity || !editingLocValue.trim()) return;
    const current = [...getLocalities(viewCity)];
    current[idx] = editingLocValue.trim();
    setLocalitiesOverride((prev) => ({ ...prev, [viewCity.id]: current }));
    setEditingLocIndex(null);
    showToast("Locality updated");
  };

  const handleDeleteLocality = (locName: string) => {
    if (!viewCity) return;
    const current = getLocalities(viewCity);
    setLocalitiesOverride((prev) => ({
      ...prev,
      [viewCity.id]: current.filter((x) => x !== locName),
    }));
    showToast(`Removed "${locName}"`, "info");
  };

  const openAddCity = () => {
    setEditingCity(null);
    setCityName("");
    setCityState("");
    setCityModalOpen(true);
  };

  const openEditCity = (c: LocationCity) => {
    setEditingCity(c);
    setCityName(c.name);
    setCityState(c.state);
    setCityModalOpen(true);
  };

  const handleSaveCity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cityName.trim() || !cityState.trim()) return;
    if (editingCity) {
      await updateCity(String(editingCity.id), cityName.trim(), cityState.trim());
      setCityEdits((prev) => ({
        ...prev,
        [editingCity.id]: { name: cityName.trim(), state: cityState.trim() },
      }));
    } else {
      await addCity(cityName.trim(), cityState.trim());
    }
    setCityModalOpen(false);
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-2xs overflow-hidden">
      {/* Exact AE bg-[#f5f5f5] CITIES Header */}
      <div className="bg-[#f5f5f5] px-5 py-4 border-b border-gray-200 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-sm font-bold uppercase tracking-widest text-gray-800 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#FF6E04]" />
            <span>Cities &amp; Localities ({visibleCities.length})</span>
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Manage Indian metro cities, edit city metadata, and manage localities inline
          </p>
        </div>

        <button
          type="button"
          onClick={openAddCity}
          className="px-3.5 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition"
        >
          <Plus className="w-3.5 h-3.5" /> Add City
        </button>
      </div>

      {/* Table Head */}
      <div className="grid grid-cols-[1fr_auto] px-5 py-2.5 bg-gray-50 border-b border-gray-200 text-[11px] font-bold text-gray-500 uppercase tracking-wider">
        <span>City &amp; State</span>
        <span>Actions</span>
      </div>

      <div className="divide-y divide-gray-200">
        {visibleCities.map((c) => {
          const locs = getLocalities(c);
          return (
            <div
              key={c.id}
              className="grid grid-cols-[1fr_auto] items-center gap-4 px-5 py-3.5 hover:bg-orange-50/25 transition-colors"
            >
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-sm text-gray-900">{c.name}</span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-gray-100 text-gray-600">
                    {c.state}
                  </span>
                  {c.isPopular && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-orange-50 text-orange-600 border border-orange-200">
                      Popular Metro
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-500 mt-0.5">
                  Slug: <span className="font-mono text-gray-700">/{c.slug}</span> ·{" "}
                  {c.count ?? 0} listings · {locs.length} localities
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setViewCity(c);
                    setEditingLocIndex(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-300 bg-white hover:border-orange-400 hover:text-orange-600 text-xs font-semibold text-gray-700 cursor-pointer transition"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Localities ({locs.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => openEditCity(c)}
                  className="p-2 text-gray-500 border border-gray-200 rounded-lg hover:bg-gray-100 cursor-pointer"
                  title="Edit City"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteCityTarget(c)}
                  className="p-2 text-red-500 border border-red-100 rounded-lg hover:bg-red-50 cursor-pointer"
                  title="Delete City"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Exact AE Slide-Over Right Localities Panel with Inline Edit */}
      {viewCity && (
        <div
          className="fixed inset-0 z-50 bg-black/25 flex justify-end"
          onClick={() => setViewCity(null)}
        >
          <div
            className="fixed right-0 top-0 w-80 sm:w-96 h-full bg-white border-l border-gray-200 shadow-2xl z-50 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center px-4 py-3.5 border-b border-gray-200 bg-gray-50">
              <div>
                <p className="text-[10px] text-gray-400 uppercase tracking-widest font-bold">
                  Localities Manager
                </p>
                <h3 className="text-sm font-bold text-gray-900 mt-0.5">
                  {viewCity.name}, {viewCity.state}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setViewCity(null)}
                className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-200 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-4 py-3 border-b border-gray-100 bg-white">
              <p className="text-[10px] text-gray-400 uppercase tracking-wider font-bold mb-2">
                Add New Locality
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newLocality}
                  onChange={(e) => setNewLocality(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleAddLocality()}
                  placeholder="e.g. Indiranagar 100ft Rd"
                  className="flex-1 text-xs px-3 py-1.5 border border-gray-200 rounded focus:outline-none focus:border-gray-400 bg-gray-50"
                />
                <button
                  type="button"
                  onClick={handleAddLocality}
                  disabled={!newLocality.trim()}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-gray-800 hover:bg-gray-700 disabled:opacity-40 rounded flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> Add
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-1.5">
              {getLocalities(viewCity).length === 0 ? (
                <p className="text-xs text-gray-400 text-center mt-8">
                  No localities yet for {viewCity.name}.
                </p>
              ) : (
                getLocalities(viewCity).map((loc, idx) => (
                  <div
                    key={`${loc}-${idx}`}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded border border-gray-100 bg-gray-50 hover:border-gray-300 transition"
                  >
                    {editingLocIndex === idx ? (
                      <div className="flex items-center gap-1.5 flex-1">
                        <input
                          type="text"
                          value={editingLocValue}
                          onChange={(e) => setEditingLocValue(e.target.value)}
                          onKeyDown={(e) => e.key === "Enter" && handleSaveRenameLocality(idx)}
                          className="flex-1 text-xs px-2 py-1 border border-orange-400 rounded bg-white focus:outline-none"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveRenameLocality(idx)}
                          className="p-1 text-emerald-600 hover:bg-emerald-50 rounded cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingLocIndex(null)}
                          className="p-1 text-gray-400 hover:bg-gray-200 rounded cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <span className="text-xs font-medium text-gray-800">{loc}</span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingLocIndex(idx);
                              setEditingLocValue(loc);
                            }}
                            className="p-1 text-gray-500 hover:bg-gray-200 rounded cursor-pointer"
                            title="Rename Locality"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteLocality(loc)}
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
          </div>
        </div>
      )}

      {/* Add / Edit City Modal */}
      <Modal
        isOpen={cityModalOpen}
        onClose={() => setCityModalOpen(false)}
        title={editingCity ? `Edit City — ${editingCity.name}` : "Add New Indian City"}
      >
        <form onSubmit={handleSaveCity} className="space-y-3 text-xs">
          <div>
            <label className="block font-bold text-gray-700 mb-1">City Name *</label>
            <input
              type="text"
              required
              value={cityName}
              onChange={(e) => setCityName(e.target.value)}
              placeholder="e.g. Jaipur"
              className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:outline-none focus:border-[#FF6E04]"
            />
          </div>
          <div>
            <label className="block font-bold text-gray-700 mb-1">State *</label>
            <input
              type="text"
              required
              value={cityState}
              onChange={(e) => setCityState(e.target.value)}
              placeholder="e.g. Rajasthan"
              className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:outline-none focus:border-[#FF6E04]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCityModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-gray-200 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-gray-800 text-white font-bold cursor-pointer"
            >
              {editingCity ? "Update City" : "Add City"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deleteCityTarget)}
        onClose={() => setDeleteCityTarget(null)}
        title="Delete City?"
        message={`Remove "${deleteCityTarget?.name}" from admin city list?`}
        confirmText="Delete City"
        danger
        onConfirm={async () => {
          if (!deleteCityTarget) return;
          await deleteCity(String(deleteCityTarget.id));
          setDeletedCities((prev) => ({ ...prev, [deleteCityTarget.id]: true }));
          setDeleteCityTarget(null);
        }}
      />
    </div>
  );
}
