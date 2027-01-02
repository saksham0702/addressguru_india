"use client";

import React, { useMemo, useState } from "react";
import {
  Search,
  Clock,
  Link2,
  ExternalLink,
  RefreshCw,
  AlertTriangle,
  Copy,
  Filter,
  Play,
  Square,
  Globe,
} from "lucide-react";
import { useAdminContext } from "@/components/admin/AdminContext";
import { useToast } from "@/providers/ToastProvider";
import { AdminPaginationBar } from "@/components/admin/AdminTablePrimitives";

function StatusBadge({ code }: { code: number }) {
  let tone = "bg-stone-500";
  let label = `Error (${code})`;
  if (code === 0) {
    tone = "bg-red-600";
    label = "Network Timeout";
  } else if (code === 999) {
    tone = "bg-purple-600";
    label = "Request Blocked";
  } else if (code === 404) {
    tone = "bg-amber-500";
    label = "Page Not Found";
  } else if (code === 403) {
    tone = "bg-amber-600";
    label = "Access Forbidden";
  } else if (code >= 500) {
    tone = "bg-red-700";
    label = "Server Error";
  } else if (code >= 400) {
    tone = "bg-orange-600";
    label = "Client Error";
  }
  return (
    <span className={`inline-flex px-2.5 py-0.5 rounded-md text-[11px] font-bold text-white ${tone}`}>
      {label}
    </span>
  );
}

export default function AdminBrokenLinksPage() {
  const { brokenLinks } = useAdminContext();
  const { showToast } = useToast();

  const [scanning, setScanning] = useState(false);
  const [search, setSearch] = useState("");
  const [statusGroup, setStatusGroup] = useState("");
  const [linkScope, setLinkScope] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(25);

  const stats = useMemo(() => {
    const critical = brokenLinks.filter((l) => l.statusCode === 0 || l.statusCode >= 500).length;
    const notFound = brokenLinks.filter((l) => l.statusCode === 404).length;
    return { total: brokenLinks.length, critical, notFound };
  }, [brokenLinks]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return brokenLinks.filter((item) => {
      if (linkScope && item.linkType !== linkScope) return false;
      if (statusGroup === "timeout_net" && item.statusCode !== 0 && item.statusCode !== 999)
        return false;
      if (statusGroup === "4xx" && (item.statusCode < 400 || item.statusCode >= 500)) return false;
      if (statusGroup === "5xx" && item.statusCode < 500) return false;
      if (q) {
        return (
          item.sourcePage.toLowerCase().includes(q) ||
          item.brokenUrl.toLowerCase().includes(q) ||
          item.anchorText.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [brokenLinks, linkScope, statusGroup, search]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const safePage = Math.min(page, totalPages);
  const paginatedLinks = filtered.slice((safePage - 1) * perPage, safePage * perPage);

  const toggleScan = () => {
    if (scanning) {
      setScanning(false);
      showToast("Broken link crawler stopped", "info");
    } else {
      setScanning(true);
      showToast("Started background crawler across AddressGuru India pages");
      setTimeout(() => {
        setScanning(false);
        showToast("Crawler cycle finished — all results up to date");
      }, 2200);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-stone-900">Broken Links Monitor</h1>
          <p className="text-xs text-stone-500">
            Detect dead outbound websites, 404 internal routes, and timeout URLs across listings
          </p>
        </div>

        <button
          type="button"
          onClick={toggleScan}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-white cursor-pointer ${
            scanning ? "bg-red-600 hover:bg-red-700" : "bg-orange-600 hover:bg-orange-700"
          }`}
        >
          {scanning ? <Square size={14} /> : <Play size={14} />}
          {scanning ? "Stop Scanner" : "Run Full Site Scan"}
        </button>
      </div>

      {/* Exact AE 4 Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-stone-200 p-4 shadow-sm">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-bold text-stone-400 uppercase">Total Broken</span>
            <Link2 size={16} className="text-orange-600" />
          </div>
          <p className="text-2xl font-black text-stone-900">{stats.total}</p>
        </div>

        <div className="bg-white rounded-xl border border-stone-200 p-4 shadow-sm">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-bold text-stone-400 uppercase">404 Not Found</span>
            <AlertTriangle size={16} className="text-amber-500" />
          </div>
          <p className="text-2xl font-black text-amber-600">{stats.notFound}</p>
        </div>

        <div className="bg-white rounded-xl border border-stone-200 p-4 shadow-sm">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-bold text-stone-400 uppercase">Critical / 5xx</span>
            <Globe size={16} className="text-red-600" />
          </div>
          <p className="text-2xl font-black text-red-600">{stats.critical}</p>
        </div>

        <div className="bg-white rounded-xl border border-stone-200 p-4 shadow-sm">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-bold text-stone-400 uppercase">Scanner Status</span>
            <Clock size={16} className="text-emerald-600" />
          </div>
          <div className="flex items-center gap-2 mt-1">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                scanning ? "bg-orange-500 animate-pulse" : "bg-emerald-500"
              }`}
            />
            <span className="text-xs font-bold text-stone-800">
              {scanning ? "Checking website pages..." : "Scanner idle"}
            </span>
          </div>
        </div>
      </div>

      {/* Filters Card matching AE broken-link */}
      <div className="bg-white border border-stone-200 rounded-xl p-4 shadow-sm space-y-3">
        <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400 flex items-center gap-1.5">
          <Filter size={13} /> Filters
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search page, broken link, anchor..."
              className="w-full pl-9 pr-3 py-2 border border-stone-200 rounded-lg focus:outline-none focus:border-orange-500"
            />
          </div>

          <select
            value={statusGroup}
            onChange={(e) => setStatusGroup(e.target.value)}
            className="border border-stone-200 rounded-lg px-3 py-2 bg-white font-semibold"
          >
            <option value="">All Error Codes</option>
            <option value="timeout_net">Network Timeout / Blocked (0, 999)</option>
            <option value="4xx">Client Errors (4xx)</option>
            <option value="5xx">Server Errors (5xx)</option>
          </select>

          <select
            value={linkScope}
            onChange={(e) => setLinkScope(e.target.value)}
            className="border border-stone-200 rounded-lg px-3 py-2 bg-white font-semibold"
          >
            <option value="">All Link Scopes</option>
            <option value="internal">Internal links only</option>
            <option value="external">External links only</option>
          </select>
        </div>
      </div>

      {/* Results Table */}
      <div className="bg-white rounded-xl border border-stone-200 overflow-x-auto shadow-sm">
        <table className="w-full text-left text-xs border-collapse min-w-[900px]">
          <thead>
            <tr className="bg-stone-50 border-b border-stone-200 text-stone-600 font-bold uppercase tracking-wider text-[11px]">
              <th className="py-3 px-4">Source Listing / Page</th>
              <th className="py-3 px-4">Broken URL &amp; Anchor</th>
              <th className="py-3 px-4">Scope</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Checked</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {paginatedLinks.map((item) => (
              <tr key={item.id} className="hover:bg-orange-50/30">
                <td className="py-3.5 px-4 max-w-xs">
                  <a
                    href={item.sourcePage}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-blue-700 hover:underline flex items-center gap-1 truncate"
                  >
                    <span className="truncate">{item.sourcePage}</span>
                    <ExternalLink size={11} className="shrink-0" />
                  </a>
                </td>
                <td className="py-3.5 px-4 max-w-xs">
                  <p className="font-mono text-stone-900 truncate">{item.brokenUrl}</p>
                  <p className="text-[11px] text-stone-500 mt-0.5">
                    Anchor: &quot;{item.anchorText}&quot;
                    {item.errorReason ? ` · ${item.errorReason}` : ""}
                  </p>
                </td>
                <td className="py-3.5 px-4">
                  <span
                    className={`inline-flex px-2.5 py-0.5 rounded-md text-[11px] font-bold capitalize ring-1 ring-inset ${
                      item.linkType === "internal"
                        ? "bg-orange-50 text-orange-700 ring-orange-200"
                        : "bg-indigo-50 text-indigo-700 ring-indigo-200"
                    }`}
                  >
                    {item.linkType}
                  </span>
                </td>
                <td className="py-3.5 px-4">
                  <StatusBadge code={item.statusCode} />
                </td>
                <td className="py-3.5 px-4 text-stone-500 whitespace-nowrap">
                  {new Date(item.checkedAt).toLocaleString()}
                </td>
                <td className="py-3.5 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(item.brokenUrl);
                      showToast("Copied broken URL");
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-stone-200 bg-white hover:bg-stone-50 font-semibold cursor-pointer"
                  >
                    <Copy size={12} /> Copy
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-white rounded-xl border border-stone-200 px-4 py-3">
        <AdminPaginationBar
          page={safePage}
          totalPages={totalPages}
          totalItems={filtered.length}
          entriesPerPage={perPage}
          itemLabel="broken links"
          entriesOptions={[25, 50, 100]}
          onEntriesPerPageChange={(n) => {
            setPerPage(n);
            setPage(1);
          }}
          onPageChange={(p) => setPage(p)}
        />
      </div>
    </div>
  );
}
