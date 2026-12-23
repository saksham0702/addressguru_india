"use client";

import React from "react";
import Link from "next/link";
import {
  Search,
  Bell,
  ExternalLink,
  LayoutDashboard,
  MessageCircle,
  QrCode,
} from "lucide-react";
import { useAuth } from "@/providers/AuthProvider";
import { useListings } from "@/providers/ListingsProvider";
import { useAdminContext } from "./AdminContext";

export default function AdminHeader() {
  const { user } = useAuth();
  const { pendingCount } = useListings();
  const { waStatus, openScanner } = useAdminContext();
  const isWaConnected = waStatus.status === "connected";

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-4 lg:px-6 flex items-center justify-between sticky top-0 z-20 gap-3">
      <div className="flex items-center gap-4 flex-1 max-w-md">
        <div className="relative w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Quick lookup by listing, city or +91 phone..."
            className="w-full pl-9 pr-4 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-[#FF6E04] focus:ring-1 focus:ring-[#FF6E04] bg-slate-50 transition"
          />
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {/* Live WhatsApp Baileys Indicator (from AE header.js) */}
        <button
          type="button"
          onClick={openScanner}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold transition cursor-pointer ${
            isWaConnected
              ? "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"
              : "bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100"
          }`}
          title="Open WhatsApp Baileys Linker"
        >
          {isWaConnected ? (
            <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
          ) : (
            <QrCode className="w-3.5 h-3.5 text-rose-600" />
          )}
          <span className="hidden lg:inline">
            {isWaConnected ? "WA Connected" : "Link WhatsApp"}
          </span>
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              isWaConnected ? "bg-emerald-500 animate-pulse" : "bg-rose-500"
            }`}
          />
        </button>

        <Link
          href="/dashboard"
          className="hidden sm:flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200 transition"
        >
          <LayoutDashboard className="w-3.5 h-3.5" />
          Owner Panel
        </Link>

        <Link
          href="/"
          target="_blank"
          className="hidden sm:flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#FF6E04] bg-slate-100 hover:bg-orange-50 px-3 py-1.5 rounded-lg border border-slate-200 transition"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          Live Site
        </Link>

        <Link
          href="/admin/business-listings"
          className="relative p-2 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition"
          title={`${pendingCount} pending approvals`}
        >
          <Bell className="w-4 h-4" />
          {pendingCount > 0 && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#FF6E04] ring-2 ring-white" />
          )}
        </Link>

        <div className="h-6 w-px bg-slate-200 mx-1" />

        <Link href="/admin/my-profile" className="flex items-center gap-2 hover:opacity-85 transition">
          <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-xs">
            {(user?.name || "A").charAt(0)}
          </div>
          <div className="hidden md:block">
            <p className="text-xs font-bold text-slate-800 leading-tight">
              {user?.name || "Super Admin"}
            </p>
            <p className="text-[10px] text-[#FF6E04] font-semibold uppercase">
              {user?.role || "admin"}
            </p>
          </div>
        </Link>
      </div>
    </header>
  );
}
