"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { useAuth } from "@/providers/AuthProvider";
import { useToast } from "@/providers/ToastProvider";
import { MOCK_USERS } from "@/data/mock";
import { ENV } from "@/config/env";

/**
 * Dedicated Admin & Editor login page matching AE `pages/login/index.js`.
 * Strictly separated from normal website user login (`/login` & Header popup).
 */
export default function AdminLoginPage() {
  const router = useRouter();
  const { authReady, isAuthenticated, isAdmin, user, login, logout } = useAuth();
  const { showToast } = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [unauthorizedError, setUnauthorizedError] = useState("");
  const [errors, setErrors] = useState({
    email: "",
    password: "",
  });

  useEffect(() => {
    if (authReady && isAuthenticated && isAdmin) {
      router.replace("/admin");
    }
  }, [authReady, isAuthenticated, isAdmin, router]);

  const validate = () => {
    const newErrors = { email: "", password: "" };
    let isValid = true;

    if (!email.trim()) {
      newErrors.email = "Email is required";
      isValid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      newErrors.email = "Enter a valid email address";
      isValid = false;
    }

    if (!password.trim()) {
      newErrors.password = "Password is required";
      isValid = false;
    }

    setErrors(newErrors);
    return isValid;
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate() || loading) return;
    setUnauthorizedError("");

    const normalizedEmail = email.trim().toLowerCase();

    if (ENV.USE_MOCK_DATA) {
      const matchedUser = MOCK_USERS.find(
        (u) => u.email.toLowerCase() === normalizedEmail
      );
      const isAllowedAdminDomain = normalizedEmail.endsWith("@addressguru.in");
      const resolvedRole = matchedUser
        ? matchedUser.role
        : isAllowedAdminDomain
          ? normalizedEmail.includes("editor")
            ? "editor"
            : "admin"
          : "user";

      if (resolvedRole !== "admin" && resolvedRole !== "editor") {
        const msg =
          "Unauthorized: Access is restricted to Admin and Editor roles only.";
        setUnauthorizedError(msg);
        showToast(msg, "error");
        return;
      }

      try {
        setLoading(true);
        await login(
          email.trim(),
          resolvedRole,
          matchedUser?.name ||
            (resolvedRole === "editor" ? "Pooja Verma (Editor)" : "Saksham Jain"),
          password
        );
        showToast("Admin login successful", "success");
        router.replace("/admin");
      } finally {
        setLoading(false);
      }
      return;
    }

    try {
      setLoading(true);
      const loggedInUser = await login(email.trim(), "admin", undefined, password);
      if (loggedInUser.role !== "admin" && loggedInUser.role !== "editor") {
        logout();
        const msg =
          "Unauthorized: Access is restricted to Admin and Editor roles only.";
        setUnauthorizedError(msg);
        showToast(msg, "error");
        return;
      }
      showToast("Admin login successful", "success");
      router.replace("/admin");
    } catch (err: any) {
      const msg = err?.message || "Invalid email or password";
      setUnauthorizedError(msg);
      showToast(msg, "error");
    } finally {
      setLoading(false);
    }
  };

  const fillDemoAdmin = (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setErrors({ email: "", password: "" });
    setUnauthorizedError("");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md bg-white rounded-xl shadow-xl border border-gray-200 p-8">
        {/* Header */}
        <div className="text-center mb-8">
          <img
            src="/assets/addressguru_logo.png"
            alt="AddressGuru India"
            className="h-8 w-auto object-contain mx-auto mb-4"
          />
          <h1 className="text-2xl font-bold text-gray-800">Admin Login</h1>
          <p className="text-gray-500 text-sm mt-1">Access your dashboard</p>
        </div>

        {authReady && isAuthenticated && !isAdmin && user && (
          <div className="mb-4 p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0 text-amber-600" />
            <span>
              Currently signed in as <strong>{user.email}</strong> ({user.role}).
              Sign in with an Admin or Editor account to continue.
            </span>
          </div>
        )}

        {unauthorizedError && (
          <div className="mb-5 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0 text-red-600" />
            <span>{unauthorizedError}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5">
          {/* Email */}
          <div>
            <label className="text-sm font-medium text-gray-700">Email</label>

            <div className="relative mt-1">
              <Mail size={18} className="absolute left-3 top-3 text-gray-400" />

              <input
                type="email"
                placeholder="admin@addressguru.in"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) setErrors((prev) => ({ ...prev, email: "" }));
                }}
                className={`w-full pl-10 pr-3 py-2.5 border rounded-lg outline-none transition text-sm ${
                  errors.email
                    ? "border-red-500 focus:ring-red-500"
                    : "border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                }`}
              />
            </div>

            {errors.email && (
              <p className="text-red-500 text-xs mt-1">{errors.email}</p>
            )}
          </div>

          {/* Password */}
          <div>
            <label className="text-sm font-medium text-gray-700">
              Password
            </label>

            <div className="relative mt-1">
              <Lock size={18} className="absolute left-3 top-3 text-gray-400" />

              <input
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password)
                    setErrors((prev) => ({ ...prev, password: "" }));
                }}
                className={`w-full pl-10 pr-10 py-2.5 border rounded-lg outline-none transition text-sm ${
                  errors.password
                    ? "border-red-500 focus:ring-red-500"
                    : "border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                }`}
              />

              <button
                type="button"
                className="absolute right-3 top-2.5 text-gray-500 hover:text-gray-700 cursor-pointer"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            {errors.password && (
              <p className="text-red-500 text-xs mt-1">{errors.password}</p>
            )}
          </div>

          {/* Remember + Forgot */}
          <div className="flex items-center justify-between text-sm">
            <label className="flex items-center gap-2 text-gray-600 cursor-pointer">
              <input
                type="checkbox"
                className="accent-blue-600"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              Remember me
            </label>

            <button
              type="button"
              onClick={() =>
                showToast(
                  "Contact the platform administrator to reset admin credentials.",
                  "info"
                )
              }
              className="text-blue-600 hover:underline cursor-pointer"
            >
              Forgot password?
            </button>
          </div>

          {/* Login Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold rounded-lg transition flex items-center justify-center cursor-pointer"
          >
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        {/* Demo Quick-Fill */}
        <div className="mt-5 pt-4 border-t border-gray-100 text-center">
          <p className="text-[11px] text-gray-400 mb-2">
            Quick Demo Access (Admin / Editor)
          </p>
          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => fillDemoAdmin("admin@addressguru.in", "admin123")}
              className="px-2.5 py-1 rounded-md bg-gray-100 hover:bg-gray-200 text-gray-700 text-[11px] font-medium transition cursor-pointer"
            >
              Fill Admin
            </button>
            <button
              type="button"
              onClick={() =>
                fillDemoAdmin("pooja.editor@addressguru.in", "editor123")
              }
              className="px-2.5 py-1 rounded-md bg-gray-100 hover:bg-gray-200 text-gray-700 text-[11px] font-medium transition cursor-pointer"
            >
              Fill Editor
            </button>
          </div>
        </div>

        {/* Footer + Back Link */}
        <div className="mt-5 flex flex-col items-center gap-2 text-center text-xs text-gray-400">
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-gray-500 hover:text-gray-800 transition font-medium"
          >
            <ArrowLeft size={13} /> Back to AddressGuru India
          </Link>
          <span>© {new Date().getFullYear()} AddressGuru India Admin Dashboard</span>
        </div>
      </div>
    </div>
  );
}
