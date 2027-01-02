"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { MapPin, Globe, Video, ChevronDown, Search, Plus, Loader2, Check } from "lucide-react";
import CountryCodePhoneInput from "@/components/common/CountryCodePhoneInput";
import { LocationCity } from "@/types";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { catalogService } from "@/services/catalog.service";
import { resolveHasWebsite } from "@/utils/validation";

export const ADDRESS_MAX_LENGTH = 80;

export interface ContactAndSocialState {
  name: string;
  email: string;
  countryCode: string;
  mobile: string;
  altCountryCode: string;
  altMobile: string;
  address: string;
  pincode: string;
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
  cityId?: string | number;
  cities?: LocationCity[];
  errors?: Record<string, string>;
  showAddress?: boolean;
  addressRequired?: boolean;
  pincodeRequired?: boolean;
  showAlternatePhone?: boolean;
  showSocialAndWebsite?: boolean;
  showVideoAndSocial?: boolean;
  heading?: string;
}

interface LocalityOption {
  id: number;
  name: string;
  slug: string;
  pincodes: string[];
}

/**
 * Exact AE Forms/FormSections/ContactDetails.js component localized for AddressGuru India.
 * Used cleanly across Business, Marketplace, and Property multi-step forms.
 */
export default function ContactAndSocialSection({
  value,
  onChange,
  onCitySelect,
  cityId: cityIdProp,
  cities,
  errors = {},
  showAddress = true,
  addressRequired = true,
  pincodeRequired = true,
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
  const [dbLocalities, setDbLocalities] = useState<LocalityOption[]>([]);
  const [loadingLocalities, setLoadingLocalities] = useState(false);
  const [addingLocality, setAddingLocality] = useState(false);
  const [localityFeedback, setLocalityFeedback] = useState<string>("");
  const [localityAddError, setLocalityAddError] = useState<string>("");
  const cityContainerRef = useRef<HTMLDivElement>(null);
  const localityContainerRef = useRef<HTMLDivElement>(null);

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
      if (localityContainerRef.current && !localityContainerRef.current.contains(e.target as Node)) {
        setLocalityDropdownOpen(false);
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

  const effectiveCityId = useMemo(() => {
    const propNum = Number(cityIdProp);
    if (Number.isInteger(propNum) && propNum > 0) return propNum;
    const matchedNum = Number(selectedCityObj?.id);
    if (Number.isInteger(matchedNum) && matchedNum > 0) return matchedNum;
    return null;
  }, [cityIdProp, selectedCityObj]);

  useEffect(() => {
    setLocalityFeedback("");
    setLocalityAddError("");
    if (!effectiveCityId) {
      setDbLocalities([]);
      return;
    }
    let active = true;
    setLoadingLocalities(true);
    catalogService
      .getLocalitiesByCity(effectiveCityId)
      .then((rows) => {
        if (active) setDbLocalities(rows);
      })
      .finally(() => {
        if (active) setLoadingLocalities(false);
      });
    return () => {
      active = false;
    };
  }, [effectiveCityId]);

  const filteredCities = useMemo(() => {
    const q = citySearch.toLowerCase().trim();
    if (!q) return cityOptions;
    if (q.length >= 2 && remoteCities) return remoteCities;
    return cityOptions.filter(
      (c) => c.name.toLowerCase().includes(q) || (c.state || "").toLowerCase().includes(q)
    );
  }, [cityOptions, citySearch, remoteCities]);

  const localityOptions = useMemo(() => {
    const map = new Map<string, LocalityOption>();
    for (const loc of dbLocalities) {
      map.set(loc.name.toLowerCase(), loc);
    }
    for (const fallbackName of selectedCityObj?.localities || []) {
      const k = fallbackName.toLowerCase();
      if (!map.has(k)) {
        map.set(k, { id: 0, name: fallbackName, slug: k, pincodes: [] });
      }
    }
    const all = Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
    const q = value.locality.toLowerCase().trim();
    if (!q) return all;
    return all.filter((loc) => loc.name.toLowerCase().includes(q));
  }, [dbLocalities, selectedCityObj, value.locality]);

  const trimmedLocality = value.locality.trim();
  const hasExactLocalityMatch = useMemo(() => {
    if (!trimmedLocality) return true;
    const lower = trimmedLocality.toLowerCase();
    return dbLocalities.some((l) => l.name.toLowerCase() === lower);
  }, [dbLocalities, trimmedLocality]);

  const handleAddLocalityPermanently = async () => {
    if (!effectiveCityId || trimmedLocality.length < 2 || addingLocality) return;
    setAddingLocality(true);
    setLocalityAddError("");
    setLocalityFeedback("");
    try {
      const saved = await catalogService.ensureLocality(
        effectiveCityId,
        trimmedLocality,
        value.pincode
      );
      if (saved) {
        setDbLocalities((prev) => {
          const exists = prev.some((l) => l.name.toLowerCase() === saved.name.toLowerCase());
          if (exists) {
            return prev.map((l) => (l.id === saved.id ? saved : l));
          }
          return [...prev, saved].sort((a, b) => a.name.localeCompare(b.name));
        });
        onChange("locality", saved.name);
        setLocalityFeedback(`Saved "${saved.name}" permanently for ${value.city || "this city"}.`);
        setLocalityDropdownOpen(false);
      }
    } catch (err: any) {
      setLocalityAddError(
        err?.message || "Could not save locality right now. It will be saved when you submit the form."
      );
    } finally {
      setAddingLocality(false);
    }
  };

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

      {/* Searchable City & Pin Code */}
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
                          setLocalityFeedback("");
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

        {/* 6-Digit Pin Code */}
        <div>
          <label className="text-sm font-semibold text-gray-700 block mb-1.5">
            PIN Code {pincodeRequired && <span className="text-red-500">*</span>}
          </label>
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            placeholder="e.g. 248001"
            value={value.pincode || ""}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, "").slice(0, 6);
              onChange("pincode", digits);
            }}
            className={`${inputBase} tabular-nums tracking-wide`}
          />
          {errors.pincode ? (
            <p className="text-xs text-red-500 mt-1">{errors.pincode}</p>
          ) : (
            <p className="text-[11px] text-gray-400 mt-1">
              6-digit Indian postal code
            </p>
          )}
        </div>
      </div>

      {/* Locality / Landmark Selector with Permanent Custom Add */}
      <div ref={localityContainerRef} className="relative">
        <label className="text-sm font-semibold text-gray-700 block mb-1.5">
          Locality / Landmark
        </label>
        <div className="relative">
          <input
            type="text"
            maxLength={100}
            placeholder={
              effectiveCityId
                ? `Search or add locality / landmark in ${value.city || "selected city"}`
                : "Select a city first, or type a locality / landmark"
            }
            value={value.locality}
            onFocus={() => setLocalityDropdownOpen(true)}
            onChange={(e) => {
              onChange("locality", e.target.value);
              setLocalityFeedback("");
              setLocalityAddError("");
              setLocalityDropdownOpen(true);
            }}
            className={`${inputBase} pr-10`}
          />
          <button
            type="button"
            onClick={() => setLocalityDropdownOpen((v) => !v)}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
            aria-label="Toggle localities"
          >
            {loadingLocalities ? (
              <Loader2 size={15} className="animate-spin text-[#FF6E04]" />
            ) : (
              <ChevronDown size={15} />
            )}
          </button>
        </div>

        {localityDropdownOpen && (
          <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-gray-200 rounded-xl shadow-xl z-40 max-h-56 overflow-y-auto divide-y divide-gray-50">
            {loadingLocalities ? (
              <p className="px-3.5 py-3 text-xs text-gray-400 text-center">
                Loading localities for {value.city}...
              </p>
            ) : (
              <>
                {localityOptions.map((loc) => (
                  <button
                    key={loc.id || loc.name}
                    type="button"
                    onClick={() => {
                      onChange("locality", loc.name);
                      if (!value.pincode && loc.pincodes && loc.pincodes[0] && /^\d{6}$/.test(loc.pincodes[0])) {
                        onChange("pincode", loc.pincodes[0]);
                      }
                      setLocalityDropdownOpen(false);
                      setLocalityFeedback("");
                      setLocalityAddError("");
                    }}
                    className={`w-full px-3.5 py-2 text-left text-xs flex items-center justify-between hover:bg-orange-50 hover:text-[#FF6E04] transition cursor-pointer ${
                      loc.name.toLowerCase() === trimmedLocality.toLowerCase()
                        ? "bg-orange-50 text-[#FF6E04] font-semibold"
                        : "text-gray-700"
                    }`}
                  >
                    <span>{loc.name}</span>
                    {loc.pincodes && loc.pincodes[0] && (
                      <span className="text-[10px] text-gray-400 tabular-nums">
                        {loc.pincodes[0]}
                      </span>
                    )}
                  </button>
                ))}

                {effectiveCityId && trimmedLocality.length >= 2 && !hasExactLocalityMatch && (
                  <button
                    type="button"
                    disabled={addingLocality}
                    onClick={handleAddLocalityPermanently}
                    className="w-full px-3.5 py-2.5 text-left text-xs font-semibold text-[#FF6E04] bg-orange-50/60 hover:bg-orange-100/80 flex items-center gap-2 transition cursor-pointer disabled:opacity-60"
                  >
                    {addingLocality ? (
                      <Loader2 size={14} className="animate-spin shrink-0" />
                    ) : (
                      <Plus size={14} className="shrink-0" />
                    )}
                    <span>
                      Add &ldquo;{trimmedLocality}&rdquo; permanently to {value.city || "this city"}
                    </span>
                  </button>
                )}

                {localityOptions.length === 0 && (!effectiveCityId || trimmedLocality.length < 2) && (
                  <p className="px-3.5 py-3 text-xs text-gray-400 text-center">
                    {effectiveCityId
                      ? "No saved localities yet — type a locality or landmark to add it permanently."
                      : "Please select a city to browse saved localities."}
                  </p>
                )}
              </>
            )}
          </div>
        )}

        {localityFeedback && (
          <p className="text-[11px] text-emerald-600 mt-1 flex items-center gap-1">
            <Check size={12} /> {localityFeedback}
          </p>
        )}
        {localityAddError && (
          <p className="text-[11px] text-amber-600 mt-1">{localityAddError}</p>
        )}
        {!localityFeedback && !localityAddError && !errors.locality && (
          <p className="text-[11px] text-gray-400 mt-1">
            Choose an existing area or enter a new locality / landmark — new entries are saved permanently for future listings.
          </p>
        )}
        {errors.locality && <p className="text-xs text-red-500 mt-1">{errors.locality}</p>}
      </div>

      {/* Full Street Address (Max 80 chars) */}
      {showAddress && (
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-sm font-semibold text-gray-700">
              Complete Street Address {addressRequired && <span className="text-red-500">*</span>}
            </label>
            <span
              className={`text-[11px] font-semibold tabular-nums ${
                value.address.length >= ADDRESS_MAX_LENGTH
                  ? "text-red-500"
                  : value.address.length >= ADDRESS_MAX_LENGTH - 10
                    ? "text-amber-600"
                    : "text-gray-400"
              }`}
            >
              {value.address.length} / {ADDRESS_MAX_LENGTH}
            </span>
          </div>
          <textarea
            rows={2}
            maxLength={ADDRESS_MAX_LENGTH}
            placeholder="House/Building No., Floor, Street Name (max 80 characters)"
            value={value.address}
            onChange={(e) => onChange("address", e.target.value.slice(0, ADDRESS_MAX_LENGTH))}
            className={`${inputBase} resize-none`}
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
