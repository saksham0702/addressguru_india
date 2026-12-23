"use client";

import React, { useEffect, useState } from "react";
import {
  X,
  CheckCircle2,
  LogOut,
  User,
  RefreshCw,
  Smartphone,
  QrCode,
} from "lucide-react";
import { useAdminContext } from "./AdminContext";
import { useToast } from "@/providers/ToastProvider";

export default function WhatsappScannerModal() {
  const {
    scannerOpen,
    closeScanner,
    waStatus,
    connectWhatsapp,
    disconnectWhatsapp,
  } = useAdminContext();
  const { showToast } = useToast();
  const [label, setLabel] = useState(waStatus.label || "AddressGuru India Desk");
  const [refreshSeed, setRefreshSeed] = useState(1);

  useEffect(() => {
    if (waStatus.label) setLabel(waStatus.label);
  }, [waStatus.label]);

  if (!scannerOpen) return null;

  const isConnected = waStatus.status === "connected";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4"
      onClick={closeScanner}
    >
      <div
        className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
              <Smartphone className="w-4.5 h-4.5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                WhatsApp Baileys Linker
              </h3>
              <p className="text-[11px] text-slate-500">
                Dispatch instant approval, lead &amp; campaign notifications
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeScanner}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-200 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {isConnected ? (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-3 text-center">
              <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-bold text-emerald-900">
                  WhatsApp Session Connected
                </p>
                <p className="text-xs text-emerald-700 mt-0.5 font-mono">
                  {waStatus.phoneNumber}
                </p>
                <p className="text-[11px] text-emerald-600 mt-1 flex items-center justify-center gap-1">
                  <User className="w-3 h-3" /> {waStatus.label || "Admin Session"}
                </p>
              </div>

              <div className="pt-2 flex justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    disconnectWhatsapp();
                    showToast("WhatsApp session unlinked", "info");
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-bold cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" /> Disconnect Device
                </button>
              </div>
            </div>
          ) : (
            <>
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Session / Desk Label
                </label>
                <input
                  type="text"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="e.g. Sales India Desk"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* QR Code Mock Frame */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 flex flex-col items-center justify-center text-center">
                <div className="w-44 h-44 bg-white border-2 border-slate-900 rounded-xl p-3 flex flex-col items-center justify-center shadow-sm relative">
                  <QrCode className="w-32 h-32 text-slate-900" strokeWidth={1.5} />
                  <span className="text-[9px] font-mono text-slate-400 mt-1">
                    QR-IN-{refreshSeed}094
                  </span>
                </div>
                <p className="text-xs font-semibold text-slate-700 mt-3">
                  Open WhatsApp &rarr; Linked Devices &rarr; Link a Device
                </p>
                <div className="flex items-center gap-2 mt-3">
                  <button
                    type="button"
                    onClick={() => setRefreshSeed((s) => s + 1)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Refresh QR
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      connectWhatsapp(label);
                      showToast("WhatsApp session linked (Demo)");
                    }}
                    className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Simulate Scan &amp; Connect
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
