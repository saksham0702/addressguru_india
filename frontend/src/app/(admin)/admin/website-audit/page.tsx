"use client";

import React, { useMemo, useState } from "react";
import {
  Search,
  X,
  ExternalLink,
  Trash2,
  Eye,
  BarChart3,
  TrendingUp,
  AlertTriangle,
  Zap,
} from "lucide-react";
import { WebsiteAuditRecord } from "@/types";
import { useAdminContext } from "@/components/admin/AdminContext";
import { useToast } from "@/providers/ToastProvider";
import { ConfirmModal, Modal } from "@/components/common/Modals";

function getScoreBadge(score: number) {
  const cls =
    score >= 85
      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
      : score >= 65
      ? "bg-amber-50 text-amber-700 border-amber-200"
      : "bg-red-50 text-red-700 border-red-200";
  const grade = score >= 85 ? "A" : score >= 70 ? "B" : "C";
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-xs font-extrabold ${cls}`}>
      {score}/100 ({grade})
    </span>
  );
}

export default function AdminWebsiteAuditPage() {
  const { audits, setAudits } = useAdminContext();
  const { showToast } = useToast();

  const [search, setSearch] = useState("");
  const [selectedAudit, setSelectedAudit] = useState<WebsiteAuditRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<WebsiteAuditRecord | null>(null);

  const avgScore = useMemo(() => {
    if (!audits.length) return 0;
    return Math.round(audits.reduce((a, b) => a + b.overallScore, 0) / audits.length);
  }, [audits]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return audits;
    return audits.filter(
      (a) =>
        a.domain.toLowerCase().includes(q) ||
        a.url.toLowerCase().includes(q) ||
        a.userName.toLowerCase().includes(q) ||
        a.userEmail.toLowerCase().includes(q)
    );
  }, [audits, search]);

  return (
    <div className="space-y-5">
      {/* Header + Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-stone-200 p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
            <BarChart3 size={20} />
          </div>
          <div>
            <p className="text-[11px] font-bold text-stone-400 uppercase">Total Audits Run</p>
            <p className="text-2xl font-black text-stone-900">{audits.length}</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200 p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <TrendingUp size={20} />
          </div>
          <div>
            <p className="text-[11px] font-bold text-stone-400 uppercase">Average SEO Score</p>
            <p className="text-2xl font-black text-emerald-700">{avgScore} / 100</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200 p-4 flex items-center justify-between gap-2 shadow-2xs">
          <div className="relative w-full">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter domain or user..."
              className="w-full pl-9 pr-8 py-2 text-xs border border-stone-200 rounded-xl bg-stone-50 focus:bg-white focus:outline-none focus:border-orange-500"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 cursor-pointer"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Data Table matching AE website-audit */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse min-w-[820px]">
          <thead>
            <tr className="border-b border-stone-200 bg-stone-50 text-stone-500 font-bold uppercase tracking-wider text-[11px]">
              <th className="py-3.5 px-4">Website URL &amp; Domain</th>
              <th className="py-3.5 px-4">Audited By User</th>
              <th className="py-3.5 px-4">Score &amp; Grade</th>
              <th className="py-3.5 px-4">Pages &amp; Issues</th>
              <th className="py-3.5 px-4">Load Time</th>
              <th className="py-3.5 px-4">Date Audited</th>
              <th className="py-3.5 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {filtered.map((item) => (
              <tr key={item.id} className="hover:bg-stone-50/80 transition-colors">
                <td className="py-3.5 px-4">
                  <p className="font-bold text-stone-900">{item.domain}</p>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-orange-600 hover:underline text-[11px] flex items-center gap-1 mt-0.5"
                  >
                    {item.url} <ExternalLink size={10} />
                  </a>
                </td>
                <td className="py-3.5 px-4">
                  <p className="font-semibold text-stone-800">{item.userName}</p>
                  <p className="text-[11px] text-stone-400">{item.userEmail}</p>
                </td>
                <td className="py-3.5 px-4">{getScoreBadge(item.overallScore)}</td>
                <td className="py-3.5 px-4">
                  <span className="font-semibold text-stone-700">{item.pagesCrawled} pages</span>
                  <span className="mx-1.5 text-stone-300">•</span>
                  <span className="font-bold text-red-600">{item.issuesCount} issues</span>
                </td>
                <td className="py-3.5 px-4 font-mono text-stone-600">
                  <Zap size={12} className="inline text-amber-500 mr-1" />
                  {(item.loadTimeMs / 1000).toFixed(2)}s
                </td>
                <td className="py-3.5 px-4 text-stone-500 whitespace-nowrap">
                  {new Date(item.createdAt).toLocaleDateString()}
                </td>
                <td className="py-3.5 px-4 text-right">
                  <div className="inline-flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSelectedAudit(item)}
                      className="p-1.5 rounded-lg border border-stone-200 text-stone-700 hover:bg-orange-50 hover:text-orange-600 cursor-pointer"
                      title="Inspect Report"
                    >
                      <Eye size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                      title="Delete Audit"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Audit Detail Report Modal */}
      <Modal
        isOpen={Boolean(selectedAudit)}
        onClose={() => setSelectedAudit(null)}
        title={`SEO Audit Report — ${selectedAudit?.domain || ""}`}
        maxWidth="max-w-2xl"
      >
        {selectedAudit && (
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div>
                <p className="font-bold text-slate-900 text-sm">{selectedAudit.url}</p>
                <p className="text-slate-500 mt-0.5">
                  Crawled {selectedAudit.pagesCrawled} page(s) in{" "}
                  {(selectedAudit.loadTimeMs / 1000).toFixed(2)}s
                </p>
              </div>
              {getScoreBadge(selectedAudit.overallScore)}
            </div>

            <div className="space-y-2.5">
              <p className="font-bold text-slate-700 uppercase tracking-wider text-[11px]">
                Detected Issues ({selectedAudit.issues.length})
              </p>
              {selectedAudit.issues.map((issue, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-1"
                >
                  <div className="flex items-center gap-2">
                    <AlertTriangle
                      size={14}
                      className={
                        issue.severity === "critical" ? "text-red-600" : "text-amber-500"
                      }
                    />
                    <span className="font-bold text-slate-900">{issue.title}</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        issue.severity === "critical"
                          ? "bg-red-100 text-red-700"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {issue.severity}
                    </span>
                  </div>
                  <p className="text-slate-600">{issue.description}</p>
                  <p className="text-emerald-700 font-semibold pt-1">
                    Recommendation: {issue.recommendation}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Audit Record?"
        message={`Remove audit record for "${deleteTarget?.domain}"?`}
        confirmText="Delete"
        danger
        onConfirm={() => {
          if (!deleteTarget) return;
          setAudits((prev) => prev.filter((a) => a.id !== deleteTarget.id));
          showToast(`Deleted audit for ${deleteTarget.domain}`, "info");
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
