"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Building2,
  Eye,
  Phone,
  MessageSquare,
  Sparkles,
  MousePointerClick,
  ToggleLeft,
  ToggleRight,
  Trash2,
  Plus,
  MapPin,
} from "lucide-react";
import { BusinessListing } from "@/types";
import { useListings } from "@/providers/ListingsProvider";
import { useToast } from "@/providers/ToastProvider";
import { apiClient } from "@/lib/http/apiClient";
import { slugController } from "@/controllers/slug.controller";
import { fmtDate } from "@/utils/formatters";
import { SafeMediaImage } from "@/components/common/SafeMediaImage";
import { ConfirmModal, Modal } from "@/components/common/Modals";
import { TrustedBadge } from "@/components/common/Badges";
import { CircularProgress } from "./CircularProgress";
import { UpgradePlanModal } from "./UpgradePlanModal";
import { PostAdsModal } from "./PostAdsModal";

function computePercent(b: BusinessListing): number {
  let score = 30;
  if (b.description && b.description.length > 30) score += 20;
  if (b.mobileNumber) score += 15;
  if (b.images && b.images.length > 1) score += 15;
  if (b.services && b.services.length > 0) score += 10;
  if (b.websiteLink || b.gstNumber) score += 10;
  return Math.min(100, score);
}

export function MyListingsView({
  limit,
  onOpenPostAds,
}: {
  limit?: number;
  onOpenPostAds?: () => void;
}) {
  const { myListings: listings, fetchMyListings, deleteListing } = useListings();
  const { showToast } = useToast();

  useEffect(() => {
    void fetchMyListings();
  }, [fetchMyListings]);

  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [unpublishedIds, setUnpublishedIds] = useState<Record<string, boolean>>({});
  const [detailTarget, setDetailTarget] = useState<BusinessListing | null>(null);
  const [upgradeTarget, setUpgradeTarget] = useState<BusinessListing | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BusinessListing | null>(null);
  const [localPostOpen, setLocalPostOpen] = useState(false);

  const handleOpenPostAds = () => {
    if (onOpenPostAds) {
      onOpenPostAds();
    } else {
      setLocalPostOpen(true);
    }
  };

  const filtered = listings
    .filter((l) => (statusFilter === "all" ? true : l.status === statusFilter))
    .filter((l) => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        l.businessName.toLowerCase().includes(q) ||
        l.city.toLowerCase().includes(q) ||
        l.slug.toLowerCase().includes(q)
      );
    });

  const displayed = limit ? filtered.slice(0, limit) : filtered;
  const freeCount = listings.filter((l) => !l.plan || l.plan.price === 0).length;

  return (
    <>
      <div className="bg-white shadow-xs border rounded-xl border-gray-200 overflow-hidden">
        {/* Exact AE Gradient Header */}
        <div className="px-4 lg:px-6 py-4 border-b bg-gradient-to-r from-orange-50 via-amber-50 to-yellow-50 border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-base lg:text-lg text-gray-900 flex items-center gap-2">
              <Building2 className="text-orange-600" size={20} />
              MY BUSINESS LISTINGS
            </h2>
            <p className="text-xs text-gray-600 mt-0.5">
              Manage live profiles thumbnail, completion steps, calls, leads, and root URLs
            </p>
          </div>

          <div className="flex items-center gap-2">
            {limit && (
              <Link
                href="/dashboard/listings"
                className="px-3 py-2 rounded-lg bg-white border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50"
              >
                View All ({listings.length})
              </Link>
            )}
            <button
              type="button"
              onClick={handleOpenPostAds}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-all cursor-pointer"
            >
              <Plus size={15} />
              Add Listing
            </button>
          </div>
        </div>

        {/* Filter Toolbar (shown on full Listings page) */}
        {!limit && (
          <div className="px-4 lg:px-6 py-3 bg-gray-50/70 border-b border-gray-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {[
                { key: "all", label: `All (${listings.length})` },
                { key: "approved", label: `Approved (${listings.filter((l) => l.status === "approved").length})` },
                { key: "pending", label: `Pending (${listings.filter((l) => l.status === "pending").length})` },
                { key: "rejected", label: `Rejected (${listings.filter((l) => l.status === "rejected").length})` },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setStatusFilter(t.key)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                    statusFilter === t.key
                      ? "bg-[#FF6E04] border-[#FF6E04] text-white"
                      : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter business, city or /slug..."
              className="px-3 py-1.5 text-xs rounded-lg border border-gray-300 bg-white focus:outline-none focus:border-[#FF6E04] sm:w-64"
            />
          </div>
        )}

        {/* Quota Progress Banner matching AE */}
        <div className="p-3 lg:p-6 space-y-4">
          <div className="bg-gradient-to-r from-amber-50 via-orange-50 to-white border border-amber-200 rounded-xl p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-orange-500/10 text-orange-600 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-gray-900">
                  Free Business Quota: {Math.min(freeCount, 7)} / 7 Free Listings Used
                </p>
                <p className="text-[11px] text-gray-600">
                  Upgrade to Gold or Platinum for AG Trusted badge, top search ranking &amp; zero commission leads.
                </p>
              </div>
            </div>
            <Link
              href="/our-plans"
              className="px-4 py-1.5 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-xs font-bold rounded-lg shadow-xs whitespace-nowrap"
            >
              Explore Plans
            </Link>
          </div>

          {displayed.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <Building2 size={40} className="mx-auto text-gray-300" />
              <h3 className="text-base font-semibold text-gray-900">No business listings found</h3>
              <button
                type="button"
                onClick={handleOpenPostAds}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                <Plus size={16} /> Create First Listing
              </button>
            </div>
          ) : (
            displayed.map((listing, idx) => {
              const percent = computePercent(listing);
              const catName =
                typeof listing.category === "object"
                  ? listing.category.name
                  : listing.category;
              const isUnpublished = !!unpublishedIds[listing.id];

              return (
                <div
                  key={listing.id}
                  className="border-2 border-gray-200 rounded-xl p-4 lg:p-5 hover:shadow-md hover:border-orange-300 transition-all duration-200 bg-white"
                >
                  <div className="flex flex-col lg:flex-row gap-4 lg:gap-6 items-start lg:items-center">
                    {/* Left Section */}
                    <div className="flex gap-3 lg:gap-4 flex-1 min-w-0 w-full">
                      <div className="w-16 h-16 lg:w-24 lg:h-24 rounded-xl border-2 border-gray-200 bg-white overflow-hidden shrink-0 flex items-center justify-center p-1 shadow-xs">
                        <SafeMediaImage
                          src={listing.logo || listing.images?.[0]}
                          alt={listing.businessName}
                          className="w-full h-full object-contain rounded-lg"
                          fallbackTextClassName="text-xl font-black text-orange-600 uppercase select-none"
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <h3 className="font-bold text-base lg:text-lg text-gray-900 truncate">
                            {listing.businessName}
                          </h3>
                          {listing.isTrusted && <TrustedBadge />}
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                              listing.status === "approved"
                                ? "bg-green-100 text-green-700"
                                : listing.status === "rejected"
                                ? "bg-red-100 text-red-700"
                                : "bg-yellow-100 text-yellow-700"
                            }`}
                          >
                            {listing.status}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                              listing.plan && listing.plan.price > 0
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-gray-100 text-gray-700 border-gray-200"
                            }`}
                          >
                            {listing.plan?.name || `Free Plan (${idx + 1}/7)`}
                          </span>
                        </div>

                        <p className="text-xs text-gray-500 flex flex-wrap items-center gap-2 mb-2.5">
                          <span className="font-semibold text-orange-600">{catName}</span>
                          <span>•</span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin size={12} className="text-orange-500" />
                            {listing.locality ? `${listing.locality}, ` : ""}
                            {listing.city}
                          </span>
                          <span>•</span>
                          <span className="font-mono text-gray-400">/{listing.slug}</span>
                        </p>

                        {/* Quick Stats Bar matching AE */}
                        <div className="flex flex-wrap items-center gap-3 lg:gap-5 bg-gray-50 px-3 py-1.5 rounded-lg border border-gray-100 w-fit mb-3">
                          <div className="flex items-center gap-1.5">
                            <Eye size={13} className="text-blue-600" />
                            <span className="text-[11px] text-gray-600">Views:</span>
                            <span className="text-xs font-bold text-blue-700">
                              {listing.views || 0}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Phone size={13} className="text-green-600" />
                            <span className="text-[11px] text-gray-600">Calls:</span>
                            <span className="text-xs font-bold text-green-700">
                              {listing.callsCount || 0}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <MessageSquare size={13} className="text-emerald-600" />
                            <span className="text-[11px] text-gray-600">WA:</span>
                            <span className="text-xs font-bold text-emerald-700">
                              {listing.whatsappCount || 0}
                            </span>
                          </div>
                          <Link
                            href="/dashboard/my-leads"
                            className="flex items-center gap-1.5 hover:underline"
                          >
                            <MessageSquare size={13} className="text-orange-600" />
                            <span className="text-[11px] text-gray-600">Leads:</span>
                            <span className="text-xs font-bold text-orange-700">
                              {listing.enquiriesCount || 0}
                            </span>
                          </Link>
                        </div>

                        {/* AE Desktop Action Buttons Row */}
                        <div className="flex gap-2 flex-wrap">
                          <button
                            type="button"
                            onClick={() => setDetailTarget(listing)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border-2 border-gray-300 text-gray-700 text-xs font-semibold rounded-lg hover:bg-gray-50 transition cursor-pointer"
                          >
                            <Eye size={14} /> View Details
                          </button>

                          <Link
                            href={`/dashboard/listing-forms?slug=${encodeURIComponent(listing.slug)}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition"
                          >
                            Edit
                          </Link>

                          <button
                            type="button"
                            onClick={() => setUpgradeTarget(listing)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-xs font-semibold rounded-lg shadow-2xs transition cursor-pointer"
                          >
                            <Sparkles size={14} /> Upgrade Plan
                          </button>

                          <Link
                            href={`${slugController.getBusinessUrl(listing.slug)}?preview=true`}
                            target="_blank"
                            rel="opener"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border-2 border-orange-500 text-orange-600 text-xs font-semibold rounded-lg hover:bg-orange-50 transition"
                          >
                            <MousePointerClick size={14} /> Preview
                          </Link>

                          <button
                            type="button"
                            onClick={async () => {
                              const action = isUnpublished ? "publish" : "unpublish";
                              try {
                                await apiClient.patch(`/businesses/${listing.id}/${action}`, {});
                                setUnpublishedIds((prev) => ({
                                  ...prev,
                                  [listing.id]: !isUnpublished,
                                }));
                                showToast(
                                  isUnpublished ? "Listing published!" : "Listing unpublished",
                                  isUnpublished ? "success" : "info"
                                );
                              } catch (err: any) {
                                showToast(err?.message || `Failed to ${action} listing`, "error");
                              }
                            }}
                            className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border-2 transition cursor-pointer ${
                              isUnpublished
                                ? "bg-green-600 border-green-600 text-white"
                                : "bg-yellow-50 border-yellow-400 text-yellow-700 hover:bg-yellow-100"
                            }`}
                          >
                            {isUnpublished ? <ToggleLeft size={14} /> : <ToggleRight size={14} />}
                            {isUnpublished ? "Publish" : "Unpublish"}
                          </button>

                          <button
                            type="button"
                            onClick={() => setDeleteTarget(listing)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border-2 border-red-400 text-red-600 text-xs font-semibold rounded-lg hover:bg-red-50 transition cursor-pointer"
                          >
                            <Trash2 size={14} /> Delete
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Right Completion CircularProgress Ring matching AE */}
                    <div className="hidden lg:flex flex-col items-center gap-1.5 shrink-0 pl-2">
                      <CircularProgress percentage={percent} />
                      <div className="text-center">
                        <p className="text-xs text-gray-600 font-semibold">
                          Step {Math.min(listing.stepCompleted ?? 4, 4)}/4
                        </p>
                        <p className="text-[10px] text-gray-400">
                          Updated {fmtDate(listing.updatedAt)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Quick Listing Details Modal */}
      <Modal
        isOpen={Boolean(detailTarget)}
        onClose={() => setDetailTarget(null)}
        title={detailTarget?.businessName || "Business Details"}
        maxWidth="max-w-lg"
      >
        {detailTarget && (
          <div className="space-y-3 text-xs text-gray-700">
            <p className="text-gray-600 leading-relaxed">{detailTarget.description}</p>
            <div className="grid grid-cols-2 gap-2.5 bg-gray-50 p-3 rounded-xl border border-gray-100">
              <div>
                <span className="text-gray-400 block text-[10px] uppercase font-bold">Slug URL</span>
                <span className="font-mono font-semibold text-gray-900">/{detailTarget.slug}</span>
              </div>
              <div>
                <span className="text-gray-400 block text-[10px] uppercase font-bold">City</span>
                <span className="font-semibold text-gray-900">{detailTarget.city}</span>
              </div>
              <div>
                <span className="text-gray-400 block text-[10px] uppercase font-bold">Mobile</span>
                <span className="font-semibold text-gray-900">
                  {detailTarget.countryCode} {detailTarget.mobileNumber}
                </span>
              </div>
              <div>
                <span className="text-gray-400 block text-[10px] uppercase font-bold">Plan</span>
                <span className="font-semibold text-orange-600">
                  {detailTarget.plan?.name || "Free Plan"}
                </span>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Link
                href={`${slugController.getBusinessUrl(detailTarget.slug)}?preview=true`}
                target="_blank"
                rel="opener"
                className="px-4 py-2 rounded-lg bg-[#FF6E04] text-white font-bold"
              >
                Preview Listing
              </Link>
            </div>
          </div>
        )}
      </Modal>

      {/* Upgrade Plan Modal */}
      <UpgradePlanModal
        isOpen={Boolean(upgradeTarget)}
        onClose={() => setUpgradeTarget(null)}
        listingTitle={upgradeTarget?.businessName}
      />

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteListing(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
        title="Delete Business Listing?"
        message={`Are you sure you want to delete "${deleteTarget?.businessName}" (/ ${deleteTarget?.slug})?`}
        confirmText="Delete Permanently"
        danger
      />

      {!onOpenPostAds && (
        <PostAdsModal
          isOpen={localPostOpen}
          onClose={() => setLocalPostOpen(false)}
          initialModule="business"
        />
      )}
    </>
  );
}
