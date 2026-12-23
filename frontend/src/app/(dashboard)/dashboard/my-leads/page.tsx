"use client";

import React, { useState } from "react";
import { Search, Phone, Download } from "lucide-react";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { adminController } from "@/controllers/admin.controller";
import { fmtDate, daysAgo } from "@/utils/formatters";
import { useToast } from "@/providers/ToastProvider";

export default function MyLeadsPage() {
  const { enquiries } = useClassifieds();
  const { showToast } = useToast();
  const [search, setSearch] = useState("");

  const filtered = enquiries.filter((l) => {
    const s = search.toLowerCase();
    return (
      (l.senderName || "").toLowerCase().includes(s) ||
      (l.senderPhone || "").toLowerCase().includes(s) ||
      (l.listingTitle || "").toLowerCase().includes(s)
    );
  });

  const handleExport = () => {
    adminController.exportLeadsCsv(filtered, "my-business-leads.csv");
    showToast(`Exported ${filtered.length} lead(s) to CSV`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-slate-900 tracking-tight">Customer Leads &amp; Inquiries</h1>
          <p className="text-xs text-slate-500 mt-1">
            Direct quotation requests and customer contact enquiries generated across your India listings.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExport}
          className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-slate-900 hover:bg-slate-800 text-white shadow-xs transition cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Export CSV
        </button>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between gap-4">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search leads by customer name, phone or business..."
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-[#FF6E04] bg-slate-50"
          />
        </div>
        <span className="text-xs text-slate-500 font-medium">{filtered.length} leads</span>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="bg-slate-50 text-slate-600 border-b border-slate-200/80 font-bold">
              <th className="py-3 px-4">Customer</th>
              <th className="py-3 px-4">Phone / WhatsApp</th>
              <th className="py-3 px-4">Target Listing</th>
              <th className="py-3 px-4">Requirement / Message</th>
              <th className="py-3 px-4">Received On</th>
              <th className="py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((lead) => (
              <tr key={lead.id} className="hover:bg-slate-50/60 transition">
                <td className="py-3.5 px-4">
                  <p className="font-bold text-slate-900">{lead.senderName}</p>
                  <p className="text-[11px] text-slate-400">{lead.senderEmail}</p>
                </td>
                <td className="py-3.5 px-4 font-mono text-[11px] text-slate-800">
                  <a
                    href={`https://wa.me/${lead.senderPhone.replace(/[^0-9]/g, "")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-emerald-600 flex items-center gap-1"
                  >
                    <Phone className="w-3 h-3 text-emerald-500" />
                    {lead.senderPhone}
                  </a>
                </td>
                <td className="py-3.5 px-4 font-semibold text-[#FF6E04]">{lead.listingTitle}</td>
                <td className="py-3.5 px-4 text-slate-600 max-w-xs">{lead.message}</td>
                <td className="py-3.5 px-4 text-slate-500 text-[11px] whitespace-nowrap">
                  {fmtDate(lead.createdAt)}
                  <span className="text-[10px] text-slate-400 block">({daysAgo(lead.createdAt)})</span>
                </td>
                <td className="py-3.5 px-4">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 uppercase">
                    {lead.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
