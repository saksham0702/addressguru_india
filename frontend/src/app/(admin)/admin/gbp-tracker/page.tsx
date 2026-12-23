"use client";

import React, { useMemo, useState } from "react";
import { Search, MapPin, Star, RefreshCw, CheckCircle2, Link2 } from "lucide-react";
import { useAdminContext } from "@/components/admin/AdminContext";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { useToast } from "@/providers/ToastProvider";
import { GbpPlaceResult } from "@/types";
import { fmtDate } from "@/utils/formatters";

export default function AdminGbpTrackerPage() {
  const { gbpPlaces, setGbpPlaces, gbpSearches, setGbpSearches } = useAdminContext();
  const { categories } = useClassifieds();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<"search" | "extracted" | "history">("search");
  const [query, setQuery] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id || "");
  const [selectedPlaceIds, setSelectedPlaceIds] = useState<string[]>([]);
  const [extractedFilter, setExtractedFilter] = useState("all");
  const [extractedSearch, setExtractedSearch] = useState("");
  const [activeResults, setActiveResults] = useState<GbpPlaceResult[]>(
    gbpSearches[0]?.results || []
  );

  const handleSearch = () => {
    if (!query.trim()) return;
    const cat = categories.find((c) => c.id === categoryId) || categories[0];
    const syntheticPlace: GbpPlaceResult = {
      placeId: `ChIJ-${Date.now()}`,
      name: `${query.trim()} — India Verified Studio`,
      formattedAddress: `Plot 14, Sector 18, ${query.trim().split(" ").pop() || "India"}`,
      rating: 4.7,
      reviewsCount: 94,
      phone: "+91 98180 55443",
      category: cat?.name || "Business Services",
      city: "Dehradun",
      photoUrl:
        "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=600&q=80",
      isExtracted: false,
    };
    const nextResults = [syntheticPlace, ...gbpPlaces.slice(0, 2)];
    setActiveResults(nextResults);
    setGbpSearches((prev) => [
      {
        id: `gsearch-${Date.now()}`,
        query: query.trim(),
        categoryName: cat?.name || "General",
        results: nextResults,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
    showToast(`Fetched ${nextResults.length} Google Business listings for "${query.trim()}"`);
  };

  const handleExtractSelected = () => {
    if (selectedPlaceIds.length === 0) return;
    const toExtract = activeResults.filter(
      (r) => selectedPlaceIds.includes(r.placeId) && !r.isExtracted
    );
    setActiveResults((prev) =>
      prev.map((r) => (selectedPlaceIds.includes(r.placeId) ? { ...r, isExtracted: true } : r))
    );
    if (toExtract.length > 0) {
      setGbpPlaces((prev) => [
        ...toExtract.map((p) => ({ ...p, isExtracted: true, linkStatus: "pending" as const })),
        ...prev,
      ]);
    }
    showToast(`Extracted ${selectedPlaceIds.length} Google Business profile(s) into staging`);
    setSelectedPlaceIds([]);
    setActiveTab("extracted");
  };

  const visibleExtracted = useMemo(() => {
    return gbpPlaces.filter((p) => {
      if (extractedFilter !== "all" && p.linkStatus !== extractedFilter) return false;
      if (extractedSearch.trim()) {
        const q = extractedSearch.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) || p.formattedAddress.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [gbpPlaces, extractedFilter, extractedSearch]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">
            Google Business Profile (GBP) Extractor &amp; Tracker
          </h1>
          <p className="text-xs text-slate-500">
            Discover Indian local businesses via Google Places and convert verified profiles into directory listings
          </p>
        </div>

        <div className="inline-flex bg-white border border-slate-200 rounded-xl p-1 text-xs">
          {(
            [
              { key: "search", label: "Search Places" },
              { key: "extracted", label: `Extracted (${gbpPlaces.length})` },
              { key: "history", label: `History (${gbpSearches.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key)}
              className={`px-3.5 py-1.5 rounded-lg font-bold cursor-pointer ${
                activeTab === t.key ? "bg-blue-600 text-white" : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Exact AE 3-Col Quota Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: "Global Hits", used: 45 + gbpSearches.length, max: 300, bar: "bg-slate-500" },
          { label: "Search Hits", used: gbpSearches.length, max: 50, bar: "bg-blue-500" },
          { label: "Extract Hits", used: gbpPlaces.length, max: 100, bar: "bg-emerald-500" },
        ].map((stat) => {
          const pct = Math.min((stat.used / stat.max) * 100, 100);
          return (
            <div key={stat.label} className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                {stat.label}
              </p>
              <div className="mt-2 flex items-end gap-2">
                <span className="text-2xl font-black text-slate-800">{stat.max - stat.used}</span>
                <span className="text-xs text-slate-400 mb-1">remaining</span>
              </div>
              <div className="mt-2 w-full bg-slate-100 rounded-full h-1.5">
                <div className={`h-1.5 rounded-full ${stat.bar}`} style={{ width: `${pct}%` }} />
              </div>
              <p className="mt-1 text-[10px] text-slate-400">
                {stat.used} / {stat.max} used
              </p>
            </div>
          );
        })}
      </div>

      {/* Tab 1: Search */}
      {activeTab === "search" && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search query (e.g., dental clinics in Dehradun)"
              className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-blue-500"
            />
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="sm:w-52 px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleSearch}
              className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Search size={14} /> Search Google Places
            </button>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 bg-slate-50 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-slate-700">
                {activeResults.length} names found
                {selectedPlaceIds.length > 0 && (
                  <span className="ml-2 text-blue-600">({selectedPlaceIds.length} selected)</span>
                )}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setSelectedPlaceIds(
                      activeResults.filter((r) => !r.isExtracted).map((r) => r.placeId)
                    )
                  }
                  className="px-3 py-1.5 text-xs font-semibold border border-slate-200 bg-white rounded-lg cursor-pointer"
                >
                  Select Pending
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPlaceIds([])}
                  className="px-3 py-1.5 text-xs font-semibold border border-slate-200 bg-white rounded-lg cursor-pointer"
                >
                  Clear
                </button>
                {selectedPlaceIds.length > 0 && (
                  <button
                    type="button"
                    onClick={handleExtractSelected}
                    className="px-4 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw size={13} /> Extract {selectedPlaceIds.length}
                  </button>
                )}
              </div>
            </div>

            <div className="divide-y divide-slate-100">
              {activeResults.map((item, idx) => (
                <div
                  key={item.placeId}
                  className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 text-xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <input
                      type="checkbox"
                      disabled={item.isExtracted}
                      checked={selectedPlaceIds.includes(item.placeId)}
                      onChange={() =>
                        setSelectedPlaceIds((prev) =>
                          prev.includes(item.placeId)
                            ? prev.filter((x) => x !== item.placeId)
                            : [...prev, item.placeId]
                        )
                      }
                      className="w-4 h-4 accent-blue-600"
                    />
                    <span className="text-slate-400 font-mono w-6">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate">{item.name}</p>
                      <p className="text-[11px] text-slate-500 flex items-center gap-1 truncate">
                        <MapPin size={11} /> {item.formattedAddress}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-amber-600 font-bold inline-flex items-center gap-1">
                      <Star size={12} fill="currentColor" /> {item.rating} ({item.reviewsCount})
                    </span>
                    {item.isExtracted ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                        Extracted
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold">
                        Pending
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Extracted */}
      {activeTab === "extracted" && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex gap-2">
              {["all", "pending", "completed", "failed"].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setExtractedFilter(st)}
                  className={`px-3 py-1.5 rounded-lg font-bold capitalize cursor-pointer ${
                    extractedFilter === st ? "bg-slate-800 text-white" : "text-slate-500 hover:bg-slate-50"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={extractedSearch}
              onChange={(e) => setExtractedSearch(e.target.value)}
              placeholder="Filter by name or address..."
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg w-64"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleExtracted.map((place) => (
              <div
                key={place.placeId}
                className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs flex flex-col justify-between"
              >
                <div>
                  <div className="h-36 bg-slate-100 relative">
                    <img
                      src={place.photoUrl || "/assets/navLogo.png"}
                      alt={place.name}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-white/90 text-[10px] font-bold uppercase text-slate-800 shadow">
                      {place.linkStatus || "pending"}
                    </span>
                  </div>
                  <div className="p-4 space-y-1.5 text-xs">
                    <h3 className="font-bold text-slate-900">{place.name}</h3>
                    <p className="text-[11px] text-slate-500">{place.formattedAddress}</p>
                    <p className="text-[11px] font-semibold text-emerald-700">{place.phone}</p>
                  </div>
                </div>
                <div className="px-4 py-3 border-t border-slate-100 bg-slate-50 flex items-center justify-between text-xs">
                  <span className="font-bold text-amber-600">{place.rating} ★</span>
                  <button
                    type="button"
                    onClick={() => {
                      setGbpPlaces((prev) =>
                        prev.map((x) =>
                          x.placeId === place.placeId ? { ...x, linkStatus: "completed" } : x
                        )
                      );
                      showToast(`Linked "${place.name}" into India Directory`);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer"
                  >
                    {place.linkStatus === "completed" ? (
                      <>
                        <CheckCircle2 size={12} /> Linked
                      </>
                    ) : (
                      <>
                        <Link2 size={12} /> Link Listing
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: Search History */}
      {activeTab === "history" && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[11px]">
                <th className="px-4 py-3">Query</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Results</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {gbpSearches.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-bold text-slate-800">{s.query}</td>
                  <td className="px-4 py-3 text-slate-500">{s.categoryName}</td>
                  <td className="px-4 py-3 font-semibold">{s.results.length}</td>
                  <td className="px-4 py-3 text-slate-500">{fmtDate(s.createdAt)}</td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveResults(s.results);
                        setActiveTab("search");
                      }}
                      className="font-bold text-blue-600 hover:underline cursor-pointer"
                    >
                      View Results
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
