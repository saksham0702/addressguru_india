"use client";

import React, { useState, useEffect, useRef } from "react";
import { Phone } from "lucide-react";
import {
  COUNTRY_CODES,
  DEFAULT_COUNTRY_CODE,
  cleanAndFormatPhone,
  getPhoneLengthRules,
  getPhoneMaxLength,
} from "@/utils/phone";

export interface CountryCodePhoneInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value"> {
  value: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  /** Optional direct value callback returning cleaned digits */
  onValueChange?: (digits: string) => void;
  countryCode?: string;
  setCountryCode?: (code: string) => void;
  /** Alias for setCountryCode */
  onCountryCodeChange?: (code: string) => void;
  error?: string;
  placeholder?: string;
  variant?: "bordered" | "admin";
  rounded?: string;
  label?: string;
  required?: boolean;
  /** Strips non-digits and clamps to country digit rules automatically (default: true) */
  autoClean?: boolean;
}

/**
 * Reusable searchable country-code phone input ported from addressguru-ae.
 * Defaults to India (+91, 10 digits) while enforcing per-country maxLength rules.
 */
export default function CountryCodePhoneInput({
  value = "",
  onChange,
  onValueChange,
  countryCode = DEFAULT_COUNTRY_CODE,
  setCountryCode,
  onCountryCodeChange,
  error,
  placeholder,
  variant = "bordered",
  maxLength,
  disabled = false,
  className = "",
  rounded = "rounded-lg",
  label,
  required = false,
  autoClean = true,
  ...props
}: CountryCodePhoneInputProps) {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [dropUp, setDropUp] = useState(false);

  const activeCode = countryCode || DEFAULT_COUNTRY_CODE;
  const effectiveMaxLength = maxLength ?? getPhoneMaxLength(activeCode);
  const rules = getPhoneLengthRules(activeCode);
  const resolvedPlaceholder = placeholder || rules.placeholder;

  const selected =
    COUNTRY_CODES.find((c) => c.code === activeCode) || COUNTRY_CODES[0];

  const filtered = COUNTRY_CODES.filter(
    (c) =>
      c.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.country.toLowerCase().includes(searchQuery.toLowerCase())
  );

  useEffect(() => {
    if (open && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      setDropUp(spaceBelow < 260);
    }
  }, [open]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
        setSearchQuery("");
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    if (open && searchRef.current) {
      const timer = setTimeout(() => searchRef.current?.focus(), 50);
      return () => clearTimeout(timer);
    }
  }, [open]);

  const handleSelectCountry = (nextCode: string) => {
    setCountryCode?.(nextCode);
    onCountryCodeChange?.(nextCode);
    if (value) {
      const reCleaned = cleanAndFormatPhone(value, nextCode);
      onValueChange?.(reCleaned);
    }
    setOpen(false);
    setSearchQuery("");
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!autoClean) {
      onChange?.(e);
      onValueChange?.(e.target.value);
      return;
    }
    const cleaned = cleanAndFormatPhone(e.target.value, activeCode);
    const syntheticEvent = {
      ...e,
      target: { ...e.target, value: cleaned, name: e.target.name },
      currentTarget: { ...e.currentTarget, value: cleaned, name: e.currentTarget.name },
    } as React.ChangeEvent<HTMLInputElement>;
    onChange?.(syntheticEvent);
    onValueChange?.(cleaned);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    if (!autoClean) return;
    e.preventDefault();
    const pasted = e.clipboardData?.getData("text") || "";
    const cleaned = cleanAndFormatPhone(pasted, activeCode);
    const inputEl = e.currentTarget;
    const syntheticEvent = {
      target: Object.assign(inputEl, { value: cleaned }),
      currentTarget: Object.assign(inputEl, { value: cleaned }),
    } as React.ChangeEvent<HTMLInputElement>;
    onChange?.(syntheticEvent);
    onValueChange?.(cleaned);
  };

  const renderCountrySelector = (buttonHeightClass: string) => (
    <div className="relative flex-shrink-0" ref={dropdownRef}>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        className={`flex items-center gap-1 border-x border-gray-200 bg-gray-50 px-2 ${buttonHeightClass} hover:bg-gray-100 transition-colors duration-150 disabled:opacity-50`}
        title={`${selected.country} (${selected.code})`}
      >
        <span className="text-sm leading-none">{selected.flag}</span>
        <span className="text-xs font-bold text-gray-700 tracking-tight">
          {activeCode}
        </span>
        <svg
          className={`w-2.5 h-2.5 text-gray-400 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
          fill="none"
          viewBox="0 0 10 6"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M1 1l4 4 4-4" />
        </svg>
      </button>

      {open && (
        <div
          className={`absolute left-0 z-[9999] w-60 bg-white border border-gray-200 rounded-lg shadow-xl overflow-hidden ${
            dropUp ? "bottom-full mb-1" : "top-full mt-1"
          }`}
        >
          <div className="p-2 border-b border-gray-100">
            <input
              ref={searchRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search country or code..."
              className="w-full text-xs px-3 py-1.5 border border-gray-200 rounded-md focus:outline-none focus:border-orange-400 placeholder:text-gray-400 bg-gray-50"
            />
          </div>
          <ul className="max-h-44 overflow-y-auto divide-y divide-gray-50">
            {filtered.length === 0 ? (
              <li className="px-4 py-3 text-xs text-gray-400 text-center">
                No results found
              </li>
            ) : (
              filtered.map((c) => (
                <li
                  key={`${c.code}-${c.country}`}
                  onClick={() => handleSelectCountry(c.code)}
                  className={`flex items-center gap-2 px-3 py-2 cursor-pointer hover:bg-orange-50 transition-colors duration-100 ${
                    c.code === activeCode ? "bg-orange-50" : ""
                  }`}
                >
                  <span className="text-base leading-none flex-shrink-0">{c.flag}</span>
                  <span
                    className={`flex-1 truncate text-xs ${
                      c.code === activeCode
                        ? "text-orange-600 font-semibold"
                        : "text-gray-700"
                    }`}
                  >
                    {c.country}
                  </span>
                  <span className="text-xs font-bold text-gray-400 flex-shrink-0">
                    {c.code}
                  </span>
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </div>
  );

  const labelEl = label ? (
    <label className="block text-xs font-semibold text-slate-700 mb-1">
      {label} {required && <span className="text-red-500">*</span>}
    </label>
  ) : null;

  if (variant === "admin") {
    return (
      <div className="w-full">
        {labelEl}
        <div
          className={`flex items-center border ${rounded} h-11 bg-white focus-within:ring-2 focus-within:ring-[#FF6E04] ${
            error ? "border-red-400" : "border-gray-300"
          } ${className}`}
        >
          <Phone size={17} className="text-gray-400 ml-3 mr-2 flex-shrink-0" />
          {renderCountrySelector("h-11")}
          <input
            type="tel"
            inputMode="numeric"
            maxLength={effectiveMaxLength}
            disabled={disabled}
            value={value}
            onChange={handleInputChange}
            onPaste={handlePaste}
            placeholder={resolvedPlaceholder}
            className="w-full outline-none text-sm px-2.5 bg-transparent disabled:opacity-50"
            {...props}
          />
        </div>
        {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
      </div>
    );
  }

  return (
    <div className="w-full">
      {labelEl}
      <div
        className={`flex items-center border ${rounded} bg-white text-sm transition-all duration-200 ${className} ${
          error
            ? "border-red-500"
            : "border-gray-300 focus-within:border-orange-500 focus-within:ring-2 focus-within:ring-orange-100"
        }`}
      >
        <span className={`pl-3 pr-2 flex-shrink-0 ${error ? "text-red-400" : "text-gray-400"}`}>
          <Phone size={16} />
        </span>
        {renderCountrySelector("py-2")}
        <input
          type="tel"
          inputMode="numeric"
          maxLength={effectiveMaxLength}
          disabled={disabled}
          value={value}
          onChange={handleInputChange}
          onPaste={handlePaste}
          placeholder={resolvedPlaceholder}
          className="flex-1 min-w-0 px-2.5 py-2 bg-transparent text-gray-800 placeholder-gray-400 focus:outline-none text-sm disabled:opacity-50"
          {...props}
        />
      </div>
      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </div>
  );
}
