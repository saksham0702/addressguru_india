"use client";

import React, { useEffect, useState } from "react";
import { resolveMediaUrl } from "@/config/env";

/**
 * Renders only a listing's real image/logo URL via `resolveMediaUrl`.
 * Never falls back to fake default logos (like adxventure.png / bannerImg.png).
 * Shows a clean initial letter or "No Logo"/"No Image" placeholder when empty or broken.
 */
export function SafeMediaImage({
  src,
  alt,
  className = "w-full h-full object-contain",
  emptyLabel,
  fallbackTextClassName = "text-sm font-bold text-slate-400 uppercase select-none",
}: {
  src?: string | null;
  alt: string;
  className?: string;
  emptyLabel?: string;
  fallbackTextClassName?: string;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const resolved = src ? resolveMediaUrl(src, "") : "";
  if (!resolved || failed) {
    const label =
      emptyLabel !== undefined
        ? emptyLabel
        : (alt || "?").trim().charAt(0).toUpperCase() || "?";
    return <span className={fallbackTextClassName}>{label}</span>;
  }

  return (
    <img
      src={resolved}
      alt={alt}
      className={className}
      onError={() => setFailed(true)}
    />
  );
}
