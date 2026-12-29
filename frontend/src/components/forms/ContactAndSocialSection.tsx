"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { MapPin, Globe, Video, ChevronDown, Search } from "lucide-react";
import CountryCodePhoneInput from "@/components/common/CountryCodePhoneInput";
import { LocationCity } from "@/types";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { catalogService } from "@/services/catalog.service";
import { resolveHasWebsite } from "@/utils/validation";

export interface ContactAndSocialState {
  name: string;
  email: string;
  countryCode: string;
  mobile: string;
  altCountryCode: string;
  altMobile: string;
  address: string;
  city: string;
  locality: string;
  hasWebsite?: boolean;
  websiteLink: string;
  videoLink: string;
  facebook: string;
  instagram: string;
  linkedin: string;
  youtube: string;
}

export interface ContactAndSocialSectionProps {
  value: ContactAndSocialState;
  onChange: <K extends keyof ContactAndSocialState>(key: K, val: ContactAndSocialState[K]) => void;
  onCitySelect?: (city: LocationCity) => void;
  cities?: LocationCity[];
  errors?: Record<string, string>;
  showAddress?: boolean;
  showAlternatePhone?: boolean;
  showSocialAndWebsite?: boolean;
  showVideoAndSocial?: boolean;
  heading?: string;
}

/**
 * Exact AE Forms/FormSections/ContactDetails.js component localized for AddressGuru India.
 * Used cleanly across Business, Marketplace, and Property multi-step forms.
 */
export default function ContactAndSocialSection({
  value,
  onChange,
  onCitySelect,
  cities,
  errors = {},
  showAddress = true,
  showAlternatePhone = true,
  showSocialAndWebsite = true,
  showVideoAndSocial = true,
  heading = "Contact & Location Details",
}: ContactAndSocialSectionProps) {
  const { cities: liveCities } = useClassifieds();
  const cityOptions =
    cities && cities.length > 0 ? cities : liveCities;
  const [cityDropdownOpen, setCityDropdownOpen] = useState(false);
  const [citySearch, setCitySearch] = useState("");
  const [remoteCities, setRemoteCities] = useState<LocationCity[] | null>(null);
  const [searchingCities, setSearchingCities] = useState(false);
  const [localityDropdownOpen, setLocalityDropdownOpen] = useState(false);
  const [localitySearch, setLocalitySearch] = useState("");
  const cityContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const q = citySearch.trim();
    if (q.length < 2) {
      setRemoteCities(null);
      setSearchingCities(false);
      return;
    }
    let active = true;
    setSearchingCities(true);
    const timer = setTimeout(() => {
      catalogService
        .searchCities(q, 50)
        .then((res) => {
          if (active) setRemoteCities(Array.isArray(res) ? res : []);
        })
        .catch(() => {
          if (active) setRemoteCities(null);
        })
        .finally(() => {
          if (active) setSearchingCities(false);
        });
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [citySearch]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (cityContainerRef.current && !cityContainerRef.current.contains(e.target as Node)) {
        setCityDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const hasWebsite = resolveHasWebsite(value.hasWebsite, value.websiteLink);

  const selectedCityObj = useMemo(
    () =>
      value.city
        ? cityOptions.find((c) => c.name.toLowerCase() === value.city.toLowerCase())
        : undefined,
    [cityOptions, value.city]
  );

  const filteredCities = useMemo(() => {
    const q = citySearch.toLowerCase().trim();
    if (!q) return cityOptions;
    if (q.length >= 2 && remoteCities) return remoteCities;
    return cityOptions.filter(
      (c) => c.name.toLowerCase().includes(q) || (c.state || "").toLowerCase().includes(q)
    );
  }, [cityOptions, citySearch, remoteCities]);

  const localityOptions = useMemo(() => {
    const base = selectedCityObj?.localities || [];
    const q = localitySearch.toLowerCase().trim();
    if (!q) return base;
    return base.filter((loc) => loc.toLowerCase().includes(q));
  }, [selectedCityObj, localitySearch]);

  const inputBase =
    "w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm text-gray-800 outline-none bg-white transition focus:border-[#FF6E04] focus:ring-2 focus:ring-orange-100";

  return (
    <div className="space-y-6">
      <div className="border-b border-gray-100 pb-3">
        <h2 className="text-lg font-bold text-gray-800">{heading}</h2>
        <p className="text-xs text-gray-500 mt-0.5">
          Customers and enquiries will connect using these verified contact channels.
        </p>
      </div>

      {/* Primary Contact: Name & Email */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <label className="text-sm font-semibold text-gray-700 block mb-1.5">
            Contact Person Full Name <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            placeholder="e.g. Rajesh Sharma"
            value={value.name}
            onChange={(e) => onChange("name", e.target.value)}
            className={inputBase}
          />
          {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
        </div>

        <div>
          <label className="text-sm font-semibold text-gray-700 block mb-1.5">
            Business / Contact Email <span className="text-red-500">*</span>
          </label>
          <input
            type="email"
            placeholder="e.g. contact@company.in"
            value={value.email}
            onChange={(e) => onChange("email", e.target.value)}
            className={inputBase}
          />
          {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
        </div>
      </div>

      {/* Primary & Alternate Mobile Numbers */}
      <div className={`grid grid-cols-1 ${showAlternatePhone ? "md:grid-cols-2" : ""} gap-5`}>
        <div>
          <CountryCodePhoneInput
            label="Mobile Number / WhatsApp"
            required
            countryCode={value.countryCode}
            setCountryCode={(code) => onChange("countryCode", code)}
            value={value.mobile}
            onValueChange={(digits) => onChange("mobile", digits)}
            error={errors.mobile || errors.phone || errors.mobileNumber}
          />
        </div>

        {showAlternatePhone && (
          <div>
            <CountryCodePhoneInput
              label="Alternate / Landline Number"
              countryCode={value.altCountryCode}
              setCountryCode={(code) => onChange("altCountryCode", code)}
              value={value.altMobile}
              onValueChange={(digits) => onChange("altMobile", digits)}
              error={errors.altMobile || errors.alternateMobileNumber}
            />
          </div>
        )}
      </div>

      {/* Searchable City & Locality */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Searchable City Picker */}
        <div ref={cityContainerRef} className="relative">
          <label className="text-sm font-semibold text-gray-700 block mb-1.5">
            City <span className="text-red-500">*</span>
          </label>
          <button
            type="button"
            onClick={() => {
              setCityDropdownOpen((v) => !v);
              setLocalityDropdownOpen(false);
            }}
            className={`${inputBase} flex items-center justify-between text-left cursor-pointer`}
          >
            <span className="flex items-center gap-2 truncate">
              <MapPin size={15} className="text-[#FF6E04] shrink-0" />
              <span className={value.city ? "text-gray-800 font-medium" : "text-gray-400"}>
                {value.city || "Select City"}
              </span>
            </span>
            <ChevronDown size={15} className="text-gray-400 shrink-0" />
          </button>

          {cityDropdownOpen && (
            <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-gray-200 rounded-xl shadow-xl z-40 overflow-hidden">
              <div className="p-2 border-b border-gray-100 flex items-center gap-2 bg-gray-50">
                <Search size={14} className="text-gray-400 shrink-0" />
                <input
                  type="text"
                  placeholder="Search city or state..."
                  value={citySearch}
                  onChange={(e) => setCitySearch(e.target.value)}
                  className="w-full text-xs outline-none bg-transparent"
                  autoFocus
                />
              </div>
              <div className="max-h-52 overflow-y-auto divide-y divide-gray-50">
                {searchingCities ? (
                  <p className="px-3.5 py-3 text-xs text-gray-400 text-center">Searching cities...</p>
                ) : filteredCities.length === 0 ? (
                  <p className="px-3.5 py-3 text-xs text-gray-400 text-center">No matching cities found</p>
                ) : (
                  filteredCities.map((cityItem) => (
                    <button
                      key={cityItem.id}
                      type="button"
                      onClick={() => {
                        const isChangingCity =
                          cityItem.name.toLowerCase() !== value.city.toLowerCase();
                        onChange("city", cityItem.name);
                        onCitySelect?.(cityItem);
                        if (isChangingCity) {
                          onChange("locality", "");
                        }
                        setCityDropdownOpen(false);
                        setCitySearch("");
                      }}
                      className={`w-full px-3.5 py-2 text-left text-xs flex items-center justify-between hover:bg-orange-50 transition cursor-pointer ${
                        cityItem.name.toLowerCase() === value.city.toLowerCase()
                          ? "bg-orange-50 text-[#FF6E04] font-semibold"
                          : "text-gray-700"
                      }`}
                    >
                      <span>{cityItem.name}</span>
                      <span className="text-[11px] text-gray-400">{cityItem.state}</span>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
          {errors.city && <p className="text-xs text-red-500 mt-1">{errors.city}</p>}
        </div>

        {/* Locality Selector / Free-Text Input */}
        <div className="relative">
          <label className="text-sm font-semibold text-gray-700 block mb-1.5">
            Locality / Area / Sector
          </label>
          <div className="relative">
            <input
              type="text"
              placeholder={`e.g. ${selectedCityObj?.localities?.[0] || "Connaught Place"}`}
              value={value.locality}
              onFocus={() => setLocalityDropdownOpen(true)}
              onChange={(e) => {
                onChange("locality", e.target.value);
                setLocalitySearch(e.target.value);
              }}
              className={inputBase}
            />
            {localityOptions.length > 0 && (
              <button
                type="button"
                onClick={() => setLocalityDropdownOpen((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                aria-label="Toggle localities"
              >
                <ChevronDown size={15} />
              </button>
            )}
          </div>

          {localityDropdownOpen && localityOptions.length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-gray-200 rounded-xl shadow-xl z-40 max-h-44 overflow-y-auto">
              {localityOptions.map((loc) => (
                <button
                  key={loc}
                  type="button"
                  onClick={() => {
                    onChange("locality", loc);
                    setLocalityDropdownOpen(false);
                    setLocalitySearch("");
                  }}
                  className="w-full px-3.5 py-2 text-left text-xs text-gray-700 hover:bg-orange-50 hover:text-[#FF6E04] transition cursor-pointer"
                >
                  {loc}
                </button>
              ))}
            </div>
          )}
          {errors.locality && <p className="text-xs text-red-500 mt-1">{errors.locality}</p>}
        </div>
      </div>

      {/* Full Street Address */}
      {showAddress && (
        <div>
          <label className="text-sm font-semibold text-gray-700 block mb-1.5">
            Complete Street / Landmark Address <span className="text-red-500">*</span>
          </label>
          <textarea
            rows={2}
            placeholder="Building No., Floor, Street Name, Near Landmark, PIN Code"
            value={value.address}
            onChange={(e) => onChange("address", e.target.value)}
            className={`${inputBase} resize-y`}
          />
          {(errors.address || errors.businessAddress) && (
            <p className="text-xs text-red-500 mt-1">
              {errors.address || errors.businessAddress}
            </p>
          )}
        </div>
      )}

      {/* Website Radio + Video + Social Presence matching AE ContactDetails.js */}
      {showSocialAndWebsite && (
        <div className="pt-4 border-t border-gray-200 space-y-5">
          <div>
            <label className="text-sm font-semibold text-gray-700 block mb-2">
              Do you have a website?
            </label>
            <div className="flex items-center gap-6 mb-3">
              <label className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                <input
                  type="radio"
                  name="hasWebsite"
                  checked={hasWebsite}
                  onChange={() => onChange("hasWebsite", true)}
                  className="w-4 h-4 accent-[#FF6E04]"
                />
                <span>Yes</span>
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                <input
                  type="radio"
                  name="hasWebsite"
                  checked={!hasWebsite}
                  onChange={() => {
                    onChange("hasWebsite", false);
                    onChange("websiteLink", "");
                  }}
                  className="w-4 h-4 accent-[#FF6E04]"
                />
                <span>No</span>
              </label>
            </div>

            {hasWebsite && (
              <div className={`grid grid-cols-1 ${showVideoAndSocial ? "md:grid-cols-2" : ""} gap-4`}>
                <div>
                  <label className="text-xs font-semibold text-gray-600 flex items-center gap-1.5 mb-1">
                    <Globe size={13} className="text-[#FF6E04]" /> Website URL
                  </label>
                  <input
                    type="url"
                    placeholder="https://www.yourcompany.in"
                    value={value.websiteLink}
                    onChange={(e) => onChange("websiteLink", e.target.value)}
                    className={inputBase}
                  />
                  {errors.websiteLink && (
                    <p className="text-xs text-red-500 mt-1">{errors.websiteLink}</p>
                  )}
                </div>

                {showVideoAndSocial && (
                  <div>
                    <label className="text-xs font-semibold text-gray-600 flex items-center gap-1.5 mb-1">
                      <Video size={13} className="text-[#FF6E04]" /> Promo / Walkthrough Video URL
                    </label>
                    <input
                      type="url"
                      placeholder="https://youtube.com/watch?v=..."
                      value={value.videoLink}
                      onChange={(e) => onChange("videoLink", e.target.value)}
                      className={inputBase}
                    />
                  </div>
                )}
              </div>
            )}

            {!hasWebsite && showVideoAndSocial && (
              <div>
                <label className="text-xs font-semibold text-gray-600 flex items-center gap-1.5 mb-1">
                  <Video size={13} className="text-[#FF6E04]" /> Promo / Walkthrough Video URL (Optional)
                </label>
                <input
                  type="url"
                  placeholder="https://youtube.com/watch?v=..."
                  value={value.videoLink}
                  onChange={(e) => onChange("videoLink", e.target.value)}
                  className={inputBase}
                />
              </div>
            )}
          </div>

          {/* Social Links Grid */}
          {showVideoAndSocial && (
          <div>
            <h3 className="text-sm font-semibold text-gray-700 mb-3">
              Social Media Profiles <span className="text-xs font-normal text-gray-400">(Optional)</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium text-gray-600 block mb-1">
                  Facebook URL
                </label>
                <input
                  type="url"
                  placeholder="https://facebook.com/yourpage"
                  value={value.facebook}
                  onChange={(e) => onChange("facebook", e.target.value)}
                  className={inputBase}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-gray-600 block mb-1">
                  Instagram URL
                </label>
                <input
                  type="url"
                  placeholder="https://instagram.com/yourhandle"
                  value={value.instagram}
                  onChange={(e) => onChange("instagram", e.target.value)}
                  className={inputBase}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-gray-600 block mb-1">
                  LinkedIn URL
                </label>
                <input
                  type="url"
                  placeholder="https://linkedin.com/company/yourfirm"
                  value={value.linkedin}
                  onChange={(e) => onChange("linkedin", e.target.value)}
                  className={inputBase}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-gray-600 block mb-1">
                  YouTube Channel URL
                </label>
                <input
                  type="url"
                  placeholder="https://youtube.com/@yourchannel"
                  value={value.youtube}
                  onChange={(e) => onChange("youtube", e.target.value)}
                  className={inputBase}
                />
              </div>
            </div>
          </div>
          )}
        </div>
      )}
    </div>
  );
}
