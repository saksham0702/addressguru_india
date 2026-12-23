"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Exact AE Forms/sucesspopup.js modal with optional redirect.
 */
export default function FormSuccessModal({
  open,
  onClose,
  title = "Submitted Successfully!",
  message,
  redirectTo = "/dashboard",
  autoRedirect = false,
  autoRedirectTime = 3500,
}: {
  open: boolean;
  onClose?: () => void;
  title?: string;
  message: string;
  redirectTo?: string;
  autoRedirect?: boolean;
  autoRedirectTime?: number;
}) {
  const router = useRouter();
  const [dismissed, setDismissed] = React.useState(false);

  useEffect(() => {
    if (open) setDismissed(false);
  }, [open]);

  useEffect(() => {
    if (open && !dismissed && autoRedirect && redirectTo) {
      const timer = setTimeout(() => {
        router.push(redirectTo);
      }, autoRedirectTime);
      return () => clearTimeout(timer);
    }
  }, [open, dismissed, autoRedirect, redirectTo, autoRedirectTime, router]);

  if (!open || dismissed) return null;

  const handleCloseOnly = () => {
    setDismissed(true);
    onClose?.();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4"
      onClick={handleCloseOnly}
    >
      <div
        className="bg-white w-[90%] max-w-md rounded-2xl shadow-2xl p-6 relative border border-orange-100"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={handleCloseOnly}
          className="absolute top-3 right-3 text-gray-400 hover:text-[#FF6E04] text-lg transition cursor-pointer"
          aria-label="Close"
        >
          ✕
        </button>

        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 flex items-center justify-center rounded-full bg-orange-100">
            <svg
              className="w-8 h-8 text-[#FF6E04]"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>

          <h2 className="text-xl font-semibold text-gray-800 mb-2">{title}</h2>
          <p className="text-gray-600 text-sm leading-relaxed">{message}</p>

          <div className="mt-5 flex justify-center gap-3">
            <button
              type="button"
              onClick={handleCloseOnly}
              className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-semibold rounded-lg transition cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                setDismissed(true);
                onClose?.();
                router.push(redirectTo);
              }}
              className="px-6 py-2.5 bg-[#FF6E04] hover:bg-[#E55A03] text-white text-sm font-semibold rounded-lg transition cursor-pointer"
            >
              Go to Dashboard
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
