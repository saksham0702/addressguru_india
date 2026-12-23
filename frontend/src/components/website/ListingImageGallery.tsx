"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { resolveMediaUrl } from "@/config/env";

interface ListingImageGalleryProps {
  images: string[];
  title: string;
  mode?: "grid" | "slider";
  compact?: boolean;
  className?: string;
}

const FALLBACK_GALLERY_IMAGE = "/assets/bannerImg.png";

/**
 * Shared AE-exact Image Gallery:
 * - Desktop `grid` mode: exact AE FullWidthGallery.js (5+ images ONLY -> 65%/35% 2x2 collage); 1-4 images -> slider
 * - Slider mode / Mobile: exact AE SliderCard.js (16:9 stage, 2px gray-200 border, circle chevrons, flat #ff7a00 / #ffffff bars)
 * - Lightbox: exact AE FullWidthGallery lightbox (bg-black/90, Escape/Arrow keys, dot bar + thumbnail strip)
 */
export function ListingImageGallery({
  images,
  title,
  mode = "grid",
  compact = false,
  className = "",
}: ListingImageGalleryProps) {
  const safeImages = useMemo(() => {
    const cleaned = (images || [])
      .filter((src) => typeof src === "string" && src.trim().length > 0)
      .map((src) => resolveMediaUrl(src, FALLBACK_GALLERY_IMAGE));
    return cleaned.length > 0 ? cleaned : [FALLBACK_GALLERY_IMAGE];
  }, [images]);

  const [slideIndex, setSlideIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  useEffect(() => {
    setSlideIndex(0);
    setLightboxIndex(0);
    setLightboxOpen(false);
  }, [safeImages]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxOpen(false);
      } else if (e.key === "ArrowRight") {
        setLightboxIndex((prev) => (prev + 1) % safeImages.length);
      } else if (e.key === "ArrowLeft") {
        setLightboxIndex((prev) => (prev - 1 + safeImages.length) % safeImages.length);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [lightboxOpen, safeImages.length]);

  const openLightboxAt = (index: number) => {
    const bounded = Math.max(0, Math.min(index, safeImages.length - 1));
    setLightboxIndex(bounded);
    setLightboxOpen(true);
  };

  const prevSlide = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSlideIndex((prev) => (prev - 1 + safeImages.length) % safeImages.length);
  };

  const nextSlide = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSlideIndex((prev) => (prev + 1) % safeImages.length);
  };

  const renderTile = (
    src: string,
    idx: number,
    overlayExtraCount?: number
  ) => (
    <div
      key={`${src}-${idx}`}
      onClick={() => openLightboxAt(idx)}
      className="relative rounded-xl overflow-hidden cursor-pointer group bg-gray-100 h-full w-full"
    >
      <img
        src={src}
        alt={`${title}-${idx + 1}`}
        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
      />
      {overlayExtraCount && overlayExtraCount > 0 ? (
        <div
          className="absolute inset-0 bg-black/55 flex flex-col items-center justify-center rounded-xl cursor-pointer"
          onClick={(e) => {
            e.stopPropagation();
            openLightboxAt(idx);
          }}
        >
          <span className="text-white text-2xl font-medium">+{overlayExtraCount}</span>
          <span className="text-white/70 text-xs mt-0.5">more photos</span>
        </div>
      ) : null}
    </div>
  );

  return (
    <>
      <div className={`w-full ${className}`}>
        {/* ─── DESKTOP GRID GALLERY (AE FullWidthGallery / PropertyImageGallery) ─── */}
        {mode === "grid" && (
          <div className="hidden md:block w-full">
            {safeImages.length >= 5 ? (
              <div
                className={`grid grid-cols-[minmax(0,65fr)_minmax(0,35fr)] gap-2 ${
                  compact ? "h-[210px] md:h-[280px]" : "h-[300px] md:h-[420px]"
                }`}
              >
                {renderTile(safeImages[0], 0)}
                <div className="grid grid-cols-2 grid-rows-2 gap-2 h-full">
                  {safeImages
                    .slice(1, 5)
                    .map((img, i) =>
                      renderTile(
                        img,
                        i + 1,
                        i === 3 && safeImages.length > 5
                          ? safeImages.length - 4
                          : undefined
                      )
                    )}
                </div>
              </div>
            ) : (
              /* Slider view for 1-4 images (grid view only appears when 5+ images exist) */
              <div
                onClick={() => openLightboxAt(slideIndex)}
                className={`relative w-full aspect-[16/9] border-2 border-[#e5e7eb] rounded-lg overflow-hidden bg-[#f3f4f6] cursor-pointer ${
                  compact ? "max-h-[240px] md:max-h-[320px]" : "max-h-[450px]"
                }`}
              >
                <img
                  src={safeImages[slideIndex]}
                  alt={`${title}-${slideIndex + 1}`}
                  className="w-full h-full object-cover"
                />
                {safeImages.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={prevSlide}
                      aria-label="Previous image"
                      className="absolute left-3 top-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-full bg-black/60 hover:bg-black/80 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5 text-white" strokeWidth={2.5} />
                    </button>
                    <button
                      type="button"
                      onClick={nextSlide}
                      aria-label="Next image"
                      className="absolute right-3 top-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-full bg-black/60 hover:bg-black/80 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-3.5 h-3.5 text-white" strokeWidth={2.5} />
                    </button>
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="absolute bottom-3 left-0 right-0 flex justify-center items-center gap-[5px] z-20"
                    >
                      {safeImages.map((_, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setSlideIndex(i)}
                          aria-label={`Slide ${i + 1}`}
                          className={`h-[3px] transition-all cursor-pointer ${
                            i === slideIndex
                              ? "w-[28px] bg-white"
                              : "w-[20px] bg-[#ff7a00]"
                          }`}
                        />
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {/* ─── SLIDER CARD (AE SliderCard.js — mobile in grid mode, or all viewports in slider mode) ─── */}
        <div className={mode === "grid" ? "md:hidden" : "block"}>
          <div
            onClick={() => openLightboxAt(slideIndex)}
            className={`relative w-full aspect-[16/9] border-2 border-[#e5e7eb] rounded-lg overflow-hidden bg-[#f3f4f6] select-none cursor-pointer ${
              compact ? "max-h-[240px] md:max-h-[320px]" : "max-h-[450px]"
            }`}
          >
            <img
              src={safeImages[slideIndex]}
              alt={`${title}-${slideIndex + 1}`}
              className="w-full h-full object-cover"
            />

            {safeImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={prevSlide}
                  aria-label="Previous image"
                  className="absolute left-3 top-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-full bg-black/60 hover:bg-black/80 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5 text-white" strokeWidth={2.5} />
                </button>
                <button
                  type="button"
                  onClick={nextSlide}
                  aria-label="Next image"
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-full bg-black/60 hover:bg-black/80 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5 text-white" strokeWidth={2.5} />
                </button>

                {/* Exact AE SliderCard rectangular dots */}
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute bottom-3 left-0 right-0 flex justify-center items-center gap-[5px] z-20"
                >
                  {safeImages.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setSlideIndex(i)}
                      aria-label={`Go to slide ${i + 1}`}
                      className={`h-[3px] transition-all duration-300 cursor-pointer ${
                        i === slideIndex
                          ? "w-[28px] bg-white"
                          : "w-[20px] bg-[#ff7a00]"
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ─── AE FullWidthGallery LIGHTBOX ─── */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-[1000] bg-black/90 flex flex-col items-center justify-center select-none"
          onClick={() => setLightboxOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={`${title} image gallery`}
        >
          <button
            type="button"
            className="absolute top-4 right-5 text-white w-10 h-10 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 transition cursor-pointer"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close gallery"
          >
            <X className="w-5 h-5" />
          </button>

          <div
            className="relative w-[85vw] max-w-4xl h-[65vh] rounded-xl overflow-hidden flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={safeImages[lightboxIndex]}
              alt={`${title}-${lightboxIndex + 1}`}
              className="max-w-full max-h-full object-contain"
            />
          </div>

          <div
            className="flex items-center gap-5 mt-5"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="text-white w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 transition flex items-center justify-center text-xl cursor-pointer"
              onClick={() =>
                setLightboxIndex((prev) => (prev - 1 + safeImages.length) % safeImages.length)
              }
              aria-label="Previous photo"
            >
              ‹
            </button>
            <span className="text-white/60 text-sm min-w-[60px] text-center">
              {lightboxIndex + 1} / {safeImages.length}
            </span>
            <button
              type="button"
              className="text-white w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 transition flex items-center justify-center text-xl cursor-pointer"
              onClick={() => setLightboxIndex((prev) => (prev + 1) % safeImages.length)}
              aria-label="Next photo"
            >
              ›
            </button>
          </div>

          {safeImages.length > 1 && (
            <>
              <div
                className="flex gap-1.5 mt-3"
                onClick={(e) => e.stopPropagation()}
              >
                {safeImages.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    className={`w-2 h-2 rounded-full transition cursor-pointer ${
                      i === lightboxIndex ? "bg-white" : "bg-white/30"
                    }`}
                    onClick={() => setLightboxIndex(i)}
                    aria-label={`View photo ${i + 1}`}
                  />
                ))}
              </div>

              <div
                className="flex gap-2 mt-4 overflow-x-auto max-w-[85vw] pb-1"
                onClick={(e) => e.stopPropagation()}
              >
                {safeImages.map((img, i) => (
                  <div
                    key={`thumb-${i}`}
                    className={`relative w-16 h-11 rounded-md overflow-hidden flex-shrink-0 cursor-pointer transition-all ${
                      i === lightboxIndex
                        ? "opacity-100 ring-2 ring-white"
                        : "opacity-50 hover:opacity-75"
                    }`}
                    onClick={() => setLightboxIndex(i)}
                  >
                    <img
                      src={img}
                      alt={`${title} thumbnail ${i + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}
