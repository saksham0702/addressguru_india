"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/AuthProvider";
import { LoginBenefitsPanel, LoginFormPanel } from "@/components/auth/LoginPopupModal";

/**
 * Dedicated Normal User Login page (`/login`).
 * Redirects directly to `/dashboard` after login.
 * Admin & Editor accounts sign in separately at `/admin/login`.
 */
export default function LoginPage() {
  const router = useRouter();
  const { authReady, isAuthenticated } = useAuth();

  useEffect(() => {
    if (authReady && isAuthenticated) {
      router.replace("/dashboard");
    }
  }, [authReady, isAuthenticated, router]);

  return (
    <div className="min-h-[calc(100vh-140px)] bg-[#F8F7F7] flex flex-col items-center justify-center px-4 py-10">
      <div className="bg-white rounded-xl w-full max-w-[960px] shadow-md border border-gray-200 flex overflow-hidden">
        <div className="w-full md:w-[48%] flex items-center justify-center">
          <LoginFormPanel redirectTo="/dashboard" />
        </div>
        <div className="hidden md:block w-[52%] min-h-[520px] p-2">
          <LoginBenefitsPanel />
        </div>
      </div>
      <p className="mt-4 text-xs text-gray-500">
        Are you an administrator?{" "}
        <Link href="/admin/login" className="text-blue-600 hover:underline font-medium">
          Sign in to Admin Dashboard
        </Link>
      </p>
    </div>
  );
}
