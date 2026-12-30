"use client";

import React, { createContext, useCallback, useContext, useMemo, useRef, useState, ReactNode } from "react";

export type ToastType = "success" | "error" | "info";

interface Toast {
  id: string;
  message: string;
  type: ToastType;
}

interface ToastContextType {
  showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const recentToastRef = useRef<{ key: string; at: number } | null>(null);

  const showToast = useCallback((message: string, type: ToastType = "success") => {
    const cleanMsg = String(message || "").trim();
    if (!cleanMsg) return;
    const dedupeKey = `${type}:${cleanMsg}`;
    const now = Date.now();
    if (
      recentToastRef.current &&
      recentToastRef.current.key === dedupeKey &&
      now - recentToastRef.current.at < 1500
    ) {
      return;
    }
    recentToastRef.current = { key: dedupeKey, at: now };

    const id = `${now}-${Math.random()}`;
    setToasts((prev) => {
      const filtered = prev.filter((t) => !(t.type === type && t.message === cleanMsg));
      return [...filtered.slice(-4), { id, message: cleanMsg, type }];
    });

    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const contextValue = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={contextValue}>
      {children}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto px-4 py-2.5 rounded-lg text-sm font-medium shadow-lg border flex items-center gap-2 animate-slide-up transition-all ${
              toast.type === "error"
                ? "bg-red-50 border-red-200 text-red-700"
                : toast.type === "info"
                ? "bg-blue-50 border-blue-200 text-blue-700"
                : "bg-emerald-50 border-emerald-200 text-emerald-800"
            }`}
          >
            <span>{toast.type === "error" ? "✕" : toast.type === "info" ? "ℹ" : "✓"}</span>
            <span>{toast.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within ToastProvider");
  }
  return context;
}
