"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ShoppingBag, Plus, MapPin, Sparkles, MousePointerClick, Trash2 } from "lucide-react";
import { MarketplaceListing } from "@/types";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { useAuth } from "@/providers/AuthProvider";
import { marketplaceService } from "@/services/marketplace.service";
import { slugController } from "@/controllers/slug.controller";
import { formatCurrency } from "@/utils/formatters";
import { SafeMediaImage } from "@/components/common/SafeMediaImage";
import { ConfirmModal } from "@/components/common/Modals";
import { UpgradePlanModal } from "./UpgradePlanModal";
import { PostAdsModal } from "./PostAdsModal";

/* ─── Exact AE MyMarketplace Port ─── */
export function MyMarketplaceView() {
  const { user, authReady } = useAuth();
  const { myMarketplaceItems: contextItems, deleteMarketplaceItem } = useClassifieds();
  const [freshItems, setFreshItems] = useState<MarketplaceListing[] | null>(null);
  const [search, setSearch] = useState("");
  const [postModalOpen, setPostModalOpen] = useState(false);
  const [upgradeTarget, setUpgradeTarget] = useState<MarketplaceListing | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MarketplaceListing | null>(null);

  useEffect(() => {
    if (!authReady || !user?.id) return;
    let active = true;
    marketplaceService
      .getMyItems(1, 50, user.id)
      .then((res) => {
        if (active && Array.isArray(res?.items)) {
          setFreshItems(res.items);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [authReady, user?.id]);

  const marketplaceItems = freshItems ?? contextItems;

  const filtered = marketplaceItems.filter((item) =>
    `${item.title} ${item.city} ${item.category}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <>
      <div className="bg-white shadow-xs border rounded-xl border-gray-200 overflow-hidden">
        {/* Exact AE bg-[#FFF8F3] + Orange Accent Header */}
        <div className="px-4 lg:px-6 py-4 border-b bg-[#FFF8F3] border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-lg lg:text-xl text-gray-900 flex items-center gap-2">
              <ShoppingBag className="text-orange-600" size={20} />
              MY MARKETPLACE ADS
            </h2>
            <p className="text-xs text-gray-600 mt-0.5">
              Plan Limit: {filtered.length} / 7 Free Product Ads Active
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPostModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white text-xs lg:text-sm font-semibold rounded-lg shadow-xs transition cursor-pointer"
          >
            <Plus size={16} /> Post Marketplace Ad
          </button>
        </div>

        <div className="p-4 bg-gray-50/70 border-b border-gray-200 flex justify-end">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search marketplace products..."
            className="px-3 py-1.5 text-xs rounded-lg border border-gray-300 bg-white focus:outline-none focus:border-[#FF6E04] w-full sm:w-64"
          />
        </div>

        <div className="p-3 lg:p-6 space-y-4">
          {filtered.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <ShoppingBag size={40} className="mx-auto text-gray-300" />
              <h3 className="text-base font-semibold text-gray-900">No marketplace ads yet</h3>
              <button
                type="button"
                onClick={() => setPostModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-5 py-2 bg-orange-600 text-white text-xs font-bold rounded-lg cursor-pointer"
              >
                <Plus size={15} /> Sell an Item
              </button>
            </div>
          ) : (
            filtered.map((item, idx) => (
              <div
                key={item.id}
                className="border-2 border-gray-200 rounded-xl p-4 lg:p-5 hover:shadow-md hover:border-orange-300 transition-all duration-200 bg-white flex flex-col md:flex-row justify-between gap-4"
              >
                <div className="flex gap-4 min-w-0 flex-1">
                  <div className="w-24 h-20 lg:w-28 lg:h-24 rounded-xl overflow-hidden border border-gray-200 bg-slate-100 shrink-0 flex items-center justify-center">
                    <SafeMediaImage
                      src={item.images?.[0]}
                      alt={item.title}
                      emptyLabel="No Image"
                      className="w-full h-full object-cover"
                      fallbackTextClassName="text-[10px] font-semibold uppercase text-slate-400 select-none"
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                        {item.condition}
                      </span>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-orange-50 text-orange-700 border border-orange-200">
                        {item.category}
                      </span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-700">
                        Free Plan ({idx + 1}/7)
                      </span>
                    </div>

                    <h3 className="font-bold text-sm lg:text-base text-gray-900 truncate">
                      {item.title}
                    </h3>

                    <p className="text-xs text-gray-500 flex items-center gap-2">
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={12} className="text-orange-500" />
                        {item.locality}, {item.city}
                      </span>
                      <span>•</span>
                      <span className="text-blue-600 font-semibold">Views: {item.views || 0}</span>
                      <span className="text-teal-700 font-semibold">Calls: {item.callsCount || 0}</span>
                      <span className="text-emerald-700 font-semibold">WA: {item.whatsappCount || 0}</span>
                      <span className="text-orange-700 font-semibold">Leads: {item.enquiriesCount || 0}</span>
                    </p>

                    <div className="flex flex-wrap gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setUpgradeTarget(item)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-[11px] font-bold rounded-lg cursor-pointer"
                      >
                        <Sparkles size={12} /> UPGRADE
                      </button>
                      <Link
                        href={`/dashboard/marketplace-listing?slug=${encodeURIComponent(item.slug)}`}
                        className="px-3 py-1.5 bg-blue-600 text-white text-[11px] font-bold rounded-lg hover:bg-blue-700"
                      >
                        EDIT
                      </Link>
                      <Link
                        href={`${slugController.getMarketplaceUrl(item.slug)}?preview=true`}
                        target="_blank"
                        rel="opener"
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-white border-2 border-orange-500 text-orange-600 text-[11px] font-bold rounded-lg hover:bg-orange-50"
                      >
                        <MousePointerClick size={12} /> PREVIEW
                      </Link>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-white border-2 border-red-400 text-red-600 text-[11px] font-bold rounded-lg hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 size={12} /> DELETE
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex md:flex-col items-center md:items-end justify-between md:justify-center gap-2 border-t md:border-t-0 md:border-l border-gray-100 pt-3 md:pt-0 md:pl-5 shrink-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`w-2.5 h-2.5 rounded-full ${
                        item.status === "approved"
                          ? "bg-green-500"
                          : item.status === "rejected"
                          ? "bg-red-500"
                          : "bg-yellow-500"
                      }`}
                    />
                    <span className="text-xs font-bold capitalize text-gray-800">
                      {item.status}
                    </span>
                  </div>
                  <p className="text-lg font-black text-[#FF6E04]">
                    {formatCurrency(item.price)}
                  </p>
                  {item.isNegotiable && (
                    <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded">
                      Negotiable
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <PostAdsModal
        isOpen={postModalOpen}
        onClose={() => setPostModalOpen(false)}
        initialModule="marketplace"
      />

      <UpgradePlanModal
        isOpen={Boolean(upgradeTarget)}
        onClose={() => setUpgradeTarget(null)}
        listingTitle={upgradeTarget?.title}
      />

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteMarketplaceItem(deleteTarget.id);
            setFreshItems((prev) => (prev ? prev.filter((m) => m.id !== deleteTarget.id) : prev));
            setDeleteTarget(null);
          }
        }}
        title="Delete Marketplace Item?"
        message={`Delete "${deleteTarget?.title}"?`}
        confirmText="Delete"
        danger
      />
    </>
  );
}
