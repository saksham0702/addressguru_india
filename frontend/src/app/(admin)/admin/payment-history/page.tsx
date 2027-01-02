"use client";

import React, { useEffect, useState } from "react";
import {
  CreditCard,
  Eye,
  CheckCircle2,
  Clock,
  Download,
  Printer,
  Copy,
  TrendingUp,
} from "lucide-react";
import { catalogService } from "@/services/catalog.service";
import { PaymentRecord } from "@/types";
import { formatCurrency, fmtDate } from "@/utils/formatters";
import { Modal } from "@/components/common/Modals";
import { useToast } from "@/providers/ToastProvider";
import { AdminPaginationBar } from "@/components/admin/AdminTablePrimitives";

export default function AdminPaymentHistoryPage() {
  const { showToast } = useToast();
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(50);
  const [invoice, setInvoice] = useState<PaymentRecord | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    catalogService
      .getPayments()
      .then((rows) => {
        if (active) setPayments(Array.isArray(rows) ? rows : []);
      })
      .catch(() => {
        if (active) setPayments([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const paidPayments = payments.filter((p) => p.status === "paid");
  const paidTotal = paidPayments.reduce((acc, p) => acc + p.amount, 0);
  const avgOrder = paidPayments.length ? Math.round(paidTotal / paidPayments.length) : 0;

  const filtered = payments.filter((p) => {
    if (statusFilter !== "all" && p.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        p.orderId.toLowerCase().includes(q) ||
        p.planName.toLowerCase().includes(q) ||
        p.listingTitle.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const safePage = Math.min(page, totalPages);
  const paginatedPayments = filtered.slice((safePage - 1) * perPage, safePage * perPage);

  const handleExportCsv = () => {
    const header = ["OrderID", "Plan", "Listing", "AmountINR", "Method", "Date", "Status"];
    const rows = filtered.map((p) => [
      p.orderId,
      `"${p.planName}"`,
      `"${p.listingTitle}"`,
      p.amount,
      `"${p.method}"`,
      p.date,
      p.status,
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "addressguru-india-payments.csv";
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${filtered.length} payment record(s) to CSV`);
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-gray-500">Collected Revenue</p>
            <p className="text-xl font-black text-gray-900">{formatCurrency(paidTotal)}</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-gray-500">Total Transactions</p>
            <p className="text-xl font-black text-gray-900">{payments.length}</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-gray-500">Avg. Order Value</p>
            <p className="text-xl font-black text-gray-900">{formatCurrency(avgOrder)}</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-gray-500">Pending / Failed</p>
            <p className="text-xl font-black text-gray-900">
              {payments.filter((p) => p.status !== "paid").length}
            </p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-2xs overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-200 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-base font-bold text-slate-900">
            INR Payment Transactions ({filtered.length})
          </h1>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search Order ID or listing..."
              className="px-3 py-1.5 rounded-lg border border-gray-300 bg-gray-50 focus:outline-none focus:border-orange-500 w-52"
            />
            {["all", "paid", "pending", "failed"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setStatusFilter(st);
                  setPage(1);
                }}
                className={`px-3 py-1 rounded-lg font-bold capitalize border cursor-pointer ${
                  statusFilter === st
                    ? "bg-orange-500 border-orange-500 text-white"
                    : "bg-gray-50 border-gray-200 text-gray-600"
                }`}
              >
                {st}
              </button>
            ))}
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 text-white font-bold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[820px]">
            <thead>
              <tr className="bg-slate-50 border-b border-gray-200 text-slate-700 font-bold">
                <th className="py-3 px-4">Order ID</th>
                <th className="py-3 px-4">Listing</th>
                <th className="py-3 px-4">Plan</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Method</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4 text-right">Invoice</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-gray-400">
                    Loading payment records...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-gray-400">
                    No matching payment records found.
                  </td>
                </tr>
              ) : (
                paginatedPayments.map((p) => (
                  <tr key={p.id} className="hover:bg-orange-50/20">
                    <td className="py-3 px-4 font-mono font-semibold text-gray-800">{p.orderId}</td>
                    <td className="py-3 px-4 font-bold text-gray-900 max-w-[220px] truncate">{p.listingTitle}</td>
                    <td className="py-3 px-4 text-gray-700">{p.planName}</td>
                    <td className="py-3 px-4 font-black text-[#FF6E04]">{formatCurrency(p.amount)}</td>
                    <td className="py-3 px-4 text-gray-600">{p.method}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          p.status === "paid"
                            ? "bg-emerald-50 text-emerald-700"
                            : p.status === "pending"
                              ? "bg-amber-50 text-amber-700"
                              : "bg-red-50 text-red-700"
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-gray-500 whitespace-nowrap">{fmtDate(p.date)}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setInvoice(p)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-gray-300 bg-white hover:bg-gray-50 font-semibold cursor-pointer"
                      >
                        <Eye className="w-3 h-3" /> View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="px-5 py-3 border-t border-gray-200 bg-slate-50/70">
          <AdminPaginationBar
            page={safePage}
            totalPages={totalPages}
            totalItems={filtered.length}
            entriesPerPage={perPage}
            itemLabel="transactions"
            entriesOptions={[25, 50, 100]}
            onEntriesPerPageChange={(n) => {
              setPerPage(n);
              setPage(1);
            }}
            onPageChange={(p) => setPage(p)}
          />
        </div>
      </div>

      {invoice && (
        <Modal isOpen={!!invoice} onClose={() => setInvoice(null)} title={`Invoice — ${invoice.orderId}`}>
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3 bg-gray-50 p-3 rounded-xl border">
              <div><span className="text-gray-500 block">Plan</span><strong>{invoice.planName}</strong></div>
              <div><span className="text-gray-500 block">Amount</span><strong className="text-[#FF6E04]">{formatCurrency(invoice.amount)}</strong></div>
              <div><span className="text-gray-500 block">Listing</span><strong>{invoice.listingTitle}</strong></div>
              <div><span className="text-gray-500 block">Method</span><strong>{invoice.method}</strong></div>
              <div><span className="text-gray-500 block">Date</span><strong>{fmtDate(invoice.date)}</strong></div>
              <div><span className="text-gray-500 block">Status</span><strong className="uppercase">{invoice.status}</strong></div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(invoice.orderId);
                  showToast("Order ID copied");
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-gray-700 font-semibold cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" /> Copy ID
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FF6E04] text-white font-semibold cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> Print
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
