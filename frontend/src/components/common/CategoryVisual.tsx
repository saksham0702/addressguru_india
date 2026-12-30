"use client";

import React, { useState } from "react";
import { resolveMediaUrl } from "@/config/env";

function isImagePath(val: string): boolean {
  const s = val.trim();
  return (
    s.startsWith("http://") ||
    s.startsWith("https://") ||
    s.startsWith("/") ||
    s.startsWith("data:image/") ||
    /\.(png|jpe?g|webp|gif|svg|avif)$/i.test(s)
  );
}

export function extractInlineSvg(val?: string | null): string | null {
  if (!val) return null;
  const cleaned = val
    .replace(/^\s*<\?xml[\s\S]*?\?>/i, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .trim();
  if (!cleaned) return null;
  return /<svg[\s>]/i.test(cleaned) ? cleaned : null;
}

interface CategoryVisualProps {
  name: string;
  image?: string | null;
  iconPng?: string | null;
  iconSvg?: string | null;
  icon?: string | null;
  imgClassName?: string;
  iconClassName?: string;
  emojiClassName?: string;
}

/**
 * Renders ONLY real category visuals from the database:
 * 1) Uploaded/remote image (`image` or `iconPng`),
 * 2) Admin-entered inline SVG markup (`iconSvg` or `<svg...>` inside `icon`),
 * 3) Neutral minimal monogram letter placeholder when neither exists.
 * Never renders dummy stock icons or raw legacy FontAwesome strings.
 */
export function CategoryVisual({
  name,
  image,
  iconPng,
  iconSvg,
  icon,
  imgClassName = "w-10 h-10 object-contain",
  iconClassName = "w-6 h-6 text-[#FF6E04]",
}: CategoryVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const inlineSvg = extractInlineSvg(iconSvg);
  if (inlineSvg) {
    return (
      <span
        className={`inline-flex items-center justify-center [&>svg]:w-full [&>svg]:h-full ${iconClassName}`}
        dangerouslySetInnerHTML={{ __html: inlineSvg }}
      />
    );
  }

  const svgStr = (iconSvg || "").trim();
  const imageSource = (image || iconPng || "").trim();
  if (imageSource && !imgFailed) {
    return (
      <img
        src={resolveMediaUrl(imageSource, "")}
        alt={name}
        className={imgClassName}
        onError={() => setImgFailed(true)}
      />
    );
  }

  if (svgStr && isImagePath(svgStr) && !imgFailed) {
    return (
      <img
        src={resolveMediaUrl(svgStr, "")}
        alt={name}
        className={imgClassName}
        onError={() => setImgFailed(true)}
      />
    );
  }

  const iconStr = (icon || "").trim();
  if (iconStr) {
    const iconInlineSvg = extractInlineSvg(iconStr);
    if (iconInlineSvg) {
      return (
        <span
          className={`inline-flex items-center justify-center [&>svg]:w-full [&>svg]:h-full ${iconClassName}`}
          dangerouslySetInnerHTML={{ __html: iconInlineSvg }}
        />
      );
    }
    if (isImagePath(iconStr) && !imgFailed) {
      return (
        <img
          src={resolveMediaUrl(iconStr, "")}
          alt={name}
          className={imgClassName}
          onError={() => setImgFailed(true)}
        />
      );
    }
  }

  const initial = (name || "?").trim().charAt(0).toUpperCase() || "?";
  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-center justify-center rounded-lg bg-slate-100/80 border border-slate-200/80 text-slate-600 font-bold text-sm select-none ${iconClassName}`}
    >
      {initial}
    </span>
  );
}
