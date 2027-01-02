"use client";

import React, { useState, useRef } from "react";
import { ENV, resolveMediaUrl } from "@/config/env";
import { apiClient } from "@/lib/http/apiClient";

function normalizeUploadedMediaPath(url: string): string {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:")) {
    return url;
  }
  return url.startsWith("/") ? url : `/${url}`;
}

async function uploadSingleMedia(blobOrFile: Blob | File, filename = "upload.jpg"): Promise<string> {
  const formData = new FormData();
  formData.append("file", blobOrFile, filename);
  const res = await apiClient.post<{ url: string }>("/media/single?profile=listingImage", formData);
  return normalizeUploadedMediaPath(res?.url || "");
}

async function uploadMultipleMedia(files: File[]): Promise<string[]> {
  const formData = new FormData();
  for (const f of files) {
    formData.append("files", f, f.name);
  }
  const res = await apiClient.post<Array<{ url: string }>>("/media/multiple?profile=listingImage", formData);
  if (!Array.isArray(res)) return [];
  return res.map((item) => normalizeUploadedMediaPath(item.url)).filter(Boolean);
}
import {
  UploadCloud,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Crop,
  ImagePlus,
  X,
  ZoomIn,
  ZoomOut,
  Check,
} from "lucide-react";

export interface ImageUploadSectionsProps {
  showLogo?: boolean;
  showGallery?: boolean;
  logo?: string;
  onLogoChange?: (logoDataUrl: string) => void;
  images: string[];
  onImagesChange: (nextImages: string[]) => void;
  maxImages?: number;
  logoLabel?: string;
  galleryLabel?: string;
  galleryHelperText?: string;
}

type AspectPreset = {
  label: string;
  ratio: number;
  width: number;
  height: number;
};

const MAX_IMAGE_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB max per image
const MAX_IMAGE_SIZE_LABEL = "2 MB";

const ASPECT_PRESETS: AspectPreset[] = [
  { label: "16:9 Banner", ratio: 16 / 9, width: 960, height: 540 },
  { label: "4:3 Listing", ratio: 4 / 3, width: 800, height: 600 },
  { label: "1:1 Square", ratio: 1, width: 500, height: 500 },
];

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/**
 * AE-style Image Upload + Large `870x450` Carousel Preview + Native Canvas Cropper Modal.
 * Zero external dependencies — converts local files directly to Base64 data URLs for mock/preview,
 * and can also pass File/dataURL straight to Laravel/Express Multipart FormData later.
 */
export default function ImageUploadSections({
  showLogo = true,
  showGallery = true,
  logo = "",
  onLogoChange,
  images,
  onImagesChange,
  maxImages = 10,
  logoLabel = "Business Logo / Profile Photo",
  galleryLabel = "Gallery Photos",
  galleryHelperText = "Upload crisp landscape photos (960×540 px or 800×600 px, max 10 images, PNG/JPG/WebP, max 2 MB each). First photo serves as the primary cover.",
}: ImageUploadSectionsProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [urlInput, setUrlInput] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  // Built-in Canvas Cropper state
  const [cropTarget, setCropTarget] = useState<{
    src: string;
    mode: "logo" | "gallery";
    index?: number;
  } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [preset, setPreset] = useState<AspectPreset>(ASPECT_PRESETS[0]);

  const activeIndex = images.length > 0 ? Math.min(selectedIndex, images.length - 1) : 0;

  const handleLogoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onLogoChange) return;
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      setUploadError(`Logo exceeds ${MAX_IMAGE_SIZE_LABEL}. Please upload an image under ${MAX_IMAGE_SIZE_LABEL}.`);
      e.target.value = "";
      return;
    }
    setUploadError(null);
    const dataUrl = await readFileAsDataUrl(file);
    setCropTarget({ src: dataUrl, mode: "logo" });
    setPreset(ASPECT_PRESETS[2]);
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
    e.target.value = "";
  };

  const handleGalleryFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const remainingSlots = Math.max(0, maxImages - images.length);
    if (remainingSlots <= 0) {
      setUploadError(`Maximum ${maxImages} images allowed. Remove a photo to add more.`);
      return;
    }
    const allFiles = Array.from(files);
    const oversized = allFiles.filter((f) => f.size > MAX_IMAGE_SIZE_BYTES);
    const validFiles = allFiles.filter((f) => f.size <= MAX_IMAGE_SIZE_BYTES);
    if (validFiles.length === 0) {
      setUploadError(`Each image must be ${MAX_IMAGE_SIZE_LABEL} or smaller.`);
      return;
    }
    const chosen = validFiles.slice(0, remainingSlots);
    if (oversized.length > 0) {
      setUploadError(
        `Skipped ${oversized.length} image(s) larger than ${MAX_IMAGE_SIZE_LABEL}. Max size is ${MAX_IMAGE_SIZE_LABEL} per image.`
      );
    } else if (validFiles.length > remainingSlots) {
      setUploadError(`Only ${remainingSlots} more image(s) allowed (limit ${maxImages}).`);
    } else {
      setUploadError(null);
    }

    if (!ENV.USE_MOCK_DATA) {
      setUploading(true);
      setUploadError(null);
      try {
        const uploadedUrls = await uploadMultipleMedia(chosen);
        if (uploadedUrls.length === 0) {
          setUploadError("Image upload returned no URLs. Please try PNG, JPG, or WebP files.");
          return;
        }
        const next = [...images, ...uploadedUrls];
        onImagesChange(next);
        if (images.length === 0 && next.length > 0) setSelectedIndex(0);
        return;
      } catch (err: any) {
        setUploadError(
          err?.message || `Failed to upload image(s). Please use PNG, JPG, or WebP under ${MAX_IMAGE_SIZE_LABEL}.`
        );
        return;
      } finally {
        setUploading(false);
      }
    }

    const urls = await Promise.all(chosen.map(readFileAsDataUrl));
    const next = [...images, ...urls.filter(Boolean)];
    onImagesChange(next);
    if (images.length === 0 && next.length > 0) setSelectedIndex(0);
  };

  const handleAddImageUrl = () => {
    const clean = urlInput.trim();
    if (!clean || images.length >= maxImages) return;
    const isValid = /^https?:\/\/.+/i.test(clean) || /^\/api\/v1\/media\//i.test(clean);
    if (!isValid) {
      setUploadError("Please enter a valid http:// or https:// image URL.");
      return;
    }
    setUploadError(null);
    const next = [...images, clean];
    onImagesChange(next);
    setSelectedIndex(next.length - 1);
    setUrlInput("");
  };

  const handleSetAsCover = (idx: number) => {
    if (idx <= 0 || idx >= images.length) return;
    const next = [...images];
    const [picked] = next.splice(idx, 1);
    next.unshift(picked);
    onImagesChange(next);
    setSelectedIndex(0);
  };

  const handleRemoveImage = (idx: number) => {
    const next = images.filter((_, i) => i !== idx);
    onImagesChange(next);
    if (selectedIndex >= next.length) {
      setSelectedIndex(Math.max(0, next.length - 1));
    }
  };

  const handleApplyCrop = () => {
    if (!cropTarget) return;
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = async () => {
      const canvas = document.createElement("canvas");
      canvas.width = preset.width;
      canvas.height = preset.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const scale = Math.max(canvas.width / img.width, canvas.height / img.height) * zoom;
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const dx = (canvas.width - drawW) / 2 + (offsetX / 100) * (canvas.width * 0.4);
      const dy = (canvas.height - drawH) / 2 + (offsetY / 100) * (canvas.height * 0.4);

      ctx.drawImage(img, dx, dy, drawW, drawH);
      try {
        let finalUrl = "";
        setUploadError(null);
        if (!ENV.USE_MOCK_DATA) {
          const blob = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob(resolve, "image/jpeg", 0.9)
          );
          if (blob) {
            setUploading(true);
            try {
              finalUrl = await uploadSingleMedia(blob, `${cropTarget.mode}-${Date.now()}.jpg`);
            } catch (err: any) {
              setUploadError(
                err?.message || "Failed to upload cropped image. Please try again."
              );
              setCropTarget(null);
              return;
            } finally {
              setUploading(false);
            }
          }
        }
        if (!finalUrl && ENV.USE_MOCK_DATA) {
          finalUrl = canvas.toDataURL("image/jpeg", 0.9);
        }
        if (!finalUrl) {
          setUploadError("Could not process cropped image. Please try another file.");
          setCropTarget(null);
          return;
        }
        if (cropTarget.mode === "logo") {
          onLogoChange?.(finalUrl);
        } else if (cropTarget.mode === "gallery" && typeof cropTarget.index === "number") {
          const updated = [...images];
          updated[cropTarget.index] = finalUrl;
          onImagesChange(updated);
        }
      } catch {
        setUploadError("Could not crop this image (it may be from an external domain).");
      }
      setCropTarget(null);
    };
    img.onerror = () => {
      if (ENV.USE_MOCK_DATA && cropTarget.mode === "logo") {
        onLogoChange?.(cropTarget.src);
      } else {
        setUploadError("Unable to load this image for cropping (check format or cross-origin policy).");
      }
      setCropTarget(null);
    };
    img.src = cropTarget.src;
  };

  return (
    <div className="space-y-8">
      {uploading && (
        <div className="rounded-lg bg-orange-50 border border-orange-200 px-3.5 py-2 text-xs font-semibold text-[#FF6E04]">
          Uploading image to server...
        </div>
      )}
      {uploadError && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2 text-xs font-semibold text-red-700 flex items-center justify-between gap-2">
          <span>{uploadError}</span>
          <button
            type="button"
            onClick={() => setUploadError(null)}
            className="text-red-500 hover:text-red-800 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}
      {/* Logo / Feature Avatar Section */}
      {showLogo && (
        <div className="border-b border-gray-100 pb-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="text-base font-bold text-gray-800">{logoLabel}</h3>
              <p className="text-xs text-gray-500">
                Recommended square icon (500×500 px, 1:1 ratio, max {MAX_IMAGE_SIZE_LABEL}). Displayed as 132×132 px on the listing header.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <div className="w-28 h-28 rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 flex items-center justify-center overflow-hidden relative group">
              {logo ? (
                <>
                  <img src={resolveMediaUrl(logo, "")} alt="Listing Logo" className="w-full h-full object-contain p-1.5" />
                  <button
                    type="button"
                    onClick={() => onLogoChange?.("")}
                    className="absolute top-1 right-1 bg-red-600 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition cursor-pointer"
                    aria-label="Remove logo"
                  >
                    <Trash2 size={12} />
                  </button>
                </>
              ) : (
                <ImagePlus size={28} className="text-gray-400" />
              )}
            </div>

            <div className="space-y-2">
              <input
                ref={logoInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleLogoFile}
                className="hidden"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => logoInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FF6E04] hover:bg-[#e56303] disabled:opacity-50 text-white text-xs font-semibold transition cursor-pointer shadow-xs"
                >
                  <UploadCloud size={15} />
                  <span>{logo ? "Replace Logo" : "Upload Logo"}</span>
                </button>

                {logo && (
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => {
                      setCropTarget({ src: resolveMediaUrl(logo, ""), mode: "logo" });
                      setPreset(ASPECT_PRESETS[2]);
                      setZoom(1);
                      setOffsetX(0);
                      setOffsetY(0);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-300 hover:bg-gray-50 disabled:opacity-50 text-xs font-semibold text-gray-700 transition cursor-pointer"
                  >
                    <Crop size={14} />
                    <span>Crop Logo</span>
                  </button>
                )}
              </div>
              <p className="text-[11px] text-gray-400">
                Supports PNG, JPG, WebP up to 5 MB with built-in crop tool.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Multi-Image Dropzone + AE 870x450 Carousel Stage */}
      {showGallery && (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-gray-800">
              {galleryLabel} ({images.length}/{maxImages})
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">{galleryHelperText}</p>
          </div>
        </div>

        {/* Upload Drop Area */}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            handleGalleryFiles(e.dataTransfer.files);
          }}
          className="border-2 border-dashed border-orange-300 bg-orange-50/40 hover:bg-orange-50/80 transition rounded-xl p-6 text-center"
        >
          <input
            ref={galleryInputRef}
            type="file"
            multiple
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              handleGalleryFiles(e.target.files);
              e.target.value = "";
            }}
            className="hidden"
          />

          <div className="flex flex-col items-center gap-2">
            <div className="w-12 h-12 rounded-full bg-orange-100 text-[#FF6E04] flex items-center justify-center">
              <UploadCloud size={24} />
            </div>
            <p className="text-sm font-semibold text-gray-700">
              Drag & drop photos here, or{" "}
              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                className="text-[#FF6E04] underline cursor-pointer"
              >
                browse files
              </button>
            </p>
            <p className="text-xs text-gray-500">
              Add up to {maxImages} high-resolution images to increase buyer trust by 3×
            </p>
          </div>

          {/* Optional Direct Image URL Input */}
          <div className="mt-4 max-w-md mx-auto flex gap-2">
            <input
              type="url"
              placeholder="Or paste image URL (https://...)"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              className="flex-1 bg-white border border-gray-300 rounded-lg px-3 py-1.5 text-xs outline-none focus:border-[#FF6E04]"
            />
            <button
              type="button"
              onClick={handleAddImageUrl}
              disabled={!urlInput.trim() || images.length >= maxImages}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 disabled:opacity-40 text-white text-xs font-semibold cursor-pointer"
            >
              Add URL
            </button>
          </div>
        </div>

        {/* Active 870x450 AE Stage Preview + Thumbnail Strip */}
        {images.length > 0 && (
          <div className="space-y-3">
            <div className="relative max-w-[870px] mx-auto w-full aspect-[870/450] rounded-xl overflow-hidden bg-slate-100 border border-gray-200 shadow-xs">
              <img
                src={resolveMediaUrl(images[activeIndex], "")}
                alt={`Preview ${activeIndex + 1}`}
                className="w-full h-full object-cover"
              />

              {/* Top Toolbar over Preview */}
              <div className="absolute top-3 right-3 flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-full bg-black/65 text-white text-[11px] font-semibold">
                  {activeIndex === 0 ? "Cover Photo" : `Photo ${activeIndex + 1} of ${images.length}`}
                </span>
                {activeIndex > 0 && (
                  <button
                    type="button"
                    onClick={() => handleSetAsCover(activeIndex)}
                    className="bg-white/95 hover:bg-white text-gray-800 px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1 shadow-sm cursor-pointer"
                  >
                    Set as Cover
                  </button>
                )}
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => {
                    setCropTarget({ src: resolveMediaUrl(images[activeIndex], ""), mode: "gallery", index: activeIndex });
                    setPreset(ASPECT_PRESETS[0]);
                    setZoom(1);
                    setOffsetX(0);
                    setOffsetY(0);
                  }}
                  className="bg-white/95 hover:bg-white disabled:opacity-50 text-gray-800 px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1 shadow-sm cursor-pointer"
                >
                  <Crop size={13} /> Crop
                </button>
                <button
                  type="button"
                  onClick={() => handleRemoveImage(activeIndex)}
                  className="bg-red-600/95 hover:bg-red-700 text-white p-1.5 rounded-lg shadow-sm cursor-pointer"
                  aria-label="Delete photo"
                >
                  <Trash2 size={14} />
                </button>
              </div>

              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedIndex((prev) => (prev - 1 + images.length) % images.length)
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/55 hover:bg-black/75 text-white flex items-center justify-center cursor-pointer"
                    aria-label="Previous image"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedIndex((prev) => (prev + 1) % images.length)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/55 hover:bg-black/75 text-white flex items-center justify-center cursor-pointer"
                    aria-label="Next image"
                  >
                    <ChevronRight size={18} />
                  </button>
                </>
              )}
            </div>

            {/* Thumbnail Filmstrip */}
            <div className="flex items-center gap-2.5 overflow-x-auto pb-1 max-w-[870px] mx-auto">
              {images.map((imgSrc, idx) => (
                <div
                  key={`${idx}-${imgSrc.slice(0, 24)}`}
                  onClick={() => setSelectedIndex(idx)}
                  className={`relative w-24 h-16 shrink-0 rounded-lg overflow-hidden cursor-pointer border-2 transition ${
                    idx === activeIndex
                      ? "border-[#FF6E04] ring-2 ring-orange-200"
                      : "border-gray-200 opacity-80 hover:opacity-100"
                  }`}
                >
                  <img src={resolveMediaUrl(imgSrc, "")} alt={`Thumb ${idx + 1}`} className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemoveImage(idx);
                    }}
                    className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/70 hover:bg-red-600 text-white flex items-center justify-center text-[10px]"
                    aria-label="Remove thumbnail"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      )}

      {/* Native HTML5 Canvas Crop Modal */}
      {cropTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden border border-gray-200">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100">
              <h3 className="text-sm font-bold text-gray-800 flex items-center gap-2">
                <Crop size={16} className="text-[#FF6E04]" /> Adjust & Crop Image
              </h3>
              <button
                type="button"
                onClick={() => setCropTarget(null)}
                className="p-1 text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Aspect Ratio Presets */}
              <div className="flex flex-wrap gap-2">
                {ASPECT_PRESETS.map((ap) => (
                  <button
                    key={ap.label}
                    type="button"
                    onClick={() => setPreset(ap)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold border cursor-pointer transition ${
                      preset.label === ap.label
                        ? "bg-orange-50 border-[#FF6E04] text-[#FF6E04]"
                        : "bg-white border-gray-300 text-gray-600"
                    }`}
                  >
                    {ap.label}
                  </button>
                ))}
              </div>

              {/* Crop Viewport Preview */}
              <div className="w-full bg-slate-900 rounded-xl flex items-center justify-center overflow-hidden p-4 max-h-72">
                <div
                  className="relative overflow-hidden border-2 border-[#FF6E04] shadow-lg bg-white"
                  style={{
                    aspectRatio: String(preset.ratio),
                    width: preset.ratio >= 1 ? "100%" : "220px",
                    maxHeight: "240px",
                  }}
                >
                  <img
                    src={cropTarget.src}
                    alt="Crop preview"
                    className="w-full h-full object-cover select-none"
                    style={{
                      transform: `scale(${zoom}) translate(${offsetX}%, ${offsetY}%)`,
                      transformOrigin: "center center",
                    }}
                  />
                </div>
              </div>

              {/* Zoom & Position Sliders */}
              <div className="space-y-2.5 text-xs text-gray-600">
                <div className="flex items-center gap-3">
                  <ZoomOut size={14} />
                  <span className="w-14 font-medium">Zoom</span>
                  <input
                    type="range"
                    min="1"
                    max="2.5"
                    step="0.05"
                    value={zoom}
                    onChange={(e) => setZoom(parseFloat(e.target.value))}
                    className="flex-1 accent-[#FF6E04]"
                  />
                  <ZoomIn size={14} />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center gap-2">
                    <span className="w-10 font-medium">Pan X</span>
                    <input
                      type="range"
                      min="-35"
                      max="35"
                      step="1"
                      value={offsetX}
                      onChange={(e) => setOffsetX(parseInt(e.target.value, 10))}
                      className="flex-1 accent-[#FF6E04]"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-10 font-medium">Pan Y</span>
                    <input
                      type="range"
                      min="-35"
                      max="35"
                      step="1"
                      value={offsetY}
                      onChange={(e) => setOffsetY(parseInt(e.target.value, 10))}
                      className="flex-1 accent-[#FF6E04]"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-gray-50 border-t border-gray-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCropTarget(null)}
                className="px-4 py-2 rounded-lg border border-gray-300 text-xs font-semibold text-gray-700 hover:bg-white cursor-pointer"
              >
                Skip / Cancel
              </button>
              <button
                type="button"
                onClick={handleApplyCrop}
                className="px-4 py-2 rounded-lg bg-[#FF6E04] hover:bg-[#e56303] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Check size={14} /> Apply Crop
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
