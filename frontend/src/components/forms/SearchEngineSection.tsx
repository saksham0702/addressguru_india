"use client";

import React, { useEffect } from "react";
import { Sparkles } from "lucide-react";

export interface SeoMetadataState {
  title: string;
  description: string;
}

/**
 * Exact AE Forms/FormSections/SearchEngine.js for Admin/Editor SEO control.
 */
export default function SearchEngineSection({
  seo,
  setSeo,
  listingTitle,
  listingDescription,
  listingAddress,
}: {
  seo: SeoMetadataState;
  setSeo: React.Dispatch<React.SetStateAction<SeoMetadataState>>;
  listingTitle?: string;
  listingDescription?: string;
  listingAddress?: string;
}) {
  useEffect(() => {
    if (listingTitle && !seo.title) {
      setSeo((prev) => ({ ...prev, title: `${listingTitle} | AddressGuru India` }));
    }
  }, [listingTitle, seo.title, setSeo]);

  const handleAutoGenerate = () => {
    const title = listingTitle?.trim() || "Verified Listing";
    const desc =
      listingDescription?.trim() ||
      `Explore ${title} ${listingAddress ? `in ${listingAddress}` : "across India"}. Get contact info, verified reviews & direct quotes on AddressGuru India.`;
    const trimmed = desc.length > 160 ? `${desc.slice(0, 157)}...` : desc;
    setSeo({
      title: `${title}${listingAddress ? ` - ${listingAddress.split(",")[0]}` : ""} | AddressGuru India`,
      description: trimmed,
    });
  };

  return (
    <section className="bg-white rounded-xl border border-gray-200 p-5 shadow-2xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-100">
        <div>
          <h3 className="text-base font-semibold text-gray-800">
            SEO Metadata (Admin / Editor)
          </h3>
          <p className="text-xs text-gray-500">
            Custom search engine title and meta description.
          </p>
        </div>

        <button
          type="button"
          onClick={handleAutoGenerate}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-orange-50 hover:bg-orange-100 text-orange-600 border border-orange-200 transition cursor-pointer"
        >
          <Sparkles size={13} />
          <span>Auto-Fill SEO</span>
        </button>
      </div>

      <div>
        <label className="text-xs font-semibold text-gray-700 block mb-1">
          Meta Title
        </label>
        <input
          type="text"
          placeholder="Enter meta title"
          value={seo.title}
          onChange={(e) => setSeo((prev) => ({ ...prev, title: e.target.value }))}
          className="w-full border border-gray-200 px-3 py-2 rounded-lg text-sm outline-none focus:ring-2 focus:ring-orange-400"
        />
      </div>

      <div>
        <label className="text-xs font-semibold text-gray-700 block mb-1">
          Meta Description
        </label>
        <textarea
          rows={3}
          maxLength={160}
          placeholder="Enter meta description or auto-fill from listing details"
          value={seo.description}
          onChange={(e) => setSeo((prev) => ({ ...prev, description: e.target.value }))}
          className="w-full border border-gray-200 p-2.5 rounded-lg text-sm resize-none focus:ring-2 focus:ring-orange-400 focus:outline-none"
        />
        <div className="text-xs text-gray-400 text-right mt-1">
          {seo.description.length} / 160 characters
        </div>
      </div>
    </section>
  );
}
