"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Home, Plus, MapPin, BedDouble, Bath, Maximize2, Sparkles, MousePointerClick, Trash2 } from "lucide-react";
import { PropertyListing } from "@/types";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { useAuth } from "@/providers/AuthProvider";
import { propertyService } from "@/services/property.service";
import { slugController } from "@/controllers/slug.controller";
import { formatCurrency } from "@/utils/formatters";
import { SafeMediaImage } from "@/components/common/SafeMediaImage";
import { ConfirmModal } from "@/components/common/Modals";
import { UpgradePlanModal } from "./UpgradePlanModal";
import { PostAdsModal } from "./PostAdsModal";

/* ─── Exact AE MyProperties Port ─── */
export function MyPropertiesView() {
  const { user, authReady } = useAuth();
  const { myProperties: contextProps, deleteProperty } = useClassifieds();
  const [freshProps, setFreshProps] = useState<PropertyListing[] | null>(null);
  const [search, setSearch] = useState("");
  const [postModalOpen, setPostModalOpen] = useState(false);
  const [upgradeTarget, setUpgradeTarget] = useState<PropertyListing | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PropertyListing | null>(null);

  useEffect(() => {
    if (!authReady || !user?.id) return;
    let active = true;
    propertyService
      .getMyProperties(1, 50, user.id)
      .then((res) => {
        if (active && Array.isArray(res?.properties)) {
          setFreshProps(res.properties);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [authReady, user?.id]);

  const properties = freshProps ?? contextProps;

  const filtered = properties.filter((p) =>
    `${p.title} ${p.city} ${p.locality}`.toLowerCase().includes(search.toLowerCase())
  );

  const approvedCount = properties.filter((p) => p.status === "approved").length;
  const pendingCount = properties.filter((p) => p.status === "pending").length;

  return (
    <>
      <div className="bg-white shadow-xs border rounded-xl border-gray-200 overflow-hidden">
        {/* AE Gradient Header */}
        <div className="px-4 lg:px-6 py-4 border-b bg-gradient-to-r from-orange-50 via-amber-50 to-yellow-50 border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-lg lg:text-xl text-gray-900 flex items-center gap-2">
              <Home className="text-orange-600" size={20} />
              MY PROPERTY LISTINGS
            </h2>
            <p className="text-xs text-gray-600 mt-0.5">
              Manage apartments, villas, and commercial spaces posted across India
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPostModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white text-xs lg:text-sm font-semibold rounded-lg shadow-xs transition cursor-pointer"
          >
            <Plus size={16} /> Post New Property
          </button>
        </div>

        {/* Summary Strip + Search */}
        <div className="p-4 bg-gray-50/70 border-b border-gray-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-3 text-xs">
            <span className="bg-white border border-gray-200 px-3 py-1.5 rounded-lg font-semibold">
              Total: <strong className="text-gray-900">{properties.length}</strong>
            </span>
            <span className="bg-white border border-gray-200 px-3 py-1.5 rounded-lg font-semibold">
              Approved: <strong className="text-emerald-700">{approvedCount}</strong>
            </span>
            <span className="bg-white border border-gray-200 px-3 py-1.5 rounded-lg font-semibold">
              Pending: <strong className="text-amber-700">{pendingCount}</strong>
            </span>
          </div>

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search property, city or locality..."
            className="px-3 py-1.5 text-xs rounded-lg border border-gray-300 bg-white focus:outline-none focus:border-[#FF6E04] md:w-64"
          />
        </div>

        {/* Property Cards */}
        <div className="p-3 lg:p-6 space-y-4">
          {filtered.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <Home size={40} className="mx-auto text-gray-300" />
              <h3 className="text-base font-semibold text-gray-900">No properties posted yet</h3>
              <button
                type="button"
                onClick={() => setPostModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-5 py-2 bg-orange-600 text-white text-xs font-bold rounded-lg cursor-pointer"
              >
                <Plus size={15} /> Post Property
              </button>
            </div>
          ) : (
            filtered.map((prop, idx) => (
              <div
                key={prop.id}
                className="border-2 border-gray-200 rounded-xl p-4 lg:p-5 hover:shadow-md hover:border-orange-300 transition-all duration-200 bg-white flex flex-col md:flex-row justify-between gap-4"
              >
                <div className="flex gap-4 min-w-0 flex-1">
                  <div className="w-24 h-20 lg:w-28 lg:h-24 rounded-xl overflow-hidden border border-gray-200 bg-slate-100 shrink-0 flex items-center justify-center">
                    <SafeMediaImage
                      src={prop.images?.[0]}
                      alt={prop.title}
                      emptyLabel="No Image"
                      className="w-full h-full object-cover"
                      fallbackTextClassName="text-[10px] font-semibold uppercase text-slate-400 select-none"
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {prop.listingType}
                      </span>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-orange-50 text-orange-700 border border-orange-200">
                        {prop.category}
                      </span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-700">
                        Free Plan ({idx + 1}/7)
                      </span>
                    </div>

                    <h3 className="font-bold text-sm lg:text-base text-gray-900 truncate">
                      {prop.title}
                    </h3>

                    <p className="text-xs text-gray-500 flex items-center gap-1 truncate">
                      <MapPin size={12} className="text-orange-500 shrink-0" />
                      {prop.locality}, {prop.city}
                    </p>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-gray-600 pt-0.5">
                      {prop.bedrooms != null && (
                        <span className="flex items-center gap-1">
                          <BedDouble size={13} className="text-gray-400" /> {prop.bedrooms} BHK
                        </span>
                      )}
                      {prop.bathrooms != null && (
                        <span className="flex items-center gap-1">
                          <Bath size={13} className="text-gray-400" /> {prop.bathrooms} Bath
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <Maximize2 size={13} className="text-emerald-500" /> {prop.areaSqFt} sq.ft
                      </span>
                      <span className="flex items-center gap-1 text-blue-600 font-semibold">
                        Views: {prop.views || 0}
                      </span>
                      <span className="flex items-center gap-1 text-teal-700 font-semibold">
                        Calls: {prop.callsCount || 0}
                      </span>
                      <span className="flex items-center gap-1 text-emerald-700 font-semibold">
                        WA: {prop.whatsappCount || 0}
                      </span>
                      <span className="flex items-center gap-1 text-orange-700 font-semibold">
                        Leads: {prop.enquiriesCount || 0}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setUpgradeTarget(prop)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-[11px] font-bold rounded-lg cursor-pointer"
                      >
                        <Sparkles size={12} /> UPGRADE
                      </button>
                      <Link
                        href={`/dashboard/properties-listing?slug=${encodeURIComponent(prop.slug)}`}
                        className="px-3 py-1.5 bg-blue-600 text-white text-[11px] font-bold rounded-lg hover:bg-blue-700"
                      >
                        EDIT
                      </Link>
                      <Link
                        href={`${slugController.getPropertyUrl(prop.slug)}?preview=true`}
                        target="_blank"
                        rel="opener"
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-white border-2 border-orange-500 text-orange-600 text-[11px] font-bold rounded-lg hover:bg-orange-50"
                      >
                        <MousePointerClick size={12} /> PREVIEW
                      </Link>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(prop)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-white border-2 border-red-400 text-red-600 text-[11px] font-bold rounded-lg hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 size={12} /> DELETE
                      </button>
                    </div>
                  </div>
                </div>

                {/* Right Status & Price Column */}
                <div className="flex md:flex-col items-center md:items-end justify-between md:justify-center gap-2 border-t md:border-t-0 md:border-l border-gray-100 pt-3 md:pt-0 md:pl-5 shrink-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`w-2.5 h-2.5 rounded-full ${prop.status === "approved"
                        ? "bg-green-500"
                        : prop.status === "rejected"
                          ? "bg-red-500"
                          : "bg-yellow-500"
                        }`}
                    />
                    <span className="text-xs font-bold capitalize text-gray-800">
                      {prop.status}
                    </span>
                  </div>
                  <p className="text-lg font-black text-[#FF6E04]">
                    {formatCurrency(prop.price)}
                    {prop.pricePeriod === "monthly" && (
                      <span className="text-xs font-medium text-gray-500">/mo</span>
                    )}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <PostAdsModal
        isOpen={postModalOpen}
        onClose={() => setPostModalOpen(false)}
        initialModule="property"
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
            await deleteProperty(deleteTarget.id);
            setFreshProps((prev) => (prev ? prev.filter((p) => p.id !== deleteTarget.id) : prev));
            setDeleteTarget(null);
          }
        }}
        title="Delete Property?"
        message={`Delete "${deleteTarget?.title}"?`}
        confirmText="Delete"
        danger
      />
    </>
  );
}
