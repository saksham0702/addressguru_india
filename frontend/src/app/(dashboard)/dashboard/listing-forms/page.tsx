"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Info, X } from "lucide-react";
import { useAuth } from "@/providers/AuthProvider";
import { useListings } from "@/providers/ListingsProvider";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { useToast } from "@/providers/ToastProvider";
import { catalogService } from "@/services/catalog.service";
import { businessService } from "@/services/business.service";
import { apiClient } from "@/lib/http/apiClient";
import { BusinessListing, Plan, WorkingDayHours } from "@/types";
import {
  DEFAULT_COUNTRY_CODE,
  cleanAndFormatPhone,
  parseStoredPhone,
  validatePhoneDigits,
} from "@/utils/phone";
import { isValidEmail, isValidHttpUrl, resolveHasWebsite, validateDescriptionContent } from "@/utils/validation";
import { FormStep } from "@/components/forms/FormSteps";
import {
  CategoryBannerHeader,
  DynamicStringListField,
  WizardShell,
  scrollToFirstError,
  validateAdditionalFields,
} from "@/components/forms/WizardShell";
import TimingsEditor, { DEFAULT_WEEKLY_SCHEDULE } from "@/components/forms/TimingsEditor";
import AdditionalInfoSection from "@/components/forms/AdditionalInfoSection";
import SearchEngineSection, { SeoMetadataState } from "@/components/forms/SearchEngineSection";
import ContactAndSocialSection, {
  ADDRESS_MAX_LENGTH,
  ContactAndSocialState,
} from "@/components/forms/ContactAndSocialSection";
import ImageUploadSections from "@/components/forms/ImageUploadSections";
import FormPricingTable from "@/components/forms/FormPricingTable";
import ChangeCategoryModal from "@/components/forms/ChangeCategoryModal";
import {
  AdditionalFieldConfig,
  AdditionalFieldType,
  BUSINESS_POSTING_TIPS,
} from "@/components/forms/CategoryCatalogs";

const DRAFT_KEY = "ag_india_draft_business_v1";

function BusinessListingWizardInner() {
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit") || searchParams.get("slug");
  const initialCatParam =
    searchParams.get("categoryId") ||
    searchParams.get("id") ||
    searchParams.get("category");
  const initialCatSlug = searchParams.get("category");
  const initialSubParam =
    searchParams.get("subCategoryId") || searchParams.get("subCategory");
  const initialSubNameParam = searchParams.get("subCategoryName");
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const loadedEditKeyRef = useRef<string | null>(null);

  const { user, authReady, isAdmin, city: preferredCity } = useAuth();
  const { listings, myListings, createListing, updateListing } = useListings();
  const { categories, cities } = useClassifieds();
  const { showToast } = useToast();

  const availableCategories = useMemo(
    () =>
      categories.filter(
        (c) =>
          (!c.type || String(c.type).toLowerCase() === "business") &&
          (c as typeof c & { parentId?: number | string | null }).parentId == null &&
          !/\btest\b/i.test(c.name || "")
      ),
    [categories]
  );
  const availableCities = cities;

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [tipsOpen, setTipsOpen] = useState(false);
  const [draftRestored, setDraftRestored] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [successModal, setSuccessModal] = useState({
    open: false,
    title: "",
    message: "",
    redirectTo: "/dashboard/listings",
  });

  // Step 1: Business Information State
  const defaultCat =
    availableCategories.find(
      (c) =>
        (initialCatParam &&
          (String(c.id) === String(initialCatParam) ||
            c.slug.toLowerCase() === initialCatParam.toLowerCase())) ||
        (initialCatSlug && c.slug.toLowerCase() === initialCatSlug.toLowerCase())
    ) || availableCategories[0];
  const [categorySlug, setCategorySlug] = useState<string>(
    defaultCat?.slug || initialCatSlug || ""
  );
  const [subCategoryId, setSubCategoryId] = useState<string>(() => {
    if (initialSubParam && /^\d+$/.test(initialSubParam)) return initialSubParam;
    if (initialSubNameParam) {
      const matched = defaultCat?.subCategories?.find(
        (s) =>
          s.slug.toLowerCase() === initialSubNameParam.toLowerCase() ||
          s.name.toLowerCase() === initialSubNameParam.toLowerCase()
      );
      if (matched) return String(matched.id);
    }
    return "";
  });
  const [businessName, setBusinessName] = useState("");
  const [establishedYear, setEstablishedYear] = useState("");
  const [gstNumber, setGstNumber] = useState("");
  const [description, setDescription] = useState("");
  const [facilities, setFacilities] = useState<string[]>([]);
  const [services, setServices] = useState<string[]>([]);
  const [courses, setCourses] = useState<string[]>([]);
  const [paymentModes, setPaymentModes] = useState<string[]>([]);
  const [workingHours, setWorkingHours] =
    useState<Record<string, WorkingDayHours>>(DEFAULT_WEEKLY_SCHEDULE);
  const [additionalValues, setAdditionalValues] = useState<Record<string, string | string[]>>({});
  const [seo, setSeo] = useState<SeoMetadataState>({ title: "", description: "" });

  // Step 2: Contact & Social State
  const parsedUserPhone = parseStoredPhone(user?.phone);
  const [contact, setContact] = useState<ContactAndSocialState>({
    name: user?.name || "",
    email: user?.email || "",
    countryCode: parsedUserPhone.countryCode || DEFAULT_COUNTRY_CODE,
    mobile: parsedUserPhone.number || "",
    altCountryCode: DEFAULT_COUNTRY_CODE,
    altMobile: "",
    address: "",
    pincode: "",
    city: preferredCity || availableCities[0]?.name || "Delhi",
    locality: "",
    hasWebsite: false,
    websiteLink: "",
    videoLink: "",
    facebook: "",
    instagram: "",
    linkedin: "",
    youtube: "",
  });
  const [selectedCityId, setSelectedCityId] = useState<string>("");
  const [existingFeatureIds, setExistingFeatureIds] = useState<{
    facilities: number[];
    services: number[];
    courses: number[];
    paymentModes: number[];
  }>({ facilities: [], services: [], courses: [], paymentModes: [] });
  const [catFeaturesLoaded, setCatFeaturesLoaded] = useState(false);

  // Step 3: Photos & Logo
  const [logo, setLogo] = useState("");
  const [images, setImages] = useState<string[]>([]);

  // Step 4: Selected Plan (loaded from backend API — no dummy plans)
  const [plans, setPlans] = useState<Plan[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
  const [pendingPlanId, setPendingPlanId] = useState<string>("");
  const didInitFromUrlRef = useRef(false);
  const rawSeoRef = useRef<Record<string, any>>({});

  useEffect(() => {
    catalogService
      .getPlans("BUSINESS")
      .then((list) => {
        if (Array.isArray(list) && list.length > 0) {
          setPlans(list);
          setSelectedPlan((prev) =>
            prev ? list.find((p) => String(p.id) === String(prev.id)) || prev : null
          );
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!pendingPlanId || plans.length === 0) return;
    const hit = plans.find((p) => String(p.id) === String(pendingPlanId));
    if (hit) setSelectedPlan(hit);
  }, [pendingPlanId, plans]);

  const activeCategory = useMemo(
    () =>
      availableCategories.find(
        (c) => c.slug === categorySlug || String(c.id) === String(categorySlug)
      ) || availableCategories[0],
    [availableCategories, categorySlug]
  );

  useEffect(() => {
    if (editId || availableCategories.length === 0) return;
    if (didInitFromUrlRef.current) return;
    if (initialCatParam || initialCatSlug) {
      const target = initialCatParam || initialCatSlug || "";
      const matched = availableCategories.find(
        (c) =>
          String(c.id) === String(target) ||
          c.slug.toLowerCase() === target.toLowerCase() ||
          (initialCatSlug && c.slug.toLowerCase() === initialCatSlug.toLowerCase())
      );
      if (matched) {
        didInitFromUrlRef.current = true;
        setCategorySlug(matched.slug);
        if (initialSubParam || initialSubNameParam) {
          const subTarget = initialSubParam || initialSubNameParam || "";
          const matchedSub = matched.subCategories?.find(
            (s) =>
              String(s.id) === String(subTarget) ||
              s.slug.toLowerCase() === subTarget.toLowerCase() ||
              s.name.toLowerCase() === subTarget.toLowerCase() ||
              (initialSubNameParam &&
                (s.slug.toLowerCase() === initialSubNameParam.toLowerCase() ||
                  s.name.toLowerCase() === initialSubNameParam.toLowerCase()))
          );
          if (matchedSub) {
            setSubCategoryId(String(matchedSub.id));
          } else if (initialSubParam && /^\d+$/.test(initialSubParam)) {
            setSubCategoryId(initialSubParam);
          }
        }
        return;
      }
    }
    if (!categorySlug) {
      didInitFromUrlRef.current = true;
      setCategorySlug(availableCategories[0].slug);
    }
  }, [editId, initialCatParam, initialCatSlug, initialSubParam, initialSubNameParam, availableCategories]);

  type FeatureOpt = { id: number; name: string };
  const [catFeatures, setCatFeatures] = useState<{
    facilities: FeatureOpt[];
    services: FeatureOpt[];
    courses: FeatureOpt[];
    paymentModes: FeatureOpt[];
    additionalFields: AdditionalFieldConfig[];
  }>({ facilities: [], services: [], courses: [], paymentModes: [], additionalFields: [] });

  useEffect(() => {
    let active = true;
    const slug = activeCategory?.slug;
    if (!slug) return;
    setCatFeaturesLoaded(false);
    const subCat = activeCategory?.subCategories?.find((s) => String(s.id) === String(subCategoryId));
    apiClient
      .get<any>(`/businesses/category/slug/${slug}/fields-and-features`, {
        ...(subCat?.slug ? { subCategorySlug: subCat.slug } : {}),
        isInsideForm: true,
      })
      .then((res) => {
        if (!active || !res) return;
        const toOpts = (arr: any): FeatureOpt[] =>
          Array.isArray(arr)
            ? arr
                .map((x) => {
                  if (x && typeof x === "object") {
                    const name = String(x.name || x.label || "").trim();
                    const id = Number(x.id || 0);
                    return name ? { id, name } : null;
                  }
                  if (typeof x === "string" && x.trim()) {
                    return { id: 0, name: x.trim() };
                  }
                  return null;
                })
                .filter((x): x is FeatureOpt => Boolean(x))
            : [];
        const allowedTypes: AdditionalFieldType[] = [
          "text",
          "textarea",
          "number",
          "price",
          "dropdown",
          "checkbox",
        ];
        const mappedFields: AdditionalFieldConfig[] = Array.isArray(res.additionalFields)
          ? res.additionalFields
              .filter(
                (f: any) =>
                  f &&
                  f.fieldLabel &&
                  String(f.fieldLabel).trim().toLowerCase() !== "business name"
              )
              .map((f: any) => {
                const rawType = String(f.fieldType || "text").toLowerCase();
                const type: AdditionalFieldType = allowedTypes.includes(rawType as AdditionalFieldType)
                  ? (rawType as AdditionalFieldType)
                  : "text";
                return {
                  id: String(f.id ?? f.fieldLabel),
                  label: String(f.fieldLabel),
                  type,
                  placeholder: f.placeholder || undefined,
                  required: Boolean(f.isRequired),
                  dropdownItems: Array.isArray(f.dropdownItems) ? f.dropdownItems : undefined,
                  checkboxItems: Array.isArray(f.checkboxItems) ? f.checkboxItems : undefined,
                };
              })
          : [];
        setCatFeatures({
          facilities: toOpts(res.facilities),
          services: toOpts(res.services),
          courses: toOpts(res.courses),
          paymentModes: toOpts(res.paymentModes),
          additionalFields: mappedFields,
        });
        setCatFeaturesLoaded(true);
      })
      .catch(() => {
        if (active) {
          setCatFeatures({
            facilities: [],
            services: [],
            courses: [],
            paymentModes: [],
            additionalFields: [],
          });
          setCatFeaturesLoaded(true);
        }
      });
    return () => {
      active = false;
    };
  }, [activeCategory?.slug, activeCategory?.subCategories, subCategoryId]);

  const facilitySuggestions = catFeatures.facilities.map((f) => f.name);
  const serviceSuggestions = catFeatures.services.map((s) => s.name);
  const courseSuggestions = catFeatures.courses.map((c) => c.name);
  const paymentSuggestions = catFeatures.paymentModes.map((p) => p.name);

  // Preload existing listing if `?edit={id}` or `?slug={slug}` OR restore saved draft from localStorage
  useEffect(() => {
    const populateFromListing = (existing: BusinessListing & Record<string, any>) => {
      if (existing.id) setEditingRecordId(String(existing.id));
      if (existing.slug) setEditingSlug(String(existing.slug));
      const catSlug =
        typeof existing.category === "object" && existing.category !== null
          ? existing.category.slug
          : existing.category;
      const subId =
        typeof existing.subCategory === "object" && existing.subCategory !== null
          ? existing.subCategory?.id
          : existing.subCategory ?? existing.subCategoryId;
      setCategorySlug(catSlug || "digital-marketing-agency");
      setSubCategoryId(subId ? String(subId) : "");
      setBusinessName(existing.businessName || "");
      setEstablishedYear(existing.establishedYear ? String(existing.establishedYear) : "");
      setGstNumber(existing.gstNumber || existing.taxNumber || (existing as any).gstNo || "");
      setDescription(existing.description || "");

      const af =
        existing.additionalFields &&
        typeof existing.additionalFields === "object" &&
        !Array.isArray(existing.additionalFields)
          ? existing.additionalFields
          : {};
      const toLabels = (arr: unknown): string[] =>
        Array.isArray(arr)
          ? arr
              .map((v) =>
                typeof v === "string"
                  ? v.trim()
                  : v && typeof v === "object"
                    ? String((v as any).name || (v as any).label || "").trim()
                    : ""
              )
              .filter((s) => Boolean(s) && !/^\d+$/.test(s))
          : [];
      const existingFac = toLabels(existing.facilities);
      const existingSrv = toLabels(existing.services);
      const existingCrs = toLabels(existing.courses);
      const existingPay = toLabels(existing.paymentModes);

      const extractFeatureIds = (arr: unknown): number[] =>
        Array.isArray(arr)
          ? arr
              .map((v) => {
                if (typeof v === "number" && v > 0) return v;
                if (typeof v === "string" && /^\d+$/.test(v.trim())) return Number(v.trim());
                if (v && typeof v === "object" && "id" in v) return Number((v as any).id);
                return NaN;
              })
              .filter((id) => Number.isInteger(id) && id > 0)
          : [];
      setExistingFeatureIds({
        facilities: extractFeatureIds(existing.facilities),
        services: extractFeatureIds(existing.services),
        courses: extractFeatureIds(existing.courses),
        paymentModes: extractFeatureIds(existing.paymentModes),
      });
      if (existing.cityId) setSelectedCityId(String(existing.cityId));
      else if (typeof existing.city === "object" && existing.city !== null && (existing.city as any).id) {
        setSelectedCityId(String((existing.city as any).id));
      }

      setFacilities(existingFac);
      setServices(existingSrv);
      setCourses(existingCrs);
      setPaymentModes(existingPay);
      setAdditionalValues(af as Record<string, string | string[]>);
      if (existing.seo && typeof existing.seo === "object" && !Array.isArray(existing.seo)) {
        rawSeoRef.current = { ...(existing.seo as Record<string, any>) };
        setSeo({
          title: existing.seo.title || "",
          description: existing.seo.description || "",
        });
      } else {
        rawSeoRef.current = {};
        setSeo({ title: "", description: "" });
      }
      const wh = existing.workingHours;
      const hasValidHours =
        Boolean(wh) &&
        typeof wh === "object" &&
        Object.values(wh!).some((d) => {
          const rawOpen = d?.is_open as unknown;
          const isOpen = rawOpen === "1" || rawOpen === 1 || rawOpen === true || rawOpen === "true";
          return isOpen && (d?.is24Hours || (d?.open_time && d?.close_time));
        });
      setWorkingHours(hasValidHours && wh ? wh : DEFAULT_WEEKLY_SCHEDULE);

      const storedCC = existing.countryCode || "";
      const storedAltCC = existing.altCountryCode || "";
      const parsedMob = storedCC
        ? { countryCode: storedCC, number: cleanAndFormatPhone(existing.mobileNumber || "", storedCC) }
        : parseStoredPhone(existing.mobileNumber || "");
      const parsedAlt = storedAltCC
        ? { countryCode: storedAltCC, number: cleanAndFormatPhone(existing.alternateMobileNumber || "", storedAltCC) }
        : parseStoredPhone(existing.alternateMobileNumber || "");
      const cityName =
        typeof existing.city === "object" && existing.city !== null
          ? (existing.city as { name?: string }).name || "Delhi"
          : existing.city || "Delhi";

      setContact({
        name: existing.contactPersonName || (editId ? "" : user?.name || ""),
        email: existing.email || "",
        countryCode: parsedMob.countryCode || DEFAULT_COUNTRY_CODE,
        mobile: parsedMob.number || "",
        altCountryCode: parsedAlt.countryCode || DEFAULT_COUNTRY_CODE,
        altMobile: parsedAlt.number || "",
        address: existing.businessAddress || "",
        pincode: (existing as any).pincode || "",
        city: cityName,
        locality: existing.locality || "",
        hasWebsite: resolveHasWebsite(
          (existing as BusinessListing & { hasWebsite?: boolean | string | null }).hasWebsite,
          existing.websiteLink
        ),
        websiteLink: existing.websiteLink || "",
        videoLink: existing.videoLink || "",
        facebook: existing.socialLinks?.facebook || "",
        instagram: existing.socialLinks?.instagram || "",
        linkedin: existing.socialLinks?.linkedin || "",
        youtube: existing.socialLinks?.youtube || "",
      });
      setLogo(existing.logo || (existing as any).photo || "");
      setImages(Array.isArray(existing.images) ? existing.images : []);
      if (existing.plan) {
        setSelectedPlan(existing.plan);
        setPendingPlanId("");
      } else if ((existing as any).planId) {
        setPendingPlanId(String((existing as any).planId));
      } else {
        setSelectedPlan(null);
        setPendingPlanId("");
      }
    };

    if (editId) {
      if (!authReady) return;
      if (loadedEditKeyRef.current === editId) return;
      loadedEditKeyRef.current = editId;
      let active = true;
      businessService
        .getListingBySlug(editId, true)
        .then((fetched) => {
          if (active && fetched) {
            populateFromListing(fetched);
          } else if (active) {
            showToast("Could not load listing details for editing.", "error");
          }
        })
        .catch((err: any) => {
          if (!active) return;
          const fallback =
            myListings.find((l) => String(l.id) === String(editId) || l.slug === editId) ||
            listings.find((l) => String(l.id) === String(editId) || l.slug === editId);
          if (fallback) {
            populateFromListing(fallback);
          } else {
            showToast(err?.message || "Failed to load listing for editing.", "error");
          }
        });
      return () => {
        active = false;
      };
    }

    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem(DRAFT_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (!initialCatParam && !initialCatSlug && parsed.categorySlug) {
          setCategorySlug(parsed.categorySlug);
        }
        if (!initialSubParam && !initialSubNameParam && parsed.subCategoryId) {
          setSubCategoryId(String(parsed.subCategoryId));
        }
        if (parsed.businessName) setBusinessName(parsed.businessName);
        if (parsed.establishedYear) setEstablishedYear(parsed.establishedYear);
        if (parsed.gstNumber) setGstNumber(parsed.gstNumber);
        if (parsed.description) setDescription(parsed.description);
        if (Array.isArray(parsed.facilities)) setFacilities(parsed.facilities);
        if (Array.isArray(parsed.services)) setServices(parsed.services);
        if (Array.isArray(parsed.courses)) setCourses(parsed.courses);
        if (Array.isArray(parsed.paymentModes)) setPaymentModes(parsed.paymentModes);
        if (
          parsed.workingHours &&
          typeof parsed.workingHours === "object" &&
          Object.values(parsed.workingHours).some(
            (d: any) => d?.is_open === "1" || d?.is_open === true
          )
        ) {
          setWorkingHours(parsed.workingHours);
        }
        if (parsed.additionalValues) setAdditionalValues(parsed.additionalValues);
        if (parsed.seo && typeof parsed.seo === "object") setSeo(parsed.seo);
        if (parsed.selectedCityId) setSelectedCityId(String(parsed.selectedCityId));
        if (parsed.contact) setContact((prev) => ({ ...prev, ...parsed.contact }));
        if (parsed.logo) setLogo(parsed.logo);
        if (Array.isArray(parsed.images)) setImages(parsed.images);
        setDraftRestored(true);
      } catch {
        // ignore corrupted draft
      }
    }
  }, [editId, authReady]);

  // Auto-save draft while typing
  useEffect(() => {
    if (editId || typeof window === "undefined") return;
    if (!businessName && !description && !contact.mobile) return;
    const payload = {
      categorySlug,
      subCategoryId,
      businessName,
      establishedYear,
      gstNumber,
      description,
      facilities,
      services,
      courses,
      paymentModes,
      workingHours,
      additionalValues,
      contact,
      logo,
      images,
    };
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota errors on large base64 previews
    }
  }, [
    editId,
    categorySlug,
    subCategoryId,
    businessName,
    establishedYear,
    gstNumber,
    description,
    facilities,
    services,
    courses,
    paymentModes,
    workingHours,
    additionalValues,
    contact,
    logo,
    images,
  ]);

  const handleSaveDraft = () => {
    try {
      localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({
          categorySlug,
          subCategoryId,
          businessName,
          establishedYear,
          gstNumber,
          description,
          facilities,
          services,
          courses,
          paymentModes,
          workingHours,
          additionalValues,
          contact,
          logo,
          images,
        })
      );
      showToast("Business draft saved locally!");
    } catch {
      showToast("Draft saved (excluding heavy images)", "info");
    }
  };

  const handleClearDraft = () => {
    if (typeof window !== "undefined") localStorage.removeItem(DRAFT_KEY);
    setBusinessName("");
    setEstablishedYear("");
    setGstNumber("");
    setDescription("");
    setFacilities([]);
    setServices([]);
    setCourses([]);
    setPaymentModes([]);
    setWorkingHours(DEFAULT_WEEKLY_SCHEDULE);
    setAdditionalValues({});
    setSeo({ title: "", description: "" });
    rawSeoRef.current = {};
    setLogo("");
    setImages([]);
    setSelectedCityId("");
    setSubCategoryId("");
    setDraftRestored(false);
    showToast("Draft discarded.");
  };

  const updateContact = <K extends keyof ContactAndSocialState>(
    key: K,
    val: ContactAndSocialState[K]
  ) => {
    setContact((prev) => ({ ...prev, [key]: val }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const validateStep = (targetStep: number): boolean => {
    const nextErrs: Record<string, string> = {};

    if (targetStep === 1) {
      if (!businessName.trim() || businessName.trim().length < 2) {
        nextErrs.businessName = "Business name must be at least 2 characters";
      }
      const descLen = description.trim().length;
      if (descLen < 500) {
        nextErrs.description = "Description must be at least 500 characters";
      } else if (descLen > 2000) {
        nextErrs.description = "Description cannot exceed 2000 characters";
      } else {
        const ruleMsg = validateDescriptionContent(description);
        if (ruleMsg) nextErrs.description = ruleMsg;
      }
      if (facilitySuggestions.length > 0 && facilities.length === 0) {
        nextErrs.facilities = "Please add at least one facility";
      }
      if (serviceSuggestions.length > 0 && services.length === 0) {
        nextErrs.services = "Please add at least one service";
      }
      const hasOpenDay = Object.values(workingHours || {}).some((d) => {
        const rawOpen = d?.is_open as unknown;
        const isOpen = rawOpen === "1" || rawOpen === 1 || rawOpen === true || rawOpen === "true";
        return isOpen && (Boolean(d?.is24Hours) || (Boolean(d?.open_time) && Boolean(d?.close_time)));
      });
      if (!hasOpenDay) {
        nextErrs.workingHours = "Please select opening and closing timings for at least one day";
      }
      Object.assign(
        nextErrs,
        validateAdditionalFields(catFeatures.additionalFields, additionalValues)
      );
    }

    if (targetStep === 2) {
      if (!contact.name.trim()) nextErrs.name = "Contact person name is required";
      if (!isValidEmail(contact.email)) nextErrs.email = "Enter a valid business email";
      const phoneErr = validatePhoneDigits(contact.mobile, contact.countryCode, "Mobile number");
      if (phoneErr) nextErrs.mobile = phoneErr;
      if (contact.altMobile.trim()) {
        const altErr = validatePhoneDigits(
          contact.altMobile,
          contact.altCountryCode,
          "Alternate number"
        );
        if (altErr) nextErrs.altMobile = altErr;
      }
      if (!contact.city.trim()) nextErrs.city = "Please select a city";
      if (!/^\d{6}$/.test(contact.pincode.trim())) {
        nextErrs.pincode = "Enter a valid 6-digit PIN code";
      }
      if (!contact.address.trim()) nextErrs.address = "Complete street address is required";
      else if (contact.address.trim().length > ADDRESS_MAX_LENGTH) {
        nextErrs.address = `Street address must be ${ADDRESS_MAX_LENGTH} characters or fewer`;
      }
      if (contact.hasWebsite && !isValidHttpUrl(contact.websiteLink)) {
        nextErrs.websiteLink = "Enter a valid website URL (e.g. https://example.com)";
      }
    }

    if (targetStep === 3) {
      if (!logo.trim()) {
        nextErrs.logo = "Please upload your business logo";
      }
      if (images.length === 0) {
        nextErrs.images = "Please upload at least 1 business photo";
      }
    }

    if (targetStep === 4) {
      if (plans.length > 0 && !selectedPlan) {
        nextErrs.plan = "Please select a listing plan before submitting";
      }
    }

    setErrors(nextErrs);
    if (Object.keys(nextErrs).length > 0) {
      const firstErr = Object.values(nextErrs)[0];
      showToast(firstErr || "Please complete highlighted required fields", "error");
      scrollToFirstError();
      return false;
    }
    return true;
  };

  const syncEditUrl = (slugOrId: string) => {
    if (typeof window === "undefined" || !slugOrId) return;
    loadedEditKeyRef.current = slugOrId;
    const url = new URL(window.location.href);
    url.searchParams.set("edit", slugOrId);
    url.searchParams.delete("slug");
    window.history.replaceState(null, "", url.toString());
  };

  const buildStepPayload = (targetStep: number): Record<string, unknown> => {
    const isAdminOrEditor = isAdmin || user?.role === "admin" || user?.role === "editor";
    const selectedSubCat = activeCategory?.subCategories?.find(
      (s) => String(s.id) === String(subCategoryId)
    );
    const matchedCity = availableCities.find(
      (c) => c.name.toLowerCase() === contact.city.trim().toLowerCase()
    );
    const numericCatId = Number(activeCategory?.id);
    const numericSubCatId = Number(selectedSubCat?.id || subCategoryId);
    const numericCityId = Number(selectedCityId || matchedCity?.id);
    const numericPlanId = Number(selectedPlan?.id);

    const resolveFeatureIds = (
      selectedNames: string[],
      options: FeatureOpt[],
      fallbackIds: number[]
    ): number[] => {
      if (!catFeaturesLoaded && fallbackIds.length > 0) {
        return fallbackIds;
      }
      const byName = new Map(
        options.filter((o) => o.id > 0).map((o) => [o.name.toLowerCase(), o.id])
      );
      const mapped = selectedNames
        .map((n) => byName.get(n.toLowerCase()))
        .filter((id): id is number => typeof id === "number" && id > 0);
      return (editingRecordId || editId) && options.length === 0 && mapped.length === 0 && selectedNames.length === 0
        ? fallbackIds
        : mapped;
    };

    if (targetStep === 1) {
      const existingTarget = editingRecordId || editId;
      return {
        businessName: businessName.trim(),
        ...(Number.isInteger(numericCatId) && numericCatId > 0 ? { categoryId: numericCatId } : {}),
        ...(Number.isInteger(numericSubCatId) && numericSubCatId > 0
          ? { subCategoryId: numericSubCatId }
          : { subCategoryId: null }),
        establishedYear: establishedYear ? Number(establishedYear) : null,
        gstNumber: gstNumber.trim() || null,
        description: description.trim(),
        facilities: resolveFeatureIds(facilities, catFeatures.facilities, existingFeatureIds.facilities),
        services: resolveFeatureIds(services, catFeatures.services, existingFeatureIds.services),
        courses: resolveFeatureIds(courses, catFeatures.courses, existingFeatureIds.courses),
        paymentModes: resolveFeatureIds(paymentModes, catFeatures.paymentModes, existingFeatureIds.paymentModes),
        additionalFields: additionalValues,
        workingHours,
        ...(isAdminOrEditor || !existingTarget
          ? {
              seo: {
                ...rawSeoRef.current,
                title: seo.title.trim() || businessName.trim(),
                description: seo.description.trim() || description.trim().slice(0, 160),
              },
            }
          : {}),
        ...(!existingTarget ? { businessAddress: contact.address.trim() || "", stepCompleted: 1 } : {}),
      };
    }

    if (targetStep === 2) {
      return {
        ...(Number.isInteger(numericCityId) && numericCityId > 0 ? { cityId: numericCityId } : {}),
        contactPersonName: contact.name.trim(),
        email: contact.email.trim(),
        countryCode: contact.countryCode,
        mobileNumber: cleanAndFormatPhone(contact.mobile, contact.countryCode),
        altCountryCode: contact.altMobile ? contact.altCountryCode : null,
        alternateMobileNumber: contact.altMobile
          ? cleanAndFormatPhone(contact.altMobile, contact.altCountryCode)
          : null,
        city: contact.city,
        locality: contact.locality.trim(),
        pincode: contact.pincode.trim() || null,
        businessAddress: contact.address.trim(),
        hasWebsite: contact.hasWebsite,
        websiteLink: contact.hasWebsite ? contact.websiteLink.trim() || null : null,
        videoLink: contact.videoLink.trim() || null,
        socialLinks: {
          facebook: contact.facebook.trim() || null,
          instagram: contact.instagram.trim() || null,
          linkedin: contact.linkedin.trim() || null,
          youtube: contact.youtube.trim() || null,
        },
      };
    }

    if (targetStep === 3) {
      return {
        logo: logo || "",
        images,
      };
    }

    return {
      ...(Number.isInteger(numericPlanId) && numericPlanId > 0 ? { planId: numericPlanId } : {}),
      stepCompleted: 4,
    };
  };

  const persistStep = async (targetStep: number): Promise<BusinessListing | null> => {
    const payload = buildStepPayload(targetStep);
    const targetIdentifier = editingSlug || editingRecordId || editId;
    if (targetIdentifier) {
      const updated = await businessService.saveBusinessStep(targetIdentifier, targetStep, payload);
      if (updated?.id) setEditingRecordId(String(updated.id));
      if (updated?.slug) setEditingSlug(String(updated.slug));
      return updated;
    }
    const created = await createListing(payload as Partial<BusinessListing>);
    if (created?.id) setEditingRecordId(String(created.id));
    if (created?.slug) {
      setEditingSlug(String(created.slug));
      syncEditUrl(created.slug);
    } else if (created?.id) {
      syncEditUrl(String(created.id));
    }
    if (typeof window !== "undefined") localStorage.removeItem(DRAFT_KEY);
    return created;
  };

  const handleNext = async () => {
    const isAdminEditing = isAdmin && Boolean(editingSlug || editingRecordId || editId);
    if (!isAdminEditing && !validateStep(step)) return;
    setSubmitting(true);
    try {
      await persistStep(step);
      showToast(`Step ${step} saved`);
      setStep((s) => Math.min(4, s + 1));
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      showToast(err instanceof Error ? err.message : `Failed to save step ${step}`, "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async () => {
    const targetIdentifier = editingSlug || editingRecordId || editId;
    const isAdminEditing = isAdmin && Boolean(targetIdentifier);
    if (!isAdminEditing) {
      if (!validateStep(1)) {
        setStep(1);
        return;
      }
      if (!validateStep(2)) {
        setStep(2);
        return;
      }
      if (!validateStep(3)) {
        setStep(3);
        return;
      }
      if (!validateStep(4) || (plans.length > 0 && !selectedPlan)) {
        setStep(4);
        return;
      }
    }

    setSubmitting(true);
    try {
      if (!targetIdentifier) {
        await persistStep(1);
        await persistStep(2);
        await persistStep(3);
        await persistStep(4);
      } else if (isAdminEditing) {
        await persistStep(step);
      } else {
        await persistStep(4);
      }

      const isEditing = Boolean(targetIdentifier);
      setSuccessModal({
        open: true,
        title: isEditing ? "Business Listing Updated!" : "Business Listing Submitted!",
        message: isEditing
          ? `Your updates for "${businessName}" have been saved cleanly.`
          : `"${businessName}" has been submitted for review${selectedPlan ? ` under ${selectedPlan.name}` : ""}.`,
        redirectTo: isAdmin ? "/admin/business-listings" : "/dashboard/listings",
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save business listing", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const steps: FormStep[] = [
    { step: 1, title: "Business Info", description: "Identity, Hours & Services", active: step === 1, completed: step > 1 },
    { step: 2, title: "Contact & Social", description: "Phone, City & Web Links", active: step === 2, completed: step > 2 },
    { step: 3, title: "Photos & Logo", description: "Brand Logo & Gallery", active: step === 3, completed: step > 3 },
    { step: 4, title: "Select Plan", description: "Choose INR Package", active: step === 4, completed: false },
  ];

  const activeTipStep =
    BUSINESS_POSTING_TIPS.find((t) => t.step === step) || BUSINESS_POSTING_TIPS[0];

  const canEditSeo = isAdmin || user?.role === "admin" || user?.role === "editor";

  return (
    <>
      <WizardShell
        categoryName={activeCategory?.name || "Business Listing"}
        subCategoryName={
          activeCategory?.subCategories?.find((s) => String(s.id) === String(subCategoryId))?.name
        }
        fallbackBackHref="/dashboard/listings"
        steps={steps}
        currentStep={step}
        totalSteps={4}
        onStepClick={(s) => {
          const isAdminEditing = isAdmin && Boolean(editingSlug || editingRecordId || editId);
          if (isAdminEditing || s < step || validateStep(step)) {
            setStep(s);
          }
        }}
        onPrev={() => setStep((s) => Math.max(1, s - 1))}
        onNext={handleNext}
        onSubmit={handleSubmit}
        onSaveDraft={handleSaveDraft}
        draftRestored={draftRestored && !editId}
        onClearDraft={handleClearDraft}
        submitting={submitting}
        submitLabel={editId ? "Save Listing Changes" : "Publish Business"}
        successModal={successModal}
        onSuccessClose={() => setSuccessModal((p) => ({ ...p, open: false }))}
      >
        {/* STEP 1: BUSINESS INFO */}
        {step === 1 && (
          <div className="space-y-6">
            <CategoryBannerHeader
              icon={activeCategory?.icon}
              categoryName={activeCategory?.name || "Digital Marketing & IT"}
              onChangeClick={() => setCatModalOpen(true)}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="text-sm font-semibold text-gray-700 block mb-1.5">
                  Business / Firm Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Vertex Cloud Solutions Pvt Ltd"
                  value={businessName}
                  onChange={(e) => {
                    setBusinessName(e.target.value);
                    if (errors.businessName) setErrors((p) => ({ ...p, businessName: "" }));
                  }}
                  className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm outline-none focus:border-[#FF6E04] focus:ring-2 focus:ring-orange-100"
                />
                {errors.businessName && (
                  <p className="text-xs text-red-500 mt-1">{errors.businessName}</p>
                )}
              </div>

              {(activeCategory?.subCategories?.length ?? 0) > 0 && (
                <div>
                  <label className="text-sm font-semibold text-gray-700 block mb-1.5">
                    Sub-Category
                  </label>
                  <select
                    value={subCategoryId}
                    onChange={(e) => setSubCategoryId(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm bg-white outline-none focus:border-[#FF6E04]"
                  >
                    <option value="">All / General {activeCategory?.name}</option>
                    {(activeCategory?.subCategories || []).map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {sub.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="text-sm font-semibold text-gray-700 block mb-1.5">
                  Established Year
                </label>
                <input
                  type="number"
                  min="1900"
                  max="2026"
                  placeholder="e.g. 2018"
                  value={establishedYear}
                  onChange={(e) => setEstablishedYear(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm outline-none focus:border-[#FF6E04]"
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700 block mb-1.5">
                  GSTIN Number <span className="text-xs font-normal text-gray-400">(Optional)</span>
                </label>
                <input
                  type="text"
                  maxLength={15}
                  placeholder="e.g. 07AABCU9603R1ZM"
                  value={gstNumber}
                  onChange={(e) => setGstNumber(e.target.value.toUpperCase())}
                  className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm uppercase outline-none focus:border-[#FF6E04]"
                />
              </div>
            </div>

            {/* Business Description */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-semibold text-gray-700">
                  About Business / Description <span className="text-red-500">*</span>
                </label>
                <span className="text-[11px] text-gray-400">
                  {description.length}/2000 chars (min 500, max 2000 — no phones/emails/links)
                </span>
              </div>
              <textarea
                rows={4}
                maxLength={2000}
                placeholder="Describe your company expertise, core offerings, certifications, and why Indian customers trust you..."
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  if (errors.description) setErrors((p) => ({ ...p, description: "" }));
                }}
                className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm outline-none focus:border-[#FF6E04] focus:ring-2 focus:ring-orange-100 resize-y"
              />
              {errors.description && (
                <p className="text-xs text-red-500 mt-1">{errors.description}</p>
              )}
            </div>

            {/* Dynamic Facilities, Services, Courses & Payment Modes (Backend only — no dummy fallbacks) */}
            {(facilitySuggestions.length > 0 ||
              facilities.length > 0 ||
              serviceSuggestions.length > 0 ||
              services.length > 0 ||
              courseSuggestions.length > 0 ||
              courses.length > 0 ||
              paymentSuggestions.length > 0 ||
              paymentModes.length > 0) && (
              <div className="pt-4 border-t border-gray-100 space-y-6">
                {(facilitySuggestions.length > 0 || facilities.length > 0) && (
                  <DynamicStringListField
                    label="Facilities Available *"
                    items={facilities}
                    onChange={(next) => {
                      setFacilities(next);
                      if (next.length > 0 && errors.facilities) {
                        setErrors((p) => ({ ...p, facilities: "" }));
                      }
                    }}
                    suggestions={facilitySuggestions}
                    placeholder="Add facility..."
                    error={errors.facilities}
                  />
                )}

                {(serviceSuggestions.length > 0 || services.length > 0) && (
                  <DynamicStringListField
                    label="Services Offered *"
                    items={services}
                    onChange={(next) => {
                      setServices(next);
                      if (next.length > 0 && errors.services) {
                        setErrors((p) => ({ ...p, services: "" }));
                      }
                    }}
                    suggestions={serviceSuggestions}
                    placeholder="Add service..."
                    error={errors.services}
                  />
                )}

                {(courseSuggestions.length > 0 || courses.length > 0) && (
                  <DynamicStringListField
                    label="Courses & Training Programs"
                    items={courses}
                    onChange={setCourses}
                    suggestions={courseSuggestions}
                    placeholder="Add course / batch name..."
                  />
                )}

                {(paymentSuggestions.length > 0 || paymentModes.length > 0) && (
                  <div>
                    <label className="text-sm font-semibold text-gray-700 block mb-2">
                      Payment Modes Accepted
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {Array.from(new Set([...paymentSuggestions, ...paymentModes])).map((mode) => {
                        const active = paymentModes.includes(mode);
                        return (
                          <button
                            key={mode}
                            type="button"
                            onClick={() =>
                              setPaymentModes((prev) =>
                                prev.includes(mode)
                                  ? prev.filter((m) => m !== mode)
                                  : [...prev, mode]
                              )
                            }
                            className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition cursor-pointer ${
                              active
                                ? "bg-orange-50 border-[#FF6E04] text-[#FF6E04]"
                                : "bg-white border-gray-300 text-gray-700 hover:bg-gray-50"
                            }`}
                          >
                            {active ? "✓ " : "+ "}
                            {mode}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Opening & Closing Timings */}
            <div className="pt-4 border-t border-gray-100">
              <TimingsEditor
                schedule={workingHours}
                setSchedule={setWorkingHours}
                error={errors.workingHours}
              />
            </div>

            {/* Category-Specific Dynamic Attributes (Backend only) */}
            <AdditionalInfoSection
              additionalFields={catFeatures.additionalFields}
              values={additionalValues}
              setValues={setAdditionalValues}
              errors={errors}
            />

            {/* Admin/Editor Only SEO Control */}
            {canEditSeo && (
              <div className="pt-2">
                <SearchEngineSection
                  seo={seo}
                  setSeo={setSeo}
                  listingTitle={businessName}
                  listingDescription={description}
                  listingAddress={contact.address || contact.city}
                />
              </div>
            )}
          </div>
        )}

        {/* STEP 2: CONTACT & SOCIAL */}
        {step === 2 && (
          <ContactAndSocialSection
            value={contact}
            onChange={updateContact}
            onCitySelect={(cityObj) => setSelectedCityId(String(cityObj.id))}
            cityId={selectedCityId}
            cities={availableCities}
            errors={errors}
            showAddress
            showAlternatePhone
            showSocialAndWebsite
            heading="Business Contact, Location & Social Presence"
          />
        )}

        {/* STEP 3: PHOTOS & LOGO */}
        {step === 3 && (
          <div className="space-y-2">
            <ImageUploadSections
              showLogo
              logo={logo}
              onLogoChange={(nextLogo) => {
                setLogo(nextLogo);
                if (nextLogo.trim() && errors.logo) setErrors((p) => ({ ...p, logo: "" }));
              }}
              images={images}
              onImagesChange={(next) => {
                setImages(next);
                if (next.length > 0 && errors.images) setErrors((p) => ({ ...p, images: "" }));
              }}
              maxImages={10}
              logoLabel="Business Logo / Brand Emblem *"
              galleryLabel="Business Photos & Showcase Gallery *"
            />
            {errors.logo && (
              <p data-error="true" className="text-xs font-medium text-red-500">
                {errors.logo}
              </p>
            )}
            {errors.images && (
              <p data-error="true" className="text-xs font-medium text-red-500">
                {errors.images}
              </p>
            )}
          </div>
        )}

        {/* STEP 4: INR PLAN SELECTION */}
        {step === 4 && (
          <div className="space-y-2">
            <FormPricingTable
              plans={plans}
              selectedPlanId={selectedPlan?.id || ""}
              onSelectPlan={(p) => {
                setSelectedPlan(p);
                if (errors.plan) setErrors((prev) => ({ ...prev, plan: "" }));
              }}
              planType="business"
            />
            {errors.plan && (
              <p data-error="true" className="text-xs font-medium text-red-500">
                {errors.plan}
              </p>
            )}
          </div>
        )}
      </WizardShell>

      {/* Floating AE Posting Tips Button & Popover */}
      <div className="fixed bottom-6 right-6 z-40">
        {tipsOpen && (
          <div className="mb-3 w-80 bg-white rounded-2xl shadow-2xl border border-orange-200 p-4 space-y-2.5">
            <div className="flex items-center justify-between border-b border-gray-100 pb-2">
              <span className="text-xs font-bold text-[#FF6E04] uppercase tracking-wider">
                Step {step} Posting Guide
              </span>
              <button
                type="button"
                onClick={() => setTipsOpen(false)}
                className="text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>
            {activeTipStep.fields.map((item) => (
              <div key={item.title} className="bg-orange-50/50 rounded-lg p-2.5">
                <p className="text-xs font-bold text-gray-800">{item.title}</p>
                <p className="text-[11px] text-gray-600 mt-0.5 leading-relaxed">{item.tip}</p>
              </div>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => setTipsOpen((v) => !v)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xl cursor-pointer transition"
        >
          <Info size={15} className="text-[#FF6E04]" />
          <span>Posting Tips</span>
        </button>
      </div>

      {/* Category Switcher Modal */}
      <ChangeCategoryModal
        isOpen={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        currentCategoryId={activeCategory?.id}
        categories={availableCategories.map((c) => ({
          id: c.id,
          name: c.name,
          slug: c.slug,
          icon: c.icon,
          image: c.image,
        }))}
        onSelectCategory={(cat) => {
          if (cat.slug !== categorySlug) {
            setCategorySlug(cat.slug);
            setSubCategoryId("");
            setFacilities([]);
            setServices([]);
            setCourses([]);
            setPaymentModes([]);
            setAdditionalValues({});
            setExistingFeatureIds({ facilities: [], services: [], courses: [], paymentModes: [] });
            setCatFeaturesLoaded(false);
          }
        }}
      />
    </>
  );
}

export default function BusinessListingFormWizardPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm text-gray-500">Loading Business Wizard...</div>}>
      <BusinessListingWizardInner />
    </Suspense>
  );
}
