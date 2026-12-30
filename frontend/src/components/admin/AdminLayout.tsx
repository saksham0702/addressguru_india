"use client";

import React, { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import AdminSidebar from "./AdminSidebar";
import AdminHeader from "./AdminHeader";
import { AdminContextProvider } from "./AdminContext";
import WhatsappScannerModal from "./WhatsappScannerModal";
import { useAuth } from "@/providers/AuthProvider";
import { apiClient } from "@/lib/http/apiClient";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { authReady, isAuthenticated, isAdmin } = useAuth();

  const isLoginRoute = pathname?.startsWith("/admin/login");
  const hasValidSession = authReady && isAuthenticated && isAdmin && apiClient.hasAuthToken();

  useEffect(() => {
    if (!isLoginRoute && authReady && !hasValidSession) {
      router.replace("/");
    }
  }, [isLoginRoute, authReady, hasValidSession, router]);

  if (isLoginRoute) {
    return <>{children}</>;
  }

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-slate-500 text-sm">
          <div className="w-7 h-7 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <span>Checking admin session...</span>
        </div>
      </div>
    );
  }

  if (!hasValidSession) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <p className="text-sm text-slate-500">Redirecting to website...</p>
      </div>
    );
  }

  return (
    <AdminContextProvider>
      <div className="min-h-screen bg-slate-50 flex">
        <AdminSidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <AdminHeader />
          <main className="flex-1 p-4 lg:p-6 overflow-y-auto">
            {children}
          </main>
        </div>
        <WhatsappScannerModal />
      </div>
    </AdminContextProvider>
  );
}
