"use client";

import React, { useState } from "react";
import CountryCodePhoneInput from "@/components/common/CountryCodePhoneInput";
import { cleanAndFormatPhone } from "@/utils/phone";
import { Upload, Plus, X } from "lucide-react";

export function InputWithTitle({
  title,
  placeholder,
  value,
  onChange,
  required = false,
  isTextarea = false,
  error,
  type = "text",
  className = "",
}: {
  title: string;
  placeholder?: string;
  value?: string | number;
  onChange?: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  required?: boolean;
  isTextarea?: boolean;
  error?: string;
  type?: string;
  className?: string;
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label className="text-xs font-semibold text-slate-700">
        {title} {required && <span className="text-red-500">*</span>}
      </label>
      {isTextarea ? (
        <textarea
          rows={4}
          placeholder={placeholder}
          value={value ?? ""}
          onChange={onChange}
          className={`w-full px-3.5 py-2.5 text-sm bg-white border rounded-lg outline-none focus:ring-2 focus:ring-[#ff6e04] transition-all resize-y ${
            error ? "border-red-400 ring-1 ring-red-300" : "border-slate-300"
          }`}
        />
      ) : (
        <input
          type={type}
          placeholder={placeholder}
          value={value ?? ""}
          onChange={onChange}
          className={`w-full px-3.5 py-2 text-sm bg-white border rounded-lg outline-none focus:ring-2 focus:ring-[#ff6e04] transition-all ${
            error ? "border-red-400 ring-1 ring-red-300" : "border-slate-300"
          }`}
        />
      )}
      {error && <span className="text-xs text-red-500 font-medium">{error}</span>}
    </div>
  );
}

export function SelectField({
  title,
  value,
  onChange,
  options,
  required = false,
  error,
  className = "",
}: {
  title: string;
  value: string;
  onChange: (val: string) => void;
  options: { label: string; value: string }[];
  required?: boolean;
  error?: string;
  className?: string;
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label className="text-xs font-semibold text-slate-700">
        {title} {required && <span className="text-red-500">*</span>}
      </label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full px-3.5 py-2 text-sm bg-white border rounded-lg outline-none focus:ring-2 focus:ring-[#ff6e04] cursor-pointer ${
          error ? "border-red-400 ring-1 ring-red-300" : "border-slate-300"
        }`}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error && <span className="text-xs text-red-500 font-medium">{error}</span>}
    </div>
  );
}

export function PhoneInputField({
  title = "Mobile Number",
  countryCode = "+91",
  value = "",
  onCountryCodeChange,
  onChange,
  placeholder,
  error,
  required = false,
}: {
  title?: string;
  countryCode?: string;
  value?: string;
  onCountryCodeChange?: (code: string) => void;
  onChange?: (val: string) => void;
  placeholder?: string;
  error?: string;
  required?: boolean;
}) {
  return (
    <CountryCodePhoneInput
      label={title}
      required={required}
      countryCode={countryCode}
      setCountryCode={(code) => {
        onCountryCodeChange?.(code);
        if (onChange && value) {
          onChange(cleanAndFormatPhone(value, code));
        }
      }}
      value={value}
      onValueChange={(digits) => onChange?.(digits)}
      placeholder={placeholder}
      error={error}
    />
  );
}

export function DynamicTagInput({
  title,
  placeholder = "Add item and press Enter...",
  items,
  onChange,
}: {
  title: string;
  placeholder?: string;
  items: string[];
  onChange: (next: string[]) => void;
}) {
  const [draft, setDraft] = useState("");

  const addItem = () => {
    const val = draft.trim();
    if (!val || items.includes(val)) return;
    onChange([...items, val]);
    setDraft("");
  };

  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-semibold text-slate-700">{title}</label>
      <div className="flex gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addItem();
            }
          }}
          placeholder={placeholder}
          className="flex-1 px-3.5 py-2 text-xs bg-white border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-[#ff6e04]"
        />
        <button
          type="button"
          onClick={addItem}
          className="px-3 py-2 bg-orange-50 hover:bg-orange-100 text-[#ff6e04] border border-orange-200 rounded-lg text-xs font-bold flex items-center gap-1"
        >
          <Plus className="w-3.5 h-3.5" /> Add
        </button>
      </div>
      {items.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-1">
          {items.map((item, i) => (
            <span
              key={i}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-medium"
            >
              {item}
              <button
                type="button"
                onClick={() => onChange(items.filter((_, idx) => idx !== i))}
                className="text-slate-400 hover:text-red-500"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function ImageUploadArea({
  title = "Upload Images",
  images = [],
  onImagesChange,
}: {
  title?: string;
  images?: string[];
  onImagesChange?: (imgs: string[]) => void;
}) {
  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const urls: string[] = [];
    for (let i = 0; i < files.length; i++) {
      urls.push(URL.createObjectURL(files[i]));
    }
    if (onImagesChange) onImagesChange([...images, ...urls]);
  };

  const removeImg = (index: number) => {
    if (onImagesChange) onImagesChange(images.filter((_, i) => i !== index));
  };

  return (
    <div className="flex flex-col gap-2">
      <label className="text-xs font-semibold text-slate-700">{title}</label>
      <div className="border-2 border-dashed border-slate-300 hover:border-[#ff6e04] rounded-xl p-6 text-center bg-slate-50/50 hover:bg-orange-50/30 transition-all cursor-pointer relative">
        <input
          type="file"
          accept="image/*"
          multiple
          onChange={handleFile}
          className="absolute inset-0 opacity-0 cursor-pointer"
        />
        <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
        <p className="text-xs font-semibold text-slate-700">Click to upload or drag and drop images</p>
        <p className="text-[11px] text-slate-400 mt-1">PNG, JPG, WEBP up to 5MB</p>
      </div>

      {images.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-2">
          {images.map((img, idx) => (
            <div key={idx} className="relative group rounded-lg overflow-hidden border border-slate-200 aspect-video">
              <img src={img} alt={`Upload ${idx + 1}`} className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={() => removeImg(idx)}
                className="absolute top-1 right-1 bg-red-600 text-white w-5 h-5 flex items-center justify-center rounded-full text-[10px] opacity-0 group-hover:opacity-100 transition-opacity"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
