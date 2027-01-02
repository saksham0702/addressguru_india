"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  Search,
  Shield,
  Ban,
  CheckCircle2,
  Plus,
  Pencil,
  Trash2,
  LogIn,
  Loader2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { User } from "@/types";
import { useAuth } from "@/providers/AuthProvider";
import { useToast } from "@/providers/ToastProvider";
import { apiClient } from "@/lib/http/apiClient";
import { fmtDate } from "@/utils/formatters";
import { ConfirmModal } from "@/components/common/Modals";
import { getRoleBadge } from "@/components/admin/AdminTablePrimitives";
import { catalogService } from "@/services/catalog.service";

type UserWithStats = User & {
  businessCount?: number;
  propertyCount?: number;
  marketplaceCount?: number;
  jobsCount?: number;
  leadsCount?: number;
};

export default function AdminUsersPage() {
  const { authReady } = useAuth();
  const { showToast } = useToast();

  const [users, setUsers] = useState<UserWithStats[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(50);
  const [loading, setLoading] = useState(true);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [hasListingsOnly, setHasListingsOnly] = useState(false);
  const [sortOrder, setSortOrder] = useState<"listings" | "newest" | "oldest">("listings");
  const [impersonatingId, setImpersonatingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UserWithStats | null>(null);

  // Debounce search across 35,635 DB users
  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1);
      setSearch(searchInput.trim());
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  const loadUsers = useCallback(async () => {
    if (!apiClient.hasAuthToken()) return;
    setLoading(true);
    try {
      const res = await catalogService.getUsersPaginated({
        page,
        limit,
        search: search || undefined,
        role: roleFilter,
        status: statusFilter,
        sort: sortOrder,
        hasListings: hasListingsOnly,
      });
      setUsers(res.users as UserWithStats[]);
      setTotal(res.total);
      setTotalPages(Math.max(1, res.totalPages));
    } catch (err: any) {
      if (err?.status === 401) return;
      showToast(err instanceof Error ? err.message : "Failed to load users", "error");
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, [page, limit, search, roleFilter, statusFilter, sortOrder, hasListingsOnly, showToast]);

  useEffect(() => {
    if (!authReady || !apiClient.hasAuthToken()) return;
    loadUsers();
  }, [authReady, loadUsers]);

  const toggleStatus = async (u: UserWithStats) => {
    const next = u.status === "suspended" ? "active" : "suspended";
    try {
      await catalogService.updateUser(u.id, { status: next } as Partial<User>);
      setUsers((prev) => prev.map((x) => (x.id === u.id ? { ...x, status: next } : x)));
      showToast(`${u.name} marked ${next}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update status", "error");
    }
  };

  const handleOpenUserDashboard = async (u: UserWithStats) => {
    setImpersonatingId(u.id);
    try {
      const res = await catalogService.impersonateUser(u.id);
      if (!res?.authToken) {
        showToast("Failed to start user session", "error");
        return;
      }
      const url = `/dashboard?impersonate=${encodeURIComponent(res.authToken)}`;
      window.open(url, "_blank", "noopener,noreferrer");
      showToast(`Opened ${u.name}'s dashboard in a new tab (admin session kept intact)`, "info");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Impersonation failed", "error");
    } finally {
      setImpersonatingId(null);
    }
  };

  const startIdx = total === 0 ? 0 : (page - 1) * limit + 1;
  const endIdx = Math.min(page * limit, total);
  const windowStart = Math.max(1, Math.min(totalPages - 6, page - 3));
  const pageButtons = Array.from(
    { length: Math.min(7, totalPages) },
    (_, i) => windowStart + i
  ).filter((p) => p >= 1 && p <= totalPages);

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-2xs overflow-hidden">
      {/* Header matching AE users/index.js */}
      <div className="px-5 py-4 border-b border-gray-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 text-white flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-gray-900">
              Registered Users &amp; Staff ({total.toLocaleString("en-IN")})
            </h1>
            <p className="text-xs text-gray-500">
              Server-paginated CRUD across all users · click Login to open that user&apos;s own dashboard in a new tab
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name, email, phone..."
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-gray-300 bg-gray-50 focus:outline-none focus:border-[#FF6E04]"
            />
          </div>

          <Link
            href="/admin/users/create"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" /> Create User
          </Link>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="px-5 py-3 bg-slate-50 border-b border-gray-200 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          {/* Status Filter Group */}
          <div className="inline-flex bg-white border border-gray-200 rounded-lg p-0.5">
            {(
              [
                { key: "all", label: "All" },
                { key: "active", label: "Active" },
                { key: "suspended", label: "Suspended" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => {
                  setStatusFilter(opt.key);
                  setPage(1);
                }}
                className={`px-2.5 py-1 rounded-md font-bold cursor-pointer ${
                  statusFilter === opt.key
                    ? opt.key === "active"
                      ? "bg-emerald-600 text-white"
                      : opt.key === "suspended"
                        ? "bg-red-600 text-white"
                        : "bg-slate-800 text-white"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Role Tabs */}
          <div className="flex flex-wrap gap-1">
            {["all", "admin", "editor", "agent", "user"].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => {
                  setRoleFilter(r);
                  setPage(1);
                }}
                className={`px-2.5 py-1 rounded-lg font-bold capitalize border cursor-pointer ${
                  roleFilter === r
                    ? "bg-orange-500 border-orange-500 text-white"
                    : "bg-white border-gray-200 text-gray-600"
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-1.5 font-semibold text-gray-700 cursor-pointer bg-white border border-gray-200 px-2.5 py-1 rounded-lg">
            <input
              type="checkbox"
              checked={hasListingsOnly}
              onChange={(e) => {
                setHasListingsOnly(e.target.checked);
                setPage(1);
              }}
              className="accent-[#FF6E04] cursor-pointer"
            />
            Has Listings Only
          </label>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={limit}
            onChange={(e) => {
              setLimit(Number(e.target.value));
              setPage(1);
            }}
            className="px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white font-semibold"
          >
            <option value={20}>20 / page</option>
            <option value={50}>50 / page</option>
            <option value={100}>100 / page</option>
          </select>
          <select
            value={sortOrder}
            onChange={(e) => {
              setSortOrder(e.target.value as "listings" | "newest" | "oldest");
              setPage(1);
            }}
            className="px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white font-semibold"
          >
            <option value="listings">Sort: Most Listings</option>
            <option value="newest">Sort: Newest First</option>
            <option value="oldest">Sort: Oldest First</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse min-w-[920px]">
          <thead>
            <tr className="bg-slate-50 border-b-2 border-slate-200 text-slate-700 font-bold">
              <th className="py-3 px-4">User</th>
              <th className="py-3 px-4">Role &amp; Access</th>
              <th className="py-3 px-4">Contact &amp; Listings</th>
              <th className="py-3 px-4">Source &amp; Joined</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-gray-400">
                  <Loader2 className="w-5 h-5 animate-spin inline mr-2" />
                  Loading users...
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-gray-400">
                  No users matched your filters.
                </td>
              </tr>
            ) : (
              users.map((u) => {
                const roleBadge = getRoleBadge(u.role);
                const permCount = u.permissions?.length || 0;
                const totalListings = u.listingsCount ?? 0;
                return (
                  <tr key={u.id} className="hover:bg-orange-50/25">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="relative w-9 h-9 rounded-full bg-gradient-to-br from-orange-500 to-amber-500 text-white font-bold text-xs flex items-center justify-center shrink-0">
                          {(u.name || "U")
                            .split(" ")
                            .map((n) => n[0])
                            .join("")
                            .slice(0, 2)
                            .toUpperCase()}
                          <span
                            className={`w-2.5 h-2.5 rounded-full border-2 border-white absolute -bottom-0.5 -right-0.5 ${
                              u.isOnline ? "bg-emerald-500" : "bg-gray-300"
                            }`}
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-gray-900 truncate max-w-[200px]">{u.name}</p>
                          <p className="text-[11px] text-gray-500 truncate max-w-[220px]">{u.email || "—"}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-bold uppercase ${roleBadge.cls}`}
                      >
                        <Shield className="w-3 h-3" /> {u.role}
                      </span>
                      <p className="text-[10px] text-gray-500 mt-1 font-medium">
                        {u.role === "admin" || u.permissions?.includes("all")
                          ? "Full Access (All Modules)"
                          : permCount > 0
                            ? `${permCount} module(s)`
                            : "Partner Scope"}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-gray-800">{u.phone || "—"}</p>
                      <p className="text-[11px] text-gray-500">
                        {u.city || "India"} ·{" "}
                        <span className={totalListings > 0 ? "font-bold text-[#FF6E04]" : ""}>
                          {totalListings} listing(s)
                        </span>
                      </p>
                      {totalListings > 0 && (
                        <p className="text-[10px] text-gray-400">
                          B: {u.businessCount ?? 0} · P: {u.propertyCount ?? 0} · M: {u.marketplaceCount ?? 0} · J: {u.jobsCount ?? 0}
                          {(u.leadsCount ?? 0) > 0 ? ` · Leads: ${u.leadsCount}` : ""}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-[11px] text-gray-500">
                      <p className="font-medium text-gray-700">
                        {u.registrationSource || "Web Direct"}
                      </p>
                      <p>Joined: {fmtDate(u.createdAt)}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          u.status === "suspended"
                            ? "bg-red-100 text-red-700"
                            : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {u.status || "active"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          disabled={impersonatingId === u.id}
                          onClick={() => handleOpenUserDashboard(u)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-[11px] cursor-pointer disabled:opacity-50"
                          title={`Open ${u.name}'s Dashboard (isolated new tab)`}
                        >
                          {impersonatingId === u.id ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <LogIn className="w-3 h-3" />
                          )}
                          Login
                        </button>
                        <Link
                          href={`/admin/users/update/${u.id}`}
                          className="p-1.5 rounded border border-gray-200 text-gray-600 hover:bg-gray-100"
                          title="Edit User & Module Permissions"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => toggleStatus(u)}
                          className={`p-1.5 rounded cursor-pointer ${
                            u.status === "suspended"
                              ? "bg-emerald-600 text-white"
                              : "border border-amber-200 text-amber-700 hover:bg-amber-50"
                          }`}
                          title={u.status === "suspended" ? "Activate" : "Suspend"}
                        >
                          {u.status === "suspended" ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <Ban className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(u)}
                          className="p-1.5 rounded border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                          title="Delete User"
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
      <div className="px-5 py-3.5 bg-slate-50 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <p className="text-gray-600">
          Showing <span className="font-bold text-gray-900">{startIdx.toLocaleString("en-IN")}</span> to{" "}
          <span className="font-bold text-gray-900">{endIdx.toLocaleString("en-IN")}</span> of{" "}
          <span className="font-bold text-gray-900">{total.toLocaleString("en-IN")}</span> users
        </p>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-300 bg-white font-semibold disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" /> Prev
          </button>

          {windowStart > 1 && (
            <>
              <button
                type="button"
                onClick={() => setPage(1)}
                className="w-8 h-8 rounded-lg border border-gray-300 bg-white font-bold text-gray-700 hover:bg-gray-50 cursor-pointer"
              >
                1
              </button>
              <span className="px-1 text-gray-400">…</span>
            </>
          )}

          {pageButtons.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPage(p)}
              className={`w-8 h-8 rounded-lg border font-bold cursor-pointer ${
                page === p
                  ? "bg-orange-500 border-orange-500 text-white"
                  : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
              }`}
            >
              {p}
            </button>
          ))}

          {windowStart + 6 < totalPages && (
            <>
              <span className="px-1 text-gray-400">…</span>
              <button
                type="button"
                onClick={() => setPage(totalPages)}
                className="px-2 h-8 rounded-lg border border-gray-300 bg-white font-bold text-gray-700 hover:bg-gray-50 cursor-pointer"
              >
                {totalPages}
              </button>
            </>
          )}

          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-300 bg-white font-semibold disabled:opacity-40 cursor-pointer"
          >
            Next <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete User?"
        message={`Soft-delete account "${deleteTarget?.name}"?`}
        confirmText="Delete User"
        danger
        onConfirm={async () => {
          if (!deleteTarget) return;
          try {
            await catalogService.deleteUser(deleteTarget.id);
            showToast(`Deleted user ${deleteTarget.name}`, "info");
            loadUsers();
          } catch (err) {
            showToast(err instanceof Error ? err.message : "Failed to delete user", "error");
          } finally {
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
}
