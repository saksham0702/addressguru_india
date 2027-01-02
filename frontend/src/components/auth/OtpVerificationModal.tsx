"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowLeft, CheckCircle2, Loader2, ShieldAlert } from "lucide-react";

const OTP_LENGTH = 6;

interface OtpVerificationModalProps {
  isOpen: boolean;
  email: string;
  initialDevOtp?: string | null;
  onClose: () => void;
  onVerify: (otpCode: string) => Promise<void>;
  onResend: () => Promise<{ devOtp?: string } | void>;
}

/**
 * Seamless 6-digit Email OTP verification modal modeled on AddressGuru UAE's OTPPopup.js,
 * enhanced with paste support, keyboard navigation, inline errors, and a 60s resend timer.
 */
export default function OtpVerificationModal({
  isOpen,
  email,
  initialDevOtp = null,
  onClose,
  onVerify,
  onResend,
}: OtpVerificationModalProps) {
  const [digits, setDigits] = useState<string[]>(Array(OTP_LENGTH).fill(""));
  const [timer, setTimer] = useState(60);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [devOtp, setDevOtp] = useState<string | null>(initialDevOtp);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (!isOpen) return;
    setDigits(Array(OTP_LENGTH).fill(""));
    setTimer(60);
    setErrorMsg("");
    setStatusMsg("");
    setDevOtp(initialDevOtp);
    const t = setTimeout(() => {
      inputRefs.current[0]?.focus();
    }, 60);
    return () => clearTimeout(t);
  }, [isOpen, email, initialDevOtp]);

  useEffect(() => {
    if (!isOpen || timer <= 0) return;
    const interval = setInterval(() => {
      setTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [isOpen, timer]);

  if (!isOpen) return null;

  const code = digits.join("");
  const canResend = timer === 0 && !resending && !verifying;

  const handleDigitChange = (rawValue: string, index: number) => {
    const cleaned = rawValue.replace(/\D/g, "");
    if (!cleaned) {
      const next = [...digits];
      next[index] = "";
      setDigits(next);
      return;
    }

    // Handle typing or mobile SMS/email autofill entering multiple digits
    const next = [...digits];
    if (cleaned.length > 1) {
      const chars = cleaned.slice(0, OTP_LENGTH).split("");
      for (let i = 0; i < OTP_LENGTH; i++) {
        next[i] = chars[i] || "";
      }
      setDigits(next);
      setErrorMsg("");
      const focusIdx = Math.min(chars.length, OTP_LENGTH - 1);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    next[index] = cleaned;
    setDigits(next);
    setErrorMsg("");
    if (index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, OTP_LENGTH);
    if (!pasted) return;
    const next = Array(OTP_LENGTH).fill("");
    for (let i = 0; i < pasted.length; i++) {
      next[i] = pasted[i];
    }
    setDigits(next);
    setErrorMsg("");
    const focusIdx = Math.min(pasted.length, OTP_LENGTH - 1);
    inputRefs.current[focusIdx]?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length !== OTP_LENGTH) {
      setErrorMsg("Please enter all 6 digits of your verification code.");
      return;
    }
    setErrorMsg("");
    setStatusMsg("");
    setVerifying(true);
    try {
      await onVerify(code);
    } catch (err: any) {
      setErrorMsg(err?.message || "Invalid or expired OTP. Please try again.");
    } finally {
      setVerifying(false);
    }
  };

  const handleResendClick = async () => {
    if (!canResend) return;
    setErrorMsg("");
    setStatusMsg("");
    setResending(true);
    try {
      const res = await onResend();
      setDigits(Array(OTP_LENGTH).fill(""));
      setTimer(60);
      setStatusMsg("A fresh 6-digit OTP has been sent to your email.");
      if (res && typeof res === "object" && res.devOtp) {
        setDevOtp(res.devOtp);
      }
      setTimeout(() => inputRefs.current[0]?.focus(), 50);
    } catch (err: any) {
      const msg = String(err?.message || "Could not resend OTP. Please try again.");
      setErrorMsg(msg);
      const waitMatch = msg.match(/wait\s+(\d+)\s+second/i);
      if (waitMatch) {
        setTimer(Number(waitMatch[1]));
      }
    } finally {
      setResending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-gradient-to-br from-slate-900/45 via-orange-950/30 to-orange-500/45 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="otp-modal-title"
    >
      <div className="w-full max-w-[420px] bg-white rounded-3xl shadow-2xl border border-orange-100 p-6 sm:p-8 text-center relative animate-drop">
        <button
          type="button"
          onClick={onClose}
          disabled={verifying}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FF6E04] hover:underline absolute left-6 top-5 cursor-pointer disabled:opacity-50"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Register
        </button>

        <div className="flex justify-center mt-5 mb-3">
          <img
            src="/assets/register/otp.svg"
            alt="Email OTP verification"
            width={88}
            height={88}
            className="h-20 w-20 object-contain"
          />
        </div>

        <h2 id="otp-modal-title" className="text-xl sm:text-2xl font-bold text-gray-900">
          OTP Verification
        </h2>
        <p className="text-xs sm:text-sm text-gray-500 mt-1.5">
          Enter the 6-digit verification code sent to
        </p>
        <p className="inline-block mt-1.5 px-3 py-1 rounded-full bg-orange-50 border border-orange-100 text-xs font-semibold text-gray-800 max-w-full truncate">
          {email}
        </p>

        {devOtp && (
          <p className="mt-3 text-[11px] bg-amber-50 border border-amber-200 text-amber-800 rounded-lg px-3 py-1.5">
            Dev Mode (SMTP not configured): <strong>{devOtp}</strong>
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* 6 Separate Digit Inputs matching AE OTPPopup */}
          <div className="flex justify-center gap-2 sm:gap-2.5">
            {digits.map((digit, index) => (
              <input
                key={index}
                ref={(el) => {
                  inputRefs.current[index] = el;
                }}
                type="text"
                inputMode="numeric"
                autoComplete={index === 0 ? "one-time-code" : "off"}
                maxLength={6}
                value={digit}
                onChange={(e) => handleDigitChange(e.target.value, index)}
                onPaste={handlePaste}
                onKeyDown={(e) => handleKeyDown(e, index)}
                aria-label={`OTP digit ${index + 1}`}
                className={`w-11 h-12 sm:w-12 sm:h-13 rounded-xl border-2 text-center text-lg sm:text-xl font-bold tabular-nums outline-none transition ${
                  errorMsg
                    ? "border-red-300 bg-red-50/40 text-red-700 focus:border-red-500"
                    : digit
                      ? "border-[#FF6E04] bg-orange-50/40 text-gray-900"
                      : "border-gray-200 bg-gray-50/60 text-gray-900 focus:border-[#FF6E04] focus:bg-white focus:ring-2 focus:ring-orange-100"
                }`}
              />
            ))}
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2 text-left text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2.5">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-red-500" />
              <span>{errorMsg}</span>
            </div>
          )}

          {statusMsg && (
            <div className="flex items-start gap-2 text-left text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
              <span>{statusMsg}</span>
            </div>
          )}

          <div className="text-xs text-gray-600 pt-1">
            <p className="font-medium">Didn&apos;t receive the OTP code?</p>
            <div className="mt-1 flex items-center justify-center gap-2">
              {timer > 0 && (
                <span className="text-gray-400 font-semibold tabular-nums">
                  00:{String(timer).padStart(2, "0")} sec
                </span>
              )}
              <button
                type="button"
                disabled={!canResend}
                onClick={handleResendClick}
                className={`font-semibold transition ${
                  canResend
                    ? "text-[#FF6E04] hover:underline cursor-pointer"
                    : "text-gray-400 cursor-not-allowed"
                }`}
              >
                {resending ? "Sending..." : "Resend Code"}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={verifying || code.length !== OTP_LENGTH}
            className="w-full py-3 rounded-xl bg-[#FF6E04] hover:bg-orange-600 disabled:bg-orange-300 text-white font-bold text-sm uppercase tracking-wide shadow-sm transition flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
          >
            {verifying ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Verifying...
              </>
            ) : (
              "Verify & Continue"
            )}
          </button>

          <p className="text-[11px] text-gray-400">
            Code expires in 10 minutes. Check your Spam / Promotions folder too.
          </p>
        </form>
      </div>
    </div>
  );
}
