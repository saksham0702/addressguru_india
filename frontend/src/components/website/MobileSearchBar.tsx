"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Search, Mic, X } from "lucide-react";
import { useAuth } from "@/providers/AuthProvider";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { searchController } from "@/controllers/search.controller";
import { SearchSuggestion } from "@/types";

export function MobileSearchBar() {
  const router = useRouter();
  const { city } = useAuth();
  const { categories, cities } = useClassifieds();
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setSuggestions([]);
      setShowDropdown(false);
      return;
    }
    const timer = setTimeout(async () => {
      const res = await searchController.getSuggestions(q, city, categories);
      setSuggestions(res);
      setShowDropdown(res.length > 0);
    }, 250);
    return () => clearTimeout(timer);
  }, [query, city, categories]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const q = query.trim();
    setShowDropdown(false);
    if (!q) {
      router.push(`/digital-marketing-agency/${city.toLowerCase().replace(/\s+/g, "-")}`);
      return;
    }
    const res = await searchController.resolveQuery(q, city, categories, cities);
    if (res.redirectUrl) {
      router.push(res.redirectUrl);
    } else {
      router.push(`/search?q=${encodeURIComponent(q)}`);
    }
  };

  return (
    <div
      ref={containerRef}
      className="md:hidden w-full bg-white px-3 py-1.5 border-b border-gray-100 shadow-2xs relative z-40"
    >
      <form
        onSubmit={handleSubmit}
        className="flex items-center h-[38px] bg-[#F8F7F7] border border-gray-200 rounded-lg px-2.5 gap-2 focus-within:border-[#FF6E04] transition"
      >
        <Search className="w-4 h-4 text-[#FF6E04] shrink-0" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={`Search businesses in ${city}...`}
          className="flex-1 min-w-0 bg-transparent outline-none text-xs text-gray-800 placeholder:text-gray-400"
        />
        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setSuggestions([]);
              setShowDropdown(false);
            }}
            className="text-gray-400 p-0.5"
            aria-label="Clear search"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        ) : (
          <Mic className="w-4 h-4 text-gray-400 shrink-0" />
        )}
      </form>

      {showDropdown && suggestions.length > 0 && (
        <div className="absolute left-3 right-3 top-[calc(100%+2px)] bg-white border border-gray-200 rounded-xl shadow-2xl z-50 max-h-64 overflow-y-auto divide-y divide-gray-100">
          {suggestions.map((s, idx) => (
            <button
              key={`${s.redirectUrl}-${idx}`}
              type="button"
              onClick={() => {
                setShowDropdown(false);
                setQuery(s.label);
                router.push(s.redirectUrl);
              }}
              className="w-full px-3 py-2 text-left flex items-center justify-between text-xs hover:bg-orange-50"
            >
              <span className="font-semibold text-gray-800 truncate">{s.label}</span>
              <span className="text-[10px] text-gray-400 uppercase ml-2 shrink-0">
                {s.type.replace("_", " ")}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
