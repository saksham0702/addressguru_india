"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ENV } from "@/config/env";
import { PaymentRecord } from "@/types";
import { catalogService } from "@/services/catalog.service";
import { formatCurrency, fmtDate } from "@/utils/formatters";
import { CreditCard, CheckCircle2, Clock, XCircle } from "lucide-react";

export default function DashboardPaymentHistoryPage() {
  const [payments, setPayments] = useState<PaymentRecord[]>([]);

  useEffect(() => {
    if (ENV.USE_MOCK_DATA) return;
    let active = true;
    catalogService
      .getMyPayments()
      .then((rows) => {
        if (!active) return;
        setPayments(Array.isArray(rows) ? rows : []);
      })
      .catch(() => {
        if (active) setPayments([]);
      });
    return () => {
      active = false;
    };
  }, []);
  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-black text-slate-900">Payment &amp; Billing History</h1>
          <p className="text-xs text-slate-500 mt-1">
            INR ₹ invoices, UPI/Razorpay transactions, and membership plan renewals.
          </p>
        </div>

        <Link
          href="/our-plans"
          className="px-4 py-2 bg-[#FF6E04] hover:bg-[#ea580c] text-white text-xs font-bold rounded-xl self-start flex items-center gap-1.5"
        >
          <CreditCard size={14} /> Upgrade Plan
        </Link>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
              <th className="py-3 px-4">Order ID</th>
              <th className="py-3 px-4">Plan &amp; Business</th>
              <th className="py-3 px-4">Amount (INR)</th>
              <th className="py-3 px-4">Method</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {payments.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 px-4 text-center text-xs text-slate-400">
                  No payment transactions recorded yet.
                </td>
              </tr>
            ) : (
            payments.map((pay) => (
              <tr key={pay.id} className="hover:bg-slate-50/70">
                <td className="py-3.5 px-4 font-mono font-semibold text-slate-800">{pay.orderId}</td>
                <td className="py-3.5 px-4">
                  <p className="font-bold text-slate-900">{pay.planName}</p>
                  <p className="text-[11px] text-slate-500">{pay.listingTitle}</p>
                </td>
                <td className="py-3.5 px-4 font-black text-[#FF6E04]">{formatCurrency(pay.amount)}</td>
                <td className="py-3.5 px-4 text-slate-600">{pay.method}</td>
                <td className="py-3.5 px-4">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      pay.status === "paid"
                        ? "bg-emerald-50 text-emerald-700"
                        : pay.status === "pending"
                        ? "bg-amber-50 text-amber-700"
                        : "bg-red-50 text-red-700"
                    }`}
                  >
                    {pay.status === "paid" ? (
                      <CheckCircle2 size={11} />
                    ) : pay.status === "pending" ? (
                      <Clock size={11} />
                    ) : (
                      <XCircle size={11} />
                    )}
                    {pay.status}
                  </span>
                </td>
                <td className="py-3.5 px-4 text-slate-500">{fmtDate(pay.date)}</td>
              </tr>
            )))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
