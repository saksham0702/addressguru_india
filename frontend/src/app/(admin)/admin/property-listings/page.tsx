"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Building2,
  CheckCircle2,
  XCircle,
  Clock,
  PhoneCall,
  Mail,
  MapPin,
  ExternalLink,
  MessageCircle,
  Trash2,
  RotateCcw,
  RotateCw,
  Pencil,
} from "lucide-react";
import { useAuth } from "@/providers/AuthProvider";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { useToast } from "@/providers/ToastProvider";
import { propertyService } from "@/services/property.service";
import { resolveMediaUrl } from "@/config/env";
import { FollowUpEntry, PropertyListing } from "@/types";
import { fmtDate, formatCurrency } from "@/utils/formatters";
import { ConfirmModal } from "@/components/common/Modals";
import { AdminFollowUpModal } from "@/components/admin/AdminFollowUpModal";
import { AdminRejectModal } from "@/components/admin/AdminRejectModal";
import WhatsappMessageModal, {
  WhatsappMessageConfirmPayload,
} from "@/components/admin/WhatsappMessageModal";
import {
  AdminPaginationBar,
  TD,
  TH_Cell,
  TableCheckbox,
  getRoleBadge,
} from "@/components/admin/AdminTablePrimitives";

export default function AdminPropertyListingsPage() {
  const { authReady } = useAuth();
  const { updatePropertyStatus, deleteProperty } = useClassifieds();
  const { showToast } = useToast();
  const [serverProperties, setServerProperties] = useState<PropertyListing[]>([]);
  const [serverTotal, setServerTotal] = useState(0);
  const [serverTotalPages, setServerTotalPages] = useState(1);
  const [serverCounts, setServerCounts] = useState({
    all: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    incomplete: 0,
    deleted: 0,
    today: 0,
  });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [viewType, setViewType] = useState<"all" | "incomplete" | "deleted">("all");
  const [dateFilter, setDateFilter] = useState<"all" | "today">("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [perPage, setPerPage] = useState(25);
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [localMeta, setLocalMeta] = useState<
    Record<string, { isSold?: boolean; rejectionReason?: string; followUps?: FollowUpEntry[] }>
  >({});

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  const fetchAdminProperties = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await propertyService.getAdminProperties({
        page,
        limit: perPage,
        viewType,
        dateFilter: dateFilter === "today" ? "today" : undefined,
        status: statusFilter === "all" ? "ALL" : statusFilter.toUpperCase(),
        search: debouncedSearch || undefined,
      });
      setServerProperties(Array.isArray(res?.properties) ? res.properties : []);
      setServerTotal(Number(res?.total ?? 0));
      setServerTotalPages(Math.max(1, Number(res?.totalPages ?? 1)));
      setServerCounts({
        all: Number(res?.totalAll ?? res?.total ?? 0),
        pending: Number(res?.statusCounts?.pending ?? 0),
        approved: Number(res?.statusCounts?.approved ?? 0),
        rejected: Number(res?.statusCounts?.rejected ?? 0),
        incomplete: Number(res?.incompleteCount ?? 0),
        deleted: Number(res?.deletedCount ?? 0),
        today: Number(res?.todayCount ?? 0),
      });
    } catch (err: any) {
      const msg = err?.message || "Failed to load admin property listings";
      setLoadError(msg);
      showToast(msg, "error");
    } finally {
      setLoading(false);
    }
  }, [page, perPage, viewType, dateFilter, statusFilter, debouncedSearch, showToast]);

  useEffect(() => {
    if (!authReady) return;
    fetchAdminProperties();
  }, [authReady, fetchAdminProperties]);

  const [followUpTarget, setFollowUpTarget] = useState<PropertyListing | null>(null);
  const [rejectTarget, setRejectTarget] = useState<PropertyListing | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PropertyListing | null>(null);
  const [waState, setWaState] = useState<{
    prop: PropertyListing;
    actionType: "approved" | "rejected" | "pitch_plans";
    pendingReason?: string;
  } | null>(null);

  const counts = serverCounts;

  const filtered = useMemo(() => {
    if (roleFilter === "all") return serverProperties;
    return serverProperties.filter((p) => {
      const rawRoles = Array.isArray((p.createdBy as any)?.roles)
        ? (p.createdBy as any).roles.map((r: string) => String(r).toLowerCase())
        : [(p.createdBy?.role || "user").toLowerCase()];
      return rawRoles.includes(roleFilter);
    });
  }, [serverProperties, roleFilter]);

  const totalPages = serverTotalPages;
  const safePage = Math.min(page, totalPages);
  const paginated = filtered;

  const handleWaConfirm = async (payload: WhatsappMessageConfirmPayload) => {
    if (!waState) return;
    const { prop, actionType, pendingReason } = waState;
    if (actionType === "approved") {
      await updatePropertyStatus(prop.id, "approved");
      await fetchAdminProperties();
    } else if (actionType === "rejected") {
      await updatePropertyStatus(prop.id, "rejected", pendingReason);
      setLocalMeta((prev) => ({
        ...prev,
        [prop.id]: { ...prev[prop.id], rejectionReason: pendingReason },
      }));
      await fetchAdminProperties();
    }
    const ch = [payload.sendWhatsapp ? "WhatsApp" : null, payload.sendEmail ? "Email" : null]
      .filter(Boolean)
      .join(" & ");
    showToast(
      actionType === "pitch_plans"
        ? `Property WhatsApp message sent via ${ch || "log"}`
        : `Property ${actionType}${ch ? ` & notified via ${ch}` : ""}`
    );
    setWaState(null);
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { label: "Total Properties", val: counts.all, icon: Building2, cls: "bg-orange-50 text-orange-600" },
          { label: "Pending Review", val: counts.pending, icon: Clock, cls: "bg-amber-50 text-amber-600" },
          { label: "Approved & Live", val: counts.approved, icon: CheckCircle2, cls: "bg-emerald-50 text-emerald-600" },
          { label: "Rejected", val: counts.rejected, icon: XCircle, cls: "bg-red-50 text-red-600" },
        ].map((s) => {
          const Icon = s.icon;
          return (
            <div
              key={s.label}
              className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3.5 shadow-2xs"
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${s.cls}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-slate-500">{s.label}</p>
                <p className="text-xl font-black text-slate-900">{s.val}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-4 lg:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-lg font-extrabold text-slate-900">Property Listings</h1>
            <span className="px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-700 border border-orange-200 text-xs font-bold">
              {serverTotal} Properties
            </span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs">
              {(
                [
                  { key: "all", label: `All (${counts.all})` },
                  { key: "incomplete", label: `Incomplete (${counts.incomplete})` },
                  { key: "deleted", label: `Deleted (${counts.deleted})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setViewType(tab.key);
                    setPage(1);
                  }}
                  className={`px-3 py-1 rounded-lg font-bold transition cursor-pointer ${
                    viewType === tab.key
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                setDateFilter((prev) => (prev === "today" ? "all" : "today"));
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition cursor-pointer ${
                dateFilter === "today"
                  ? "bg-orange-500 border-orange-500 text-white shadow-xs"
                  : "bg-orange-50 border-orange-200 text-orange-700 hover:bg-orange-100"
              }`}
            >
              Today ({counts.today})
            </button>
            <button
              type="button"
              onClick={() => {
                fetchAdminProperties();
                showToast("Properties queue refreshed");
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-600 cursor-pointer w-fit"
            >
              <RotateCw className="w-3.5 h-3.5" /> Refresh
            </button>
          </div>
        </div>

        <div className="bg-slate-50/80 border border-slate-200 rounded-xl p-3.5 space-y-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mr-1">
              Role:
            </span>
            {["all", "user", "agent", "editor", "admin"].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`px-2.5 py-1 rounded-lg font-bold capitalize border cursor-pointer ${
                  roleFilter === r
                    ? "bg-slate-800 border-slate-800 text-white"
                    : "bg-white border-slate-200 text-slate-600"
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <div className="pt-2.5 border-t border-slate-200/80 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { key: "all", label: `All (${counts.all})`, cls: "bg-slate-800 border-slate-800 text-white" },
                { key: "pending", label: `Pending (${counts.pending})`, cls: "bg-amber-500 border-amber-500 text-white" },
                { key: "approved", label: `Approved (${counts.approved})`, cls: "bg-emerald-600 border-emerald-600 text-white" },
                { key: "rejected", label: `Rejected (${counts.rejected})`, cls: "bg-red-600 border-red-600 text-white" },
              ].map((st) => (
                <button
                  key={st.key}
                  type="button"
                  onClick={() => {
                    setStatusFilter(st.key);
                    setPage(1);
                  }}
                  className={`px-3 py-1 rounded-lg font-bold border cursor-pointer ${
                    statusFilter === st.key
                      ? st.cls
                      : "bg-white border-slate-200 text-slate-700"
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <select
                value={perPage}
                onChange={(e) => {
                  setPerPage(Number(e.target.value));
                  setPage(1);
                }}
                className="px-2 py-1 rounded-lg border border-slate-300 bg-white font-bold"
              >
                {[10, 25, 50].map((n) => (
                  <option key={n} value={n}>{n} / page</option>
                ))}
              </select>
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search title, locality, city..."
                className="w-60 px-3 py-1.5 rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 overflow-hidden bg-white">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse min-w-[1050px]">
              <thead>
                <tr>
                  <TH_Cell className="w-10 text-center">
                    <TableCheckbox
                      checked={paginated.length > 0 && paginated.every((p) => selectedIds.includes(p.id))}
                      onClick={() =>
                        setSelectedIds(
                          selectedIds.length === paginated.length ? [] : paginated.map((p) => p.id)
                        )
                      }
                    />
                  </TH_Cell>
                  <TH_Cell className="w-24">Photo</TH_Cell>
                  <TH_Cell>Property Title &amp; Price</TH_Cell>
                  <TH_Cell>Specs &amp; Type</TH_Cell>
                  <TH_Cell>Location</TH_Cell>
                  <TH_Cell>Follow Up</TH_Cell>
                  <TH_Cell>User &amp; Status</TH_Cell>
                  <TH_Cell className="w-40">Action</TH_Cell>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <TD colSpan={8} className="py-12 text-center text-slate-400">
                      Loading property listings...
                    </TD>
                  </tr>
                ) : loadError ? (
                  <tr>
                    <TD colSpan={8} className="py-12 text-center text-red-500">
                      {loadError}
                    </TD>
                  </tr>
                ) : paginated.length === 0 ? (
                  <tr>
                    <TD colSpan={8} className="py-12 text-center text-slate-400">
                      No properties found.
                    </TD>
                  </tr>
                ) : (
                  paginated.map((prop, idx) => {
                    const meta = localMeta[prop.id];
                    const isSold = meta?.isSold ?? prop.isSold;
                    const roleBadge = getRoleBadge(prop.createdBy?.role || "agent");
                    const fupCount = (meta?.followUps || prop.followUps || []).length;

                    return (
                      <tr key={prop.id} className="hover:bg-orange-50/20">
                        <TD vAlign="top" className="text-center">
                          <TableCheckbox
                            checked={selectedIds.includes(prop.id)}
                            onClick={() =>
                              setSelectedIds((prev) =>
                                prev.includes(prop.id)
                                  ? prev.filter((x) => x !== prop.id)
                                  : [...prev, prop.id]
                              )
                            }
                          />
                        </TD>

                        <TD vAlign="top">
                          <div className="w-20 h-16 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 relative">
                            <img
                              src={resolveMediaUrl(prop.images?.[0], "/assets/navLogo.png")}
                              alt={prop.title}
                              className="w-full h-full object-cover"
                            />
                            {isSold && (
                              <span className="absolute inset-0 bg-black/55 flex items-center justify-center text-white text-[10px] font-black uppercase">
                                SOLD / LET
                              </span>
                            )}
                          </div>
                        </TD>

                        <TD vAlign="top">
                          <div className="space-y-1">
                            <span className="text-[10px] font-mono text-slate-400 mr-1">
                              ({String((safePage - 1) * perPage + idx + 1).padStart(2, "0")})
                            </span>
                            <Link
                              href={
                                prop.status === "approved"
                                  ? `/properties/${prop.slug}`
                                  : `/properties/${prop.slug}?preview=true`
                              }
                              target="_blank"
                              className="font-extrabold text-slate-900 hover:text-[#FF6E04] inline-flex items-center gap-1"
                            >
                              <span>{prop.title}</span>
                              <ExternalLink size={11} />
                            </Link>
                            <div className="flex items-center gap-2 pt-0.5 flex-wrap">
                              <span className="text-sm font-black text-emerald-700">
                                {(prop as any).priceType === "free"
                                  ? "Free"
                                  : (prop as any).priceType === "contact" || (prop as any).priceType === "contact_for_price"
                                    ? "Contact for Price"
                                    : `${formatCurrency(prop.price)}${
                                        prop.pricePeriod &&
                                        !["total", "one-time"].includes(String(prop.pricePeriod).toLowerCase())
                                          ? ` / ${prop.pricePeriod}`
                                          : ""
                                      }`}
                              </span>
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    await propertyService.updateProperty(prop.slug || prop.id, {
                                      isSold: !isSold,
                                    });
                                    showToast(isSold ? "Marked Available" : "Marked Sold / Leased");
                                    await fetchAdminProperties();
                                  } catch (err: any) {
                                    showToast(err?.message || "Failed to update sold status", "error");
                                  }
                                }}
                                className="px-2 py-0.5 rounded border border-slate-200 bg-slate-50 text-[10px] font-bold cursor-pointer"
                              >
                                {isSold ? "Unmark" : "Mark Sold"}
                              </button>
                            </div>
                            <p className="text-[10px] text-slate-400">
                              Created: {fmtDate(prop.createdAt)} · Views: {prop.views}
                            </p>
                          </div>
                        </TD>

                        <TD vAlign="top">
                          <span className="inline-block px-2 py-0.5 rounded bg-orange-50 text-orange-700 border border-orange-200 text-[10px] font-bold">
                            {prop.listingType}
                          </span>
                          <span className="ml-1 inline-block px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-semibold">
                            {prop.category}
                          </span>
                          <p className="text-[11px] text-slate-700 mt-1.5 font-medium">
                            {prop.bedrooms ? `${prop.bedrooms} BHK · ` : ""}
                            {prop.areaSqFt} {(prop as any).areaUnit || "Sq. Ft."}
                            {prop.furnishing ? ` · ${prop.furnishing}` : ""}
                          </p>
                        </TD>

                        <TD vAlign="top">
                          <p className="font-bold text-slate-800 flex items-center gap-1">
                            <MapPin size={12} className="text-orange-500" />
                            {prop.city}
                          </p>
                          <p className="text-[11px] text-slate-500 pl-4">{prop.locality}</p>
                        </TD>

                        <TD vAlign="top">
                          <button
                            type="button"
                            onClick={() => setFollowUpTarget(prop)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-orange-50 border border-orange-200 text-orange-700 font-bold hover:bg-orange-100 cursor-pointer"
                          >
                            <PhoneCall size={11} />
                            <span>Follow Up</span>
                            {fupCount > 0 && (
                              <span className="px-1.5 rounded-full bg-orange-500 text-white text-[10px]">
                                {fupCount}
                              </span>
                            )}
                          </button>
                        </TD>

                        <TD vAlign="top">
                          <div className="space-y-1 text-[11px]">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-slate-800">{prop.contactName}</span>
                              <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${roleBadge.cls}`}>
                                {roleBadge.name}
                              </span>
                            </div>
                            <p className="text-emerald-700 font-semibold flex items-center gap-1">
                              <PhoneCall size={10} /> {prop.countryCode} {prop.phone}
                            </p>
                            <p className="text-slate-500 flex items-center gap-1 truncate max-w-[160px]">
                              <Mail size={10} /> {prop.email}
                            </p>
                            <span
                              className={`inline-block font-extrabold uppercase text-[10px] ${
                                prop.status === "approved"
                                  ? "text-emerald-600"
                                  : prop.status === "rejected"
                                  ? "text-red-600"
                                  : "text-amber-600"
                              }`}
                            >
                              {prop.status}
                            </span>
                            {meta?.rejectionReason && prop.status === "rejected" && (
                              <p className="text-[10px] text-red-500 line-clamp-2">
                                {meta.rejectionReason}
                              </p>
                            )}
                          </div>
                        </TD>

                        <TD vAlign="top">
                          <div className="flex flex-col gap-1.5">
                            {prop.status === "pending" && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setWaState({ prop, actionType: "approved" })}
                                  className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                                >
                                  <CheckCircle2 size={12} /> Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setRejectTarget(prop)}
                                  className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 cursor-pointer"
                                >
                                  <XCircle size={12} /> Reject
                                </button>
                              </>
                            )}
                            {prop.status === "approved" && (
                              <button
                                type="button"
                                onClick={async () => {
                                  await updatePropertyStatus(prop.id, "pending");
                                  await fetchAdminProperties();
                                  showToast("Moved back to Pending", "info");
                                }}
                                className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 cursor-pointer"
                              >
                                <RotateCcw size={12} /> Unapprove
                              </button>
                            )}
                            {prop.status === "rejected" && (
                              <button
                                type="button"
                                onClick={() => setWaState({ prop, actionType: "approved" })}
                                className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                              >
                                <CheckCircle2 size={12} /> Approve
                              </button>
                            )}

                            <Link
                              href={`/dashboard/properties-listing?slug=${encodeURIComponent(prop.slug)}`}
                              className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100"
                            >
                              <Pencil size={12} /> Edit
                            </Link>

                            <button
                              type="button"
                              onClick={() => setWaState({ prop, actionType: "pitch_plans" })}
                              className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-emerald-300 bg-white text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                            >
                              <MessageCircle size={12} /> WhatsApp
                            </button>

                            <button
                              type="button"
                              onClick={() => setDeleteTarget(prop)}
                              className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 cursor-pointer"
                            >
                              <Trash2 size={12} /> Delete
                            </button>
                          </div>
                        </TD>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        <AdminPaginationBar
          page={safePage}
          totalPages={totalPages}
          totalItems={serverTotal}
          entriesPerPage={perPage}
          onPageChange={setPage}
        />
      </div>

      <AdminFollowUpModal
        isOpen={Boolean(followUpTarget)}
        onClose={() => setFollowUpTarget(null)}
        entityTitle={followUpTarget?.title}
        entitySubtitle={
          followUpTarget
            ? `${followUpTarget.contactName} · ${followUpTarget.countryCode} ${followUpTarget.phone} · ${followUpTarget.city}`
            : ""
        }
        customFollowUps={
          followUpTarget
            ? localMeta[followUpTarget.id]?.followUps || followUpTarget.followUps || []
            : []
        }
        onCustomSubmit={async (entry) => {
          if (!followUpTarget) return;
          const nextEntry: FollowUpEntry = {
            ...entry,
            id: `fup-${Date.now()}`,
            createdAt: new Date().toISOString(),
          };
          setLocalMeta((prev) => ({
            ...prev,
            [followUpTarget.id]: {
              ...prev[followUpTarget.id],
              followUps: [
                nextEntry,
                ...(prev[followUpTarget.id]?.followUps || followUpTarget.followUps || []),
              ],
            },
          }));
          showToast("Property follow-up logged");
        }}
      />

      <AdminRejectModal
        isOpen={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title={rejectTarget?.title || ""}
        onNextNotify={(reason) => {
          if (!rejectTarget) return;
          setWaState({ prop: rejectTarget, actionType: "rejected", pendingReason: reason });
        }}
      />

      {waState && (
        <WhatsappMessageModal
          isOpen={Boolean(waState)}
          onClose={() => setWaState(null)}
          actionType={waState.actionType}
          module="property"
          data={{
            id: waState.prop.id,
            title: waState.prop.title,
            businessName: waState.prop.title,
            name: waState.prop.contactName,
            email: waState.prop.email,
            phone: waState.prop.phone,
            countryCode: waState.prop.countryCode || "+91",
            slug: waState.prop.slug,
            rejectionReason: waState.pendingReason,
          }}
          onConfirm={handleWaConfirm}
        />
      )}

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Property Listing?"
        message={`Permanently remove "${deleteTarget?.title}"?`}
        confirmText="Delete Property"
        danger
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteProperty(deleteTarget.id);
          await fetchAdminProperties();
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
