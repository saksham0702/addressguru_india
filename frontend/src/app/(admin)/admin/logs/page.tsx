"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Search, X, Clock, Monitor, Smartphone, Globe, Cpu, RefreshCw } from "lucide-react";
import { ActivityLogRecord } from "@/types";
import { useAdminContext } from "@/components/admin/AdminContext";

const MODULES: Record<string, { label: string; cls: string }> = {
  businesses: { label: "Business", cls: "bg-orange-100 text-orange-800 ring-orange-200" },
  jobs: { label: "Jobs", cls: "bg-stone-200 text-stone-700 ring-stone-300" },
  properties: { label: "Property", cls: "bg-amber-100 text-amber-800 ring-amber-200" },
  marketplace: { label: "Marketplace", cls: "bg-orange-100 text-orange-800 ring-orange-200" },
  payments: { label: "Payment", cls: "bg-stone-200 text-stone-700 ring-stone-300" },
  users: { label: "Users", cls: "bg-amber-100 text-amber-800 ring-amber-200" },
  auth: { label: "Auth", cls: "bg-blue-100 text-blue-800 ring-blue-200" },
  locations: { label: "Cities & States", cls: "bg-stone-200 text-stone-700 ring-stone-300" },
  categories: { label: "Categories", cls: "bg-stone-200 text-stone-700 ring-stone-300" },
  "additional-fields": { label: "Form Fields", cls: "bg-amber-100 text-amber-800 ring-amber-200" },
  blogs: { label: "Blogs", cls: "bg-orange-100 text-orange-800 ring-orange-200" },
  plans: { label: "Plans", cls: "bg-amber-100 text-amber-800 ring-amber-200" },
  features: { label: "Features", cls: "bg-stone-200 text-stone-700 ring-stone-300" },
  claims: { label: "Claims", cls: "bg-stone-200 text-stone-700 ring-stone-300" },
  enquiries: { label: "Enquiries", cls: "bg-orange-100 text-orange-800 ring-orange-200" },
  reviews: { label: "Reviews", cls: "bg-stone-200 text-stone-700 ring-stone-300" },
};

const METHOD_CLS: Record<string, string> = {
  GET: "bg-stone-100 text-stone-700",
  POST: "bg-orange-100 text-orange-800",
  PUT: "bg-amber-100 text-amber-800",
  PATCH: "bg-stone-200 text-stone-700",
  DELETE: "bg-orange-600 text-white",
};

export default function AdminLogsPage() {
  const { logs, refreshLogs } = useAdminContext();
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 25;

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshLogs();
    setRefreshing(false);
  };
  const [search, setSearch] = useState("");
  const [method, setMethod] = useState("");
  const [status, setStatus] = useState("");
  const [moduleFilter, setModuleFilter] = useState("");
  const [selectedLog, setSelectedLog] = useState<ActivityLogRecord | null>(null);

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((l) => {
      if (method && l.method !== method) return false;
      if (status && String(l.statusCode) !== status) return false;
      if (moduleFilter && l.module !== moduleFilter) return false;
      if (q) {
        return (
          l.endpoint.toLowerCase().includes(q) ||
          l.userName.toLowerCase().includes(q) ||
          l.ip.includes(q) ||
          l.summary.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [logs, method, status, moduleFilter, search]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-stone-900">System Activity &amp; Audit Logs</h1>
          <p className="text-xs text-stone-500">
            Trace API requests, moderation mutations, webhooks &amp; client metadata
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl bg-white border border-stone-200 text-stone-700 hover:bg-stone-50 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} /> Refresh
          </button>
          <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-white border border-stone-200 text-stone-700 w-fit">
            {filteredLogs.length} Events Logged
          </span>
        </div>
      </div>

      {/* Filters Row matching AE logs/index.js */}
      <div className="bg-white rounded-xl border border-stone-200 p-4 flex flex-wrap gap-3 items-center shadow-2xs">
        <div className="relative flex-1 min-w-[220px]">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search endpoint, actor, IP..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-stone-200 focus:outline-none focus:border-orange-500"
          />
        </div>

        <select
          value={moduleFilter}
          onChange={(e) => setModuleFilter(e.target.value)}
          className="border border-stone-200 rounded-lg px-3 py-2 text-xs font-semibold bg-white"
        >
          <option value="">All Modules</option>
          {Object.entries(MODULES).map(([k, v]) => (
            <option key={k} value={k}>{v.label}</option>
          ))}
        </select>

        <select
          value={method}
          onChange={(e) => setMethod(e.target.value)}
          className="border border-stone-200 rounded-lg px-3 py-2 text-xs font-semibold bg-white"
        >
          <option value="">All Methods</option>
          {["GET", "POST", "PUT", "PATCH", "DELETE"].map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="border border-stone-200 rounded-lg px-3 py-2 text-xs font-semibold bg-white"
        >
          <option value="">All Status</option>
          {["200", "201", "400", "401", "403", "404", "500"].map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {/* Table matching AE stone palette */}
      <div className="bg-white overflow-x-auto rounded-xl border border-stone-200 shadow-2xs">
        <table className="w-full text-xs border-collapse min-w-[900px]">
          <thead>
            <tr className="bg-stone-100 border-b border-stone-200 text-stone-600 font-bold">
              <th className="text-left px-4 py-3">Time</th>
              <th className="text-left px-4 py-3">Module</th>
              <th className="text-left px-4 py-3">Method</th>
              <th className="text-left px-4 py-3">Endpoint</th>
              <th className="text-left px-4 py-3">Status</th>
              <th className="text-left px-4 py-3">User</th>
              <th className="text-left px-4 py-3">Client</th>
              <th className="text-left px-4 py-3">IP</th>
            </tr>
          </thead>
          <tbody>
            {filteredLogs.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-12 text-center text-xs text-stone-400">
                  No activity logs recorded yet. Perform any login, create, update, or delete action to see live audit events.
                </td>
              </tr>
            ) : (
              filteredLogs.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((log) => {
                const modMeta = MODULES[log.module] || {
                  label: log.module,
                  cls: "bg-stone-100 text-stone-600 ring-stone-200",
                };
              const statusTone =
                log.statusCode >= 500
                  ? "bg-red-600"
                  : log.statusCode >= 400
                  ? "bg-amber-500"
                  : "bg-orange-600";

              return (
                <tr
                  key={log.id}
                  onClick={() => setSelectedLog(log)}
                  className="border-t border-stone-100 hover:bg-orange-50/60 cursor-pointer transition-colors"
                >
                  <td className="px-4 py-3 text-stone-700 whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-semibold ring-1 ring-inset ${modMeta.cls}`}
                    >
                      {modMeta.label}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded text-[11px] font-bold tracking-wide ${
                        METHOD_CLS[log.method] || "bg-stone-100 text-stone-700"
                      }`}
                    >
                      {log.method}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-stone-900 max-w-[260px] truncate">
                    {log.endpoint}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center justify-center min-w-[2.8rem] px-2 py-0.5 rounded-md text-[11px] font-bold text-white ${statusTone}`}
                    >
                      {log.statusCode}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-semibold text-stone-900">{log.userName}</span>
                    <span className="text-[10px] text-stone-400 block">{log.userRole}</span>
                  </td>
                  <td className="px-4 py-3 text-stone-600">{log.client}</td>
                  <td className="px-4 py-3 font-mono text-stone-500">{log.ip}</td>
                </tr>
              );
            }))}
          </tbody>
        </table>
      </div>

      {filteredLogs.length > PAGE_SIZE && (
        <div className="bg-white rounded-xl border border-stone-200 px-4 py-3 flex items-center justify-between text-xs text-stone-600">
          <span>
            Showing {(page - 1) * PAGE_SIZE + 1} to {Math.min(page * PAGE_SIZE, filteredLogs.length)} of {filteredLogs.length} logs
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1 rounded border border-stone-300 bg-white disabled:opacity-40 cursor-pointer"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page * PAGE_SIZE >= filteredLogs.length}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1 rounded border border-stone-300 bg-white disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Inspection Slide-Over Drawer */}
      {selectedLog && (
        <div
          className="fixed inset-0 z-50 bg-black/30 flex justify-end"
          onClick={() => setSelectedLog(null)}
        >
          <div
            className="w-full max-w-md bg-white h-full shadow-2xl border-l border-stone-200 p-6 space-y-4 overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <h3 className="text-sm font-bold text-stone-900">Audit Event Details</h3>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="p-1.5 rounded-lg hover:bg-stone-100 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 font-mono break-all">
                <strong>{selectedLog.method}</strong> {selectedLog.endpoint}
              </div>
              <p className="text-stone-700 font-medium">{selectedLog.summary}</p>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 rounded-xl border border-stone-200">
                  <p className="text-[10px] text-stone-400 uppercase font-bold flex items-center gap-1">
                    <Clock size={11} /> Latency
                  </p>
                  <p className="font-bold text-stone-900 mt-0.5">{selectedLog.durationMs} ms</p>
                </div>
                <div className="p-3 rounded-xl border border-stone-200">
                  <p className="text-[10px] text-stone-400 uppercase font-bold flex items-center gap-1">
                    {selectedLog.client === "Mobile" ? <Smartphone size={11} /> : <Monitor size={11} />}
                    Client
                  </p>
                  <p className="font-bold text-stone-900 mt-0.5">{selectedLog.client}</p>
                </div>
                <div className="p-3 rounded-xl border border-stone-200">
                  <p className="text-[10px] text-stone-400 uppercase font-bold flex items-center gap-1">
                    <Globe size={11} /> Remote IP
                  </p>
                  <p className="font-mono font-bold text-stone-900 mt-0.5">{selectedLog.ip}</p>
                </div>
                <div className="p-3 rounded-xl border border-stone-200">
                  <p className="text-[10px] text-stone-400 uppercase font-bold flex items-center gap-1">
                    <Cpu size={11} /> Actor
                  </p>
                  <p className="font-bold text-stone-900 mt-0.5">
                    {selectedLog.userName} ({selectedLog.userRole})
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
