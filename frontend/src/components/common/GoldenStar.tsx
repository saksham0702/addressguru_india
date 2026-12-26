"use client";

import React, { useId } from "react";

interface GoldenStarProps {
  size?: number;
  filled?: boolean;
  className?: string;
}

/**
 * Shiny metallic golden star SVG with multi-stop gold gradient & soft glow.
 */
export function GoldenStar({
  size = 15,
  filled = true,
  className = "",
}: GoldenStarProps) {
  const uid = useId().replace(/:/g, "");

  if (!filled) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        className={`shrink-0 ${className}`}
        aria-hidden="true"
      >
        <path
          d="M12 2.25l2.92 5.91 6.53.95-4.72 4.6 1.11 6.5L12 17.14l-5.84 3.07 1.11-6.5-4.72-4.6 6.53-.95L12 2.25z"
          fill="#E5E7EB"
          stroke="#D1D5DB"
          strokeWidth="1"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={`shrink-0 drop-shadow-[0_1px_2px_rgba(212,175,55,0.45)] ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`goldGrad-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFF6B3" />
          <stop offset="30%" stopColor="#FFD700" />
          <stop offset="68%" stopColor="#E5A100" />
          <stop offset="100%" stopColor="#B8860B" />
        </linearGradient>
        <linearGradient id={`goldShine-${uid}`} x1="15%" y1="0%" x2="65%" y2="85%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.8" />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.15" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d="M12 2.25l2.92 5.91 6.53.95-4.72 4.6 1.11 6.5L12 17.14l-5.84 3.07 1.11-6.5-4.72-4.6 6.53-.95L12 2.25z"
        fill={`url(#goldGrad-${uid})`}
        stroke="#C59200"
        strokeWidth="0.7"
        strokeLinejoin="round"
      />
      <path
        d="M12 2.7l2.7 5.45 4.2.62-7.1 5.1-4.8-4.5-3.45-.5 5.53-.82L12 2.7z"
        fill={`url(#goldShine-${uid})`}
      />
    </svg>
  );
}
