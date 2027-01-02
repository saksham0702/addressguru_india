"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, Eye, EyeOff, Lock, Mail, X } from "lucide-react";
import { useAuth } from "@/providers/AuthProvider";
import { useToast } from "@/providers/ToastProvider";
import { apiClient } from "@/lib/http/apiClient";

export const LOGIN_BENEFITS = [
  "1000 Free Messages.",
  "1 Video Promotion.",
  "Social sharing links.",
  "Free SEO Optimization.",
  "5 to 10 Photos for Free.",
];

export interface LoginFormPanelProps {
  redirectTo?: string;
  onSuccess?: () => void;
  onClosePopup?: () => void;
  compact?: boolean;
}

/**
 * AE-matched User Login form (`components/UserLogin/Login.js`).
 * Dedicated strictly to normal website users / business owners (Admin signs in separately via `/admin/login`).
 */
export function LoginFormPanel({
  redirectTo,
  onSuccess,
  onClosePopup,
  compact = false,
}: LoginFormPanelProps) {
  const router = useRouter();
  const { login } = useAuth();
  const { showToast } = useToast();

  const [forgot, setForgot] = useState(false);
  const [resetStep, setResetStep] = useState<"email" | "otp">("email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [resetOtp, setResetOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [showPass, setShowPass] = useState(false);
  const [keepLoggedIn, setKeepLoggedIn] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; otp?: string; newPassword?: string }>({});
  const [loading, setLoading] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: { email?: string; password?: string; otp?: string; newPassword?: string } = {};
    if (!email.trim()) errs.email = "Email is required";
    if (!forgot && !password.trim()) errs.password = "Password is required";
    if (forgot && resetStep === "otp") {
      if (!/^\d{6}$/.test(resetOtp.trim())) errs.otp = "Enter the 6-digit OTP";
      if (newPassword.length < 6) errs.newPassword = "Password must be at least 6 characters";
    }
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setErrors({});
    setUnverifiedEmail(null);
    setLoading(true);
    try {
      if (forgot) {
        if (resetStep === "email") {
          const res = await apiClient.post<{ message?: string; devOtp?: string }>(
            "/auth/forgot-password",
            { email: email.trim() }
          );
          setResetSent(true);
          setResetStep("otp");
          setDevOtpHint(res?.devOtp || null);
          showToast(res?.message || `Reset OTP sent to ${email.trim()}`);
          return;
        }
        await apiClient.post("/auth/reset-password", {
          email: email.trim(),
          otp: resetOtp.trim(),
          newPassword,
        });
        showToast("Password updated! Signing you in...");
        await login(email.trim(), "user", undefined, newPassword);
        const target = redirectTo || "/dashboard";
        router.replace(target);
        onSuccess?.();
        return;
      }

      await login(email.trim(), "user", undefined, password);
      showToast("Logged in successfully!");
      const target = redirectTo || "/dashboard";
      router.replace(target);
      onSuccess?.();
    } catch (err: any) {
      const msg = String(err?.message || "Authentication failed");
      if (err?.code === "EMAIL_NOT_VERIFIED" || /verify your email/i.test(msg)) {
        setUnverifiedEmail(email.trim());
      }
      showToast(msg, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleContinue = async () => {
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (!clientId || typeof window === "undefined") {
      showToast(
        "Google Sign-In is not configured yet. Use email/password, or click Forgot Password to set a password for your Google account.",
        "error"
      );
      return;
    }
    const g = (window as any).google?.accounts?.id;
    if (!g) {
      showToast("Google Sign-In script is still loading. Please try again in a moment.", "error");
      return;
    }
    setLoading(true);
    try {
      g.initialize({
        client_id: clientId,
        callback: async (resp: { credential?: string }) => {
          if (!resp?.credential) {
            setLoading(false);
            return;
          }
          try {
            const authRes = await apiClient.post<{
              user: any;
              tokens: { accessToken: string; refreshToken?: string };
            }>("/auth/google", { credential: resp.credential });
            if (authRes?.tokens?.accessToken) {
              localStorage.setItem("ag_token", authRes.tokens.accessToken);
              document.cookie = `accessToken=${authRes.tokens.accessToken}; path=/; max-age=86400; SameSite=Lax`;
              if (authRes.tokens.refreshToken) {
                localStorage.setItem("ag_refresh_token", authRes.tokens.refreshToken);
              }
            }
            showToast("Signed in with Google!");
            const target = redirectTo || "/dashboard";
            onSuccess?.();
            window.location.href = target;
          } catch (err: any) {
            showToast(err?.message || "Google sign-in failed", "error");
          } finally {
            setLoading(false);
          }
        },
      });
      g.prompt();
    } catch {
      setLoading(false);
    }
  };

  return (
    <div
      className={`flex flex-col gap-3 items-center justify-center w-full relative ${
        compact ? "py-6 px-5 sm:px-7" : "py-10 px-6 md:px-9"
      }`}
    >
      <img
        src={forgot ? "/assets/Login/forgot-png.png" : "/assets/Login/login-png.png"}
        alt={forgot ? "Reset password" : "Login"}
        className="h-10 w-10 object-contain"
      />

      <div className="text-center">
        {forgot ? (
          <>
            <h2 className="font-semibold text-base sm:text-lg text-gray-900">
              <strong className="text-orange-500">Reset Password</strong> to your account
            </h2>
            <p className="text-xs font-[500] text-gray-600 mt-0.5">
              Please Enter your email address
            </p>
          </>
        ) : (
          <>
            <h2 className="font-semibold text-base sm:text-lg text-gray-900">
              <strong className="text-orange-500">Login</strong> To Your Account
            </h2>
            <p className="text-xs font-[500] text-gray-600 mt-0.5">
              Welcome back, please enter your details
            </p>
          </>
        )}
      </div>

      {unverifiedEmail && !forgot && (
        <div className="w-[84%] max-w-[320px] text-left text-xs bg-amber-50 text-amber-800 border border-amber-200 rounded-md px-3 py-2.5 space-y-1.5">
          <p>
            Please verify <strong>{unverifiedEmail}</strong> with your 6-digit OTP before logging in.
          </p>
          <button
            type="button"
            onClick={() => {
              const target = `/register?verify=${encodeURIComponent(unverifiedEmail)}`;
              onClosePopup?.();
              router.push(target);
            }}
            className="text-xs font-bold text-[#FF6E04] hover:underline cursor-pointer"
          >
            Verify Email OTP →
          </button>
        </div>
      )}

      {resetSent && forgot && (
        <div className="w-[84%] max-w-[320px] text-center text-xs bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-md px-3 py-2 space-y-1">
          <p>6-digit reset OTP sent for <strong>{email}</strong>.</p>
          {devOtpHint && (
            <p className="text-[11px] font-bold text-orange-700">
              Dev Mode OTP: <span className="tracking-widest">{devOtpHint}</span>
            </p>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="w-[84%] max-w-[320px] space-y-2.5 mt-1">
        <div>
          <div className="flex items-center border border-gray-300 rounded-md px-3 py-2 bg-white focus-within:border-[#FF6E04]">
            <Mail className="w-4 h-4 text-gray-400 mr-2 shrink-0" />
            <input
              type="email"
              placeholder="Email"
              value={email}
              disabled={forgot && resetStep === "otp"}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full text-xs sm:text-sm outline-none bg-transparent text-gray-800 disabled:opacity-60"
            />
          </div>
          {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
        </div>

        {forgot && resetStep === "otp" && (
          <>
            <div>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="Enter 6-digit OTP"
                value={resetOtp}
                onChange={(e) => setResetOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-xs sm:text-sm tracking-widest outline-none focus:border-[#FF6E04]"
              />
              {errors.otp && <p className="text-red-500 text-xs mt-1">{errors.otp}</p>}
            </div>
            <div>
              <input
                type="password"
                placeholder="New password (min 6 chars)"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-xs sm:text-sm outline-none focus:border-[#FF6E04]"
              />
              {errors.newPassword && <p className="text-red-500 text-xs mt-1">{errors.newPassword}</p>}
            </div>
          </>
        )}

        {!forgot && (
          <div>
            <div className="flex items-center border border-gray-300 rounded-md px-3 py-2 bg-white focus-within:border-[#FF6E04]">
              <Lock className="w-4 h-4 text-gray-400 mr-2 shrink-0" />
              <input
                type={showPass ? "text" : "password"}
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full text-xs sm:text-sm outline-none bg-transparent text-gray-800"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="text-gray-400 hover:text-gray-600 cursor-pointer"
                aria-label="Toggle password visibility"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.password && (
              <p className="text-red-500 text-xs mt-1">{errors.password}</p>
            )}
          </div>
        )}

        {!forgot && (
          <div className="flex justify-between items-center font-[500] text-xs py-1.5">
            <span
              onClick={() => setKeepLoggedIn((p) => !p)}
              className="flex gap-1.5 items-center cursor-pointer select-none text-gray-700"
            >
              <span
                className={`w-3.5 h-3.5 flex items-center justify-center rounded-sm border transition ${
                  keepLoggedIn
                    ? "bg-orange-500 border-orange-500"
                    : "border-gray-300 bg-white"
                }`}
              >
                {keepLoggedIn && <Check size={10} className="text-white" strokeWidth={3} />}
              </span>
              <span>Keep me logged in</span>
            </span>

            <button
              type="button"
              onClick={() => {
                setForgot(true);
                setResetStep("email");
                setResetSent(false);
                setDevOtpHint(null);
              }}
              className="text-blue-600 underline cursor-pointer"
            >
              Forgot Password?
            </button>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-70 cursor-pointer text-white font-semibold text-sm py-2 rounded-md flex items-center justify-center gap-2 transition"
        >
          {loading
            ? "Processing..."
            : forgot
              ? resetStep === "otp"
                ? "RESET PASSWORD & LOGIN"
                : "SEND RESET OTP"
              : "LOGIN"}
        </button>
      </form>

      {!forgot ? (
        <div className="w-[84%] max-w-[320px] space-y-2.5">
          <div className="flex items-center w-full gap-3 text-sm text-gray-400 my-1">
            <span className="h-[1px] flex-1 bg-gray-300" />
            <p>OR</p>
            <span className="h-[1px] flex-1 bg-gray-300" />
          </div>

          <button
            type="button"
            onClick={handleGoogleContinue}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 px-4 py-2.5 border border-gray-200 rounded-lg bg-white hover:bg-orange-50 hover:border-orange-200 transition-all duration-300 cursor-pointer"
          >
            <img src="/assets/Login/google.png" alt="Google" className="w-4 h-4 object-contain" />
            <span className="text-gray-700 text-xs sm:text-sm font-medium whitespace-nowrap">
              Continue with Google
            </span>
          </button>

          <span className="flex items-center justify-center gap-1 text-center text-xs mt-2 font-[500] text-gray-700">
            <span>Not Registered Yet?</span>
            <Link
              href="/register"
              onClick={() => onClosePopup?.()}
              className="text-orange-600 underline"
            >
              Create an account
            </Link>
          </span>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setForgot(false)}
          className="text-orange-500 hover:underline cursor-pointer font-[500] text-sm p-2 flex items-center gap-1 capitalize"
        >
          <ArrowLeft size={14} /> back
        </button>
      )}
    </div>
  );
}

/**
 * Right-hand Promo Panel matching AE `UserLogin.js` exact overlay positioning on top of `/assets/Login/laptop.png`.
 */
export function LoginBenefitsPanel() {
  return (
    <div className="relative w-full h-full rounded-md overflow-hidden bg-[#EDEDED]">
      <img
        src="/assets/Login/laptop.png"
        alt="AddressGuru India Dashboard Preview"
        className="absolute inset-0 w-full h-full object-cover object-bottom rounded-md"
      />
      <div className="relative z-20 px-6 lg:px-8 pt-4 lg:pt-5">
        <h2 className="font-[500] text-lg lg:text-xl text-gray-900 leading-snug">
          Listing Benefits With{" "}
          <strong className="text-orange-500">AddressGuru India</strong>
        </h2>
        <ul className="grid grid-cols-2 list-disc pl-5 w-full mt-3 gap-x-4 gap-y-1.5">
          {LOGIN_BENEFITS.map((item) => (
            <li key={item} className="text-[12px] lg:text-[13px] text-gray-800 font-medium">
              {item}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/**
 * Global AE UserLogin Overlay Modal matching `components/UserLogin/UserLogin.js` 1:1.
 */
export function LoginPopupModal() {
  const { loginModalOpen, loginRedirectTo, closeLoginModal } = useAuth();

  useEffect(() => {
    if (typeof document === "undefined") return;
    if (loginModalOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLoginModal();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [loginModalOpen, closeLoginModal]);

  if (!loginModalOpen) return null;

  return (
    <>
      {/* Desktop Blurred Overlay Dialog matching AE UserLogin.js */}
      <div
        className="hidden md:flex fixed inset-0 h-screen w-full backdrop-blur-lg bg-black/35 z-[100] items-center justify-center p-4"
        onClick={closeLoginModal}
      >
        {/* Top-Right Close Icon matching AE */}
        <button
          type="button"
          onClick={closeLoginModal}
          className="fixed top-4 right-4 z-[110] cursor-pointer"
          aria-label="Close Login Modal"
        >
          <svg width="38" height="38" viewBox="0 0 38 38" fill="none">
            <path
              fillRule="evenodd"
              clipRule="evenodd"
              d="M19 35.625C9.81825 35.625 2.375 28.1794 2.375 19C2.375 9.82063 9.81825 2.375 19 2.375C28.1817 2.375 35.625 9.82063 35.625 19C35.625 28.1794 28.1817 35.625 19 35.625ZM19 0C8.50606 0 0 8.5025 0 19C0 29.4975 8.50606 38 19 38C29.4939 38 38 29.4975 38 19C38 8.5025 29.4939 0 19 0ZM25.7889 12.2075C25.321 11.7444 24.5646 11.7444 24.0967 12.2075L18.9929 17.3137L13.9626 12.2787C13.4983 11.8156 12.7454 11.8156 12.2835 12.2787C11.8192 12.7418 11.8192 13.5019 12.2835 13.965L17.3138 18.9881L12.2479 24.0588C11.7812 24.5219 11.7812 25.2818 12.2479 25.7568C12.7158 26.2199 13.4734 26.2199 13.9412 25.7568L19.0071 20.6863L24.0374 25.7213C24.5017 26.1844 25.2545 26.1844 25.7177 25.7213C26.182 25.2582 26.182 24.4981 25.7177 24.035L20.6862 19.0119L25.7889 13.9056C26.2556 13.4306 26.2556 12.6825 25.7889 12.2075Z"
              fill="white"
            />
          </svg>
        </button>

        {/* Exact AE modal sizing w-[63%] h-[80%] max-h-[80vh] flex */}
        <div
          onClick={(e) => e.stopPropagation()}
          className="bg-white rounded-lg w-[88%] lg:w-[74%] xl:w-[63%] max-w-[960px] shadow-xl h-[560px] max-h-[84vh] flex overflow-hidden"
        >
          {/* Left Form Column (48%) */}
          <div className="h-full w-[48%] flex items-center justify-center overflow-y-auto">
            <LoginFormPanel
              redirectTo={loginRedirectTo}
              onSuccess={closeLoginModal}
              onClosePopup={closeLoginModal}
              compact
            />
          </div>

          {/* Right Side Image Column (52%) — Laptop photo background + floating benefits at top */}
          <div className="w-[52%] h-full p-2">
            <LoginBenefitsPanel />
          </div>
        </div>
      </div>

      {/* Mobile Fullscreen Login Sheet matching AE header/index.js */}
      <div className="md:hidden fixed inset-0 h-screen w-full z-[100] bg-white overflow-y-auto">
        <div className="relative w-full min-h-screen flex items-center justify-center p-4">
          <button
            type="button"
            onClick={closeLoginModal}
            className="fixed right-3 top-3 border rounded-full border-orange-500 p-1 z-[110] text-[#FF6E04] bg-white cursor-pointer"
            aria-label="Close Login"
          >
            <X size={24} strokeWidth={2.5} />
          </button>

          <LoginFormPanel
            redirectTo={loginRedirectTo}
            onSuccess={closeLoginModal}
            onClosePopup={closeLoginModal}
          />
        </div>
      </div>
    </>
  );
}
