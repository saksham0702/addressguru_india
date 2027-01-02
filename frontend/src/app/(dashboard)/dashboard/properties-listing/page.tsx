"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/providers/AuthProvider";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { useToast } from "@/providers/ToastProvider";
import { catalogService } from "@/services/catalog.service";
import { propertyService } from "@/services/property.service";
import { apiClient } from "@/lib/http/apiClient";
import { Plan, PropertyListing } from "@/types";
import {
  DEFAULT_COUNTRY_CODE,
  cleanAndFormatPhone,
  parseStoredPhone,
  validatePhoneDigits,
} from "@/utils/phone";
import { isValidEmail, validateDescriptionContent } from "@/utils/validation";
import { FormStep } from "@/components/forms/FormSteps";
import {
  CategoryBannerHeader,
  PostingTipsCard,
  WizardShell,
  scrollToFirstError,
  validateAdditionalFields,
} from "@/components/forms/WizardShell";
import AdditionalInfoSection from "@/components/forms/AdditionalInfoSection";
import {
  CategoryFeaturesCheckboxes,
  CategoryFeaturesPayload,
  EMPTY_SELECTED_FEATURE_IDS,
  SelectedFeatureIdsState,
  extractSelectedFeatureIds,
  fetchCategoryFieldsAndFeatures,
  mergeSelectedFeatureIds,
} from "@/components/forms/CategoryFeaturesCheckboxes";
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
  PRICE_TYPE_OPTIONS,
  PROPERTY_PURPOSE_OPTIONS,
  PROPERTY_SOLDBY_OPTIONS,
} from "@/components/forms/CategoryCatalogs";

const DRAFT_KEY = "ag_india_draft_property_v1";

const PROPERTY_TIPS = [
  {
    heading: "Highlight Key Specs in Title",
    text: "Include BHK/area, furnishing & landmark (e.g. '3 BHK Luxury Flat Near Sector 18 Metro').",
  },
  {
    heading: "Verified Square Footage & INR Price",
    text: "Enter accurate built-up / carpet area and transparent Sale or Monthly Rent pricing in ₹.",
  },
  {
    heading: "High-Res Interior & Exterior Photos",
    text: "Listings with bright living room, kitchen, balcony & building facade photos get 5× inquiries.",
  },
  {
    heading: "Keep Description Clean",
    text: "Avoid adding personal phone numbers, emails or agency website URLs inside the description.",
  },
];

function PropertiesWizardInner() {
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
  const initialTypeParam = searchParams.get("type")?.toLowerCase();
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const loadedEditKeyRef = useRef<string | null>(null);

  const { user, authReady, isAdmin, city: preferredCity } = useAuth();
  const { cities, categories, myProperties, properties, createProperty, updateProperty } = useClassifieds();
  const { showToast } = useToast();

  const availableCities = cities;
  const livePropertyCategories = useMemo(
    () =>
      categories.filter(
        (c) =>
          String(c.type || "").toLowerCase() === "property" &&
          (c as typeof c & { parentId?: number | string | null }).parentId == null &&
          !/\btest\b/i.test(c.name || "")
      ),
    [categories]
  );

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [draftRestored, setDraftRestored] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [successModal, setSuccessModal] = useState({
    open: false,
    title: "",
    message: "",
    redirectTo: "/dashboard/properties",
  });

  // Step 1: Property Details (loaded from backend DB — no dummy defaults)
  const [selectedCatId, setSelectedCatId] = useState("");
  const [selectedSubCatId, setSelectedSubCatId] = useState("");
  const [purpose, setPurpose] = useState<PropertyListing["listingType"]>(() => {
    if (initialTypeParam === "sale") return "For Sale";
    if (initialTypeParam === "lease") return "For Lease";
    return "For Rent";
  });
  const [propertySubType, setPropertySubType] = useState("");
  const [dynamicFields, setDynamicFields] = useState<AdditionalFieldConfig[]>([]);
  const [catFeatures, setCatFeatures] = useState<CategoryFeaturesPayload>({
    facilities: [],
    services: [],
    courses: [],
    paymentModes: [],
  });
  const [selectedFeatureIds, setSelectedFeatureIds] =
    useState<SelectedFeatureIdsState>(EMPTY_SELECTED_FEATURE_IDS);
  const [soldBy, setSoldBy] = useState(PROPERTY_SOLDBY_OPTIONS[0].value);
  const [availableFrom, setAvailableFrom] = useState("");
  const [areaSize, setAreaSize] = useState("");
  const [areaUnit, setAreaUnit] = useState<"Sq. Ft." | "Sq. Yards" | "Sq. Meters">("Sq. Ft.");
  const [floorNumber, setFloorNumber] = useState("");
  const [reraId, setReraId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priceType, setPriceType] = useState("amount");
  const [price, setPrice] = useState("");
  const [rentalPeriod, setRentalPeriod] = useState<"monthly" | "yearly">("monthly");
  const [additionalValues, setAdditionalValues] = useState<Record<string, string | string[]>>({});
  const [seo, setSeo] = useState<SeoMetadataState>({ title: "", description: "" });

  // Step 2: Property Photos
  const [images, setImages] = useState<string[]>([]);

  // Step 3: Contact & Address
  const parsedPhone = parseStoredPhone(user?.phone);
  const [contact, setContact] = useState<ContactAndSocialState>({
    name: user?.name || "",
    email: user?.email || "",
    countryCode: parsedPhone.countryCode || DEFAULT_COUNTRY_CODE,
    mobile: parsedPhone.number || "",
    altCountryCode: DEFAULT_COUNTRY_CODE,
    altMobile: "",
    address: "",
    pincode: "",
    city: preferredCity || availableCities[0]?.name || "",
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
  // Step 4: Plan (loaded from backend API — NO default selection)
  const [plans, setPlans] = useState<Plan[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
  const [pendingPlanId, setPendingPlanId] = useState<string>("");
  const [pendingSubCatId, setPendingSubCatId] = useState<string>("");
  const [pendingCatId, setPendingCatId] = useState<string>("");
  const rawSeoRef = useRef<Record<string, any>>({});
  const didRestoreDraftRef = useRef(false);

  useEffect(() => {
    catalogService
      .getPlans("PROPERTY")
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

  useEffect(() => {
    if (!pendingCatId || livePropertyCategories.length === 0) return;
    const matchedCat = livePropertyCategories.find((c) => String(c.id) === String(pendingCatId));
    if (matchedCat) {
      setSelectedCatId(String(matchedCat.id));
      if (pendingSubCatId) {
        const subMatch = matchedCat.subCategories?.find((s) => String(s.id) === String(pendingSubCatId));
        if (subMatch) setPropertySubType(subMatch.name);
      }
    }
  }, [pendingCatId, pendingSubCatId, livePropertyCategories]);

  const urlMatchedCategory = useMemo(() => {
    if (editId || (!initialCatParam && !initialCatSlug) || livePropertyCategories.length === 0) {
      return undefined;
    }
    const catTarget = (initialCatParam || initialCatSlug || "").trim();
    return livePropertyCategories.find(
      (c) =>
        String(c.id) === String(catTarget) ||
        c.slug.toLowerCase() === catTarget.toLowerCase() ||
        c.name.toLowerCase() === catTarget.toLowerCase() ||
        (initialCatSlug && c.slug.toLowerCase() === initialCatSlug.toLowerCase())
    );
  }, [editId, initialCatParam, initialCatSlug, livePropertyCategories]);

  const activeLiveCategory = useMemo(
    () =>
      livePropertyCategories.find(
        (c) =>
          String(c.id) === String(selectedCatId) ||
          c.slug.toLowerCase() === String(selectedCatId).toLowerCase()
      ) ||
      urlMatchedCategory ||
      livePropertyCategories[0],
    [livePropertyCategories, selectedCatId, urlMatchedCategory]
  );

  useEffect(() => {
    if (!activeLiveCategory) return;
    if (!selectedCatId && (!initialCatParam && !initialCatSlug || urlMatchedCategory)) {
      setSelectedCatId(String(activeLiveCategory.id));
    }
    let active = true;
    fetchCategoryFieldsAndFeatures(activeLiveCategory.slug, {
      excludeLabels: ["property sub-type"],
    })
      .then((res) => {
        if (!active) return;
        setCatFeatures({
          facilities: res.facilities,
          services: res.services,
          courses: res.courses,
          paymentModes: res.paymentModes,
        });
        setDynamicFields(res.additionalFields);
      })
      .catch(() => {
        if (active) {
          setCatFeatures({ facilities: [], services: [], courses: [], paymentModes: [] });
          setDynamicFields([]);
        }
      });
    return () => {
      active = false;
    };
  }, [activeLiveCategory?.id, activeLiveCategory?.slug]);

  useEffect(() => {
    if (editId) return;
    if (initialTypeParam === "sale") setPurpose("For Sale");
    else if (initialTypeParam === "rent") setPurpose("For Rent");
    else if (initialTypeParam === "lease") setPurpose("For Lease");
  }, [editId, initialTypeParam]);

  useEffect(() => {
    if ((!initialCatParam && !initialCatSlug) || editId || livePropertyCategories.length === 0) return;
    const catTarget = initialCatParam || initialCatSlug || "";
    const match = livePropertyCategories.find(
      (c) =>
        String(c.id) === String(catTarget) ||
        c.slug.toLowerCase() === catTarget.toLowerCase() ||
        (initialCatSlug && c.slug.toLowerCase() === initialCatSlug.toLowerCase())
    );
    if (match) {
      setSelectedCatId(String(match.id));
      if (initialSubParam || initialSubNameParam) {
        const subTarget = initialSubParam || initialSubNameParam || "";
        const subMatch = match.subCategories?.find(
          (s) =>
            String(s.id) === String(subTarget) ||
            s.slug.toLowerCase() === subTarget.toLowerCase() ||
            s.name.toLowerCase() === subTarget.toLowerCase() ||
            (initialSubNameParam &&
              (s.slug.toLowerCase() === initialSubNameParam.toLowerCase() ||
                s.name.toLowerCase() === initialSubNameParam.toLowerCase()))
        );
        if (subMatch) {
          setSelectedSubCatId(String(subMatch.id));
          setPropertySubType(subMatch.name);
        } else if (initialSubParam && /^\d+$/.test(initialSubParam)) {
          setSelectedSubCatId(initialSubParam);
        }
      }
    }
  }, [initialCatParam, initialCatSlug, initialSubParam, initialSubNameParam, editId, livePropertyCategories]);

  useEffect(() => {
    const populateFromExisting = (existing: PropertyListing) => {
      const ext = existing as PropertyListing & {
        categoryId?: number;
        subCategory?: string;
        subCategoryId?: number;
        soldBy?: string;
        priceType?: string;
        priceNegotiable?: boolean;
        areaUnit?: string;
        additionalFields?: Record<string, string | string[]>;
        seo?: { title?: string; description?: string };
        planId?: number;
        plan?: Plan;
      };
      setEditingRecordId(String(existing.id));
      if (existing.slug) setEditingSlug(String(existing.slug));
      if (ext.categoryId) {
        setSelectedCatId(String(ext.categoryId));
        setPendingCatId(String(ext.categoryId));
      } else if (existing.category) {
        const catMatch = livePropertyCategories.find(
          (c) => c.name.toLowerCase() === String(existing.category).toLowerCase()
        );
        if (catMatch) setSelectedCatId(String(catMatch.id));
      }
      if (ext.subCategoryId) {
        setSelectedSubCatId(String(ext.subCategoryId));
        setPendingSubCatId(String(ext.subCategoryId));
      }
      if (ext.subCategory) {
        setPropertySubType(String(ext.subCategory));
      } else if (ext.subCategoryId) {
        const matchedCat = livePropertyCategories.find(
          (c) => String(c.id) === String(ext.categoryId || selectedCatId)
        );
        const subMatch = matchedCat?.subCategories?.find(
          (s) => String(s.id) === String(ext.subCategoryId)
        );
        if (subMatch) setPropertySubType(subMatch.name);
      }
      if (ext.soldBy) {
        const s = String(ext.soldBy).toLowerCase();
        setSoldBy(
          s.includes("broker") || s.includes("agent")
            ? "broker"
            : s.includes("builder") || s.includes("agency")
              ? "agency"
              : "owner"
        );
      }
      setPurpose(existing.listingType || "For Rent");
      setTitle(existing.title || "");
      setDescription(existing.description || "");
      if ((ext as any).caeNumber) {
        setReraId(String((ext as any).caeNumber));
      }
      const afObj =
        ext.additionalFields && typeof ext.additionalFields === "object" && !Array.isArray(ext.additionalFields)
          ? (ext.additionalFields as Record<string, any>)
          : {};
      if (afObj.availableFrom) {
        setAvailableFrom(String(afObj.availableFrom));
      }
      if (ext.priceType === "free") {
        setPriceType("free");
      } else if (ext.priceType === "contact" || ext.priceType === "contact_for_price") {
        setPriceType("contact");
      } else if (ext.priceNegotiable) {
        setPriceType("negotiable");
      } else if (ext.priceType === "negotiable") {
        setPriceType("negotiable");
      } else if (!existing.price && !ext.priceType) {
        setPriceType("contact");
      } else {
        setPriceType("amount");
      }
      if (existing.pricePeriod === "monthly" || existing.pricePeriod === "yearly") {
        setRentalPeriod(existing.pricePeriod);
      }
      setPrice(existing.price ? String(existing.price) : "");
      setAreaSize(existing.areaSqFt ? String(existing.areaSqFt) : "");
      if (ext.areaUnit) {
        const compactUnit = ext.areaUnit.toLowerCase().replace(/[\s._-]/g, "");
        if (compactUnit === "sqft" || compactUnit === "sqfeet") setAreaUnit("Sq. Ft.");
        else if (compactUnit === "sqm" || compactUnit === "sqmeter" || compactUnit === "sqmeters") setAreaUnit("Sq. Meters");
        else if (compactUnit === "sqyd" || compactUnit === "sqyds" || compactUnit === "sqyard" || compactUnit === "sqyards") setAreaUnit("Sq. Yards");
      }
      setFloorNumber(existing.floorNumber || "");
      const { selectedFeatureIds: parsedFeatures, cleanAdditionalFields } =
        extractSelectedFeatureIds(afObj, (ext as any).paymentModes);
      setSelectedFeatureIds(parsedFeatures);
      if (Object.keys(cleanAdditionalFields).length > 0) {
        setAdditionalValues(cleanAdditionalFields);
      }
      if (ext.seo && typeof ext.seo === "object" && !Array.isArray(ext.seo)) {
        rawSeoRef.current = { ...(ext.seo as Record<string, any>) };
        setSeo({ title: ext.seo.title || "", description: ext.seo.description || "" });
      } else {
        rawSeoRef.current = {};
      }
      if (ext.plan) {
        setSelectedPlan(ext.plan);
        setPendingPlanId("");
      } else if (ext.planId) {
        setPendingPlanId(String(ext.planId));
        setSelectedPlan((prev) => plans.find((p) => String(p.id) === String(ext.planId)) || prev);
      }
      if ((ext as any).cityId) setSelectedCityId(String((ext as any).cityId));
      setImages(existing.images || []);
      const storedCC = existing.countryCode || "";
      const storedAltCC = (ext as any).altCountryCode || "";
      const parsedMob = storedCC
        ? { countryCode: storedCC, number: cleanAndFormatPhone(existing.phone || "", storedCC) }
        : parseStoredPhone(existing.phone || "");
      const parsedAlt = storedAltCC
        ? { countryCode: storedAltCC, number: cleanAndFormatPhone((ext as any).alternateMobileNumber || "", storedAltCC) }
        : parseStoredPhone((ext as any).alternateMobileNumber || "");
      setContact((p) => ({
        ...p,
        name: existing.contactName || (editId ? "" : user?.name || ""),
        email: existing.email || "",
        countryCode: parsedMob.countryCode || DEFAULT_COUNTRY_CODE,
        mobile: parsedMob.number || "",
        altCountryCode: parsedAlt.countryCode || DEFAULT_COUNTRY_CODE,
        altMobile: parsedAlt.number || "",
        city: existing.city || p.city,
        locality: existing.locality || "",
        address: existing.address || "",
        pincode: (ext as any).pincode || "",
      }));
    };

    if (editId) {
      if (!authReady) return;
      if (loadedEditKeyRef.current === editId) return;
      loadedEditKeyRef.current = editId;
      let active = true;
      propertyService
        .getPropertyBySlug(editId, true)
        .then((res) => {
          if (active && res) populateFromExisting(res);
          else if (active) showToast("Could not load property for editing.", "error");
        })
        .catch((err: any) => {
          if (!active) return;
          const fallback =
            myProperties.find((p) => String(p.id) === String(editId) || p.slug === editId) ||
            properties.find((p) => String(p.id) === String(editId) || p.slug === editId);
          if (fallback) populateFromExisting(fallback);
          else showToast(err?.message || "Failed to load property for editing.", "error");
        });
      return () => {
        active = false;
      };
    }
    if (typeof window === "undefined" || didRestoreDraftRef.current) return;
    didRestoreDraftRef.current = true;
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (!initialCatParam && !initialCatSlug && d.selectedCatId) {
        setSelectedCatId(String(d.selectedCatId));
      }
      if (!initialTypeParam && d.purpose) setPurpose(d.purpose);
      if (!initialSubParam && !initialSubNameParam && d.propertySubType) {
        setPropertySubType(d.propertySubType);
      }
      if (!initialSubParam && !initialSubNameParam && d.selectedSubCatId) {
        setSelectedSubCatId(String(d.selectedSubCatId));
      }
      if (d.soldBy) setSoldBy(d.soldBy);
      if (d.availableFrom) setAvailableFrom(d.availableFrom);
      if (d.reraId) setReraId(d.reraId);
      if (d.areaSize) setAreaSize(d.areaSize);
      if (d.areaUnit) setAreaUnit(d.areaUnit);
      if (d.rentalPeriod) setRentalPeriod(d.rentalPeriod);
      if (d.floorNumber) setFloorNumber(d.floorNumber);
      if (d.title) setTitle(d.title);
      if (d.description) setDescription(d.description);
      if (d.priceType) setPriceType(d.priceType);
      if (d.price) setPrice(d.price);
      if (d.selectedCityId) setSelectedCityId(String(d.selectedCityId));
      if (d.seo && typeof d.seo === "object") setSeo(d.seo);
      if (Array.isArray(d.images)) setImages(d.images);
      if (d.additionalValues) setAdditionalValues(d.additionalValues);
      if (d.contact) setContact((p) => ({ ...p, ...d.contact }));
      setDraftRestored(true);
    } catch {
      // ignore corrupted draft
    }
  }, [editId, authReady]);

  const handleSaveDraft = () => {
    try {
      localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({
          selectedCatId,
          selectedSubCatId,
          selectedCityId,
          purpose,
          propertySubType,
          soldBy,
          availableFrom,
          reraId,
          areaSize,
          areaUnit,
          rentalPeriod,
          floorNumber,
          title,
          description,
          priceType,
          price,
          additionalValues,
          images,
          seo,
          contact,
        })
      );
      showToast("Property draft saved locally!");
    } catch {
      showToast("Unable to save draft", "error");
    }
  };

  const handleClearDraft = () => {
    if (typeof window !== "undefined") localStorage.removeItem(DRAFT_KEY);
    setTitle("");
    setDescription("");
    setPrice("");
    setAreaSize("");
    setFloorNumber("");
    setAvailableFrom("");
    setReraId("");
    setImages([]);
    setSeo({ title: "", description: "" });
    rawSeoRef.current = {};
    setSelectedCityId("");
    setAdditionalValues({});
    setDraftRestored(false);
    showToast("Property draft discarded.");
  };

  const requiresNumericPrice = priceType === "amount" || priceType === "negotiable";

  const validateStep = (targetStep: number): boolean => {
    const nextErrs: Record<string, string> = {};

    if (targetStep === 1) {
      if (!title.trim() || title.trim().length < 5) {
        nextErrs.title = "Property headline is required (min 5 characters)";
      }
      if (!areaSize || Number(areaSize) <= 0) {
        nextErrs.areaSize = "Enter valid area size";
      }
      if (requiresNumericPrice && (!price || Number(price) <= 0)) {
        nextErrs.price = "Enter valid property price in ₹ INR";
      }
      const descLen = description.trim().length;
      if (descLen < 30) {
        nextErrs.description = "Write a clear property description (min 30 characters)";
      } else if (descLen > 2000) {
        nextErrs.description = "Property description cannot exceed 2000 characters";
      } else {
        const ruleMsg = validateDescriptionContent(description);
        if (ruleMsg) nextErrs.description = ruleMsg;
      }
      Object.assign(
        nextErrs,
        validateAdditionalFields(dynamicFields, additionalValues)
      );
    }

    if (targetStep === 2) {
      if (images.length === 0) {
        nextErrs.images = "Please upload at least 1 property photo";
      }
    }

    if (targetStep === 3) {
      if (!contact.name.trim()) nextErrs.name = "Owner / Agent name is required";
      if (!isValidEmail(contact.email)) nextErrs.email = "Valid email is required";
      const phoneErr = validatePhoneDigits(contact.mobile, contact.countryCode, "Mobile number");
      if (phoneErr) nextErrs.mobile = phoneErr;
      if (!contact.city.trim()) nextErrs.city = "City is required";
      if (!/^\d{6}$/.test(contact.pincode.trim())) {
        nextErrs.pincode = "Enter a valid 6-digit PIN code";
      }
      if (!contact.address.trim()) nextErrs.address = "Property address / society is required";
      else if (contact.address.trim().length > ADDRESS_MAX_LENGTH) {
        nextErrs.address = `Street address must be ${ADDRESS_MAX_LENGTH} characters or fewer`;
      }
    }

    if (targetStep === 4) {
      if (plans.length > 0 && !selectedPlan) {
        nextErrs.plan = "Please select a listing plan before submitting";
      }
    }

    setErrors(nextErrs);
    if (Object.keys(nextErrs).length > 0) {
      showToast(Object.values(nextErrs)[0] || "Please complete highlighted required fields", "error");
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
    const matchedCity = availableCities.find(
      (c) => c.name.toLowerCase() === contact.city.trim().toLowerCase()
    );
    const numericCatId = Number(activeLiveCategory?.id);
    const matchedSub = activeLiveCategory?.subCategories?.find(
      (s) =>
        (selectedSubCatId && String(s.id) === String(selectedSubCatId)) ||
        (propertySubType && s.name.toLowerCase() === propertySubType.toLowerCase())
    );
    const numericSubCatId = Number(selectedSubCatId || matchedSub?.id);
    const numericCityId = Number(selectedCityId || matchedCity?.id);
    const numericPlanId = Number(selectedPlan?.id);

    if (targetStep === 1) {
      const mergedAdditionalFields = mergeSelectedFeatureIds(
        {
          ...additionalValues,
          ...(availableFrom ? { availableFrom } : {}),
        },
        selectedFeatureIds
      );
      const existingTarget = editingSlug || editingRecordId || editId;
      return {
        ...(Number.isInteger(numericCatId) && numericCatId > 0 ? { categoryId: numericCatId } : {}),
        ...(Number.isInteger(numericSubCatId) && numericSubCatId > 0 ? { subCategoryId: numericSubCatId } : { subCategoryId: null }),
        title: title.trim(),
        purpose: purpose.toLowerCase().replace(/^for\s+/, ""),
        soldBy,
        caeNumber: reraId.trim() || null,
        priceType,
        priceNegotiable: priceType === "negotiable",
        priceAmount: requiresNumericPrice ? Number(price) : 0,
        priceCurrency: "INR",
        pricePeriod: purpose === "For Sale" ? "one-time" : rentalPeriod,
        areaSize: Number(areaSize) || parseSqFt(),
        areaUnit,
        floorNumber: floorNumber.trim() || undefined,
        paymentModes: selectedFeatureIds.paymentModes,
        additionalFields: mergedAdditionalFields,
        description: description.trim(),
        ...(isAdminOrEditor || !existingTarget
          ? {
              seo: {
                ...rawSeoRef.current,
                title: seo.title.trim() || title.trim(),
                description: seo.description.trim() || description.trim().slice(0, 160),
              },
            }
          : {}),
        ...(!existingTarget ? { stepCompleted: 1 } : {}),
      };
    }

    if (targetStep === 2) {
      return { images };
    }

    if (targetStep === 3) {
      return {
        ...(Number.isInteger(numericCityId) && numericCityId > 0 ? { cityId: numericCityId } : {}),
        locality: contact.locality.trim(),
        address: contact.address.trim(),
        pincode: contact.pincode.trim() || null,
        contactPersonName: contact.name.trim(),
        email: contact.email.trim(),
        countryCode: contact.countryCode,
        mobileNumber: cleanAndFormatPhone(contact.mobile, contact.countryCode),
        altCountryCode: contact.altMobile ? contact.altCountryCode : null,
        alternateMobileNumber: contact.altMobile
          ? cleanAndFormatPhone(contact.altMobile, contact.altCountryCode)
          : null,
      };
    }

    return {
      ...(Number.isInteger(numericPlanId) && numericPlanId > 0 ? { planId: numericPlanId } : {}),
      stepCompleted: 4,
    };
  };

  const persistStep = async (targetStep: number): Promise<PropertyListing | null> => {
    const payload = buildStepPayload(targetStep);
    const targetIdentifier = editingSlug || editingRecordId || editId;
    if (targetIdentifier) {
      const updated = await propertyService.savePropertyStep(targetIdentifier, targetStep, payload);
      if (updated?.id) setEditingRecordId(String(updated.id));
      if (updated?.slug) setEditingSlug(String(updated.slug));
      return updated;
    }
    const created = await createProperty(payload as Partial<PropertyListing>);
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

  const parseSqFt = () => {
    const num = Number(areaSize) || 1000;
    if (areaUnit === "Sq. Yards") return Math.round(num * 9);
    if (areaUnit === "Sq. Meters") return Math.round(num * 10.764);
    return Math.round(num);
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
      let saved: PropertyListing | null = null;
      if (!targetIdentifier) {
        await persistStep(1);
        await persistStep(2);
        await persistStep(3);
        saved = await persistStep(4);
      } else if (isAdminEditing) {
        saved = await persistStep(step);
      } else {
        saved = await persistStep(4);
      }

      setSuccessModal({
        open: true,
        title: targetIdentifier ? "Property Listing Updated!" : "Property Listing Published!",
        message: `"${saved?.title || title.trim()}" is saved and resolves under /properties/${saved?.slug || ""}.`,
        redirectTo: isAdmin ? "/admin/property-listings" : "/dashboard/properties",
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save property listing", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const steps: FormStep[] = [
    { step: 1, title: "Property Info", description: "Specs, Area & Price", active: step === 1, completed: step > 1 },
    { step: 2, title: "Property Photos", description: "Rooms, Exterior & Plan", active: step === 2, completed: step > 2 },
    { step: 3, title: "Owner & Location", description: "Contact & Exact Address", active: step === 3, completed: step > 3 },
    { step: 4, title: "Select Plan", description: "Choose Property Package", active: step === 4, completed: false },
  ];

  const inputBase =
    "w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm outline-none bg-white focus:border-[#FF6E04] focus:ring-2 focus:ring-orange-100";

  const canEditSeo = isAdmin || user?.role === "admin" || user?.role === "editor";

  return (
    <>
      <WizardShell
        categoryName="Real Estate Property"
        subCategoryName={`${activeLiveCategory?.name || "Property"} (${purpose})`}
        fallbackBackHref="/dashboard/properties"
        steps={steps}
        currentStep={step}
        totalSteps={4}
        onStepClick={(s) => {
          const isAdminEditing = isAdmin && Boolean(editingSlug || editingRecordId || editId);
          if (isAdminEditing || s < step || validateStep(step)) setStep(s);
        }}
        onPrev={() => setStep((s) => Math.max(1, s - 1))}
        onNext={handleNext}
        onSubmit={handleSubmit}
        onSaveDraft={handleSaveDraft}
        draftRestored={draftRestored}
        onClearDraft={handleClearDraft}
        submitting={submitting}
        submitLabel={editId ? "Save Changes" : "Publish Property"}
        rightSidebar={
          step === 1 ? (
            <PostingTipsCard title="Property Posting Tips" tips={PROPERTY_TIPS} />
          ) : undefined
        }
        successModal={successModal}
        onSuccessClose={() => setSuccessModal((p) => ({ ...p, open: false }))}
      >
        {/* STEP 1: PROPERTY DETAILS */}
        {step === 1 && (
          <div className="space-y-6">
            <CategoryBannerHeader
              icon={activeLiveCategory?.icon}
              categoryName={activeLiveCategory?.name || "Select Property Category"}
              onChangeClick={() => setCatModalOpen(true)}
            />

            {/* Purpose Pills matching AE */}
            <div>
              <label className="text-sm font-semibold text-gray-700 block mb-2">
                Property Purpose <span className="text-red-500">*</span>
              </label>
              <div className="flex flex-wrap gap-2.5">
                {PROPERTY_PURPOSE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setPurpose(opt.value as PropertyListing["listingType"])}
                    className={`px-5 py-2 rounded-xl border text-xs font-bold transition cursor-pointer ${
                      purpose === opt.value
                        ? "bg-[#FF6E04] border-[#FF6E04] text-white shadow-xs"
                        : "bg-white border-gray-300 text-gray-700 hover:bg-orange-50"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {(activeLiveCategory?.subCategories?.length ?? 0) > 0 && (
                <div>
                  <label className="text-sm font-semibold text-gray-700 block mb-1.5">
                    Property Sub-Type <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={propertySubType}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPropertySubType(val);
                      const subMatch = activeLiveCategory?.subCategories?.find(
                        (s) => s.name === val
                      );
                      setSelectedSubCatId(subMatch ? String(subMatch.id) : "");
                    }}
                    className={inputBase}
                  >
                    <option value="">All / General</option>
                    {(activeLiveCategory?.subCategories || []).map((sub) => (
                      <option key={sub.id} value={sub.name}>
                        {sub.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="text-sm font-semibold text-gray-700 block mb-1.5">
                  Posted / Sold By
                </label>
                <select
                  value={soldBy}
                  onChange={(e) => setSoldBy(e.target.value)}
                  className={inputBase}
                >
                  {PROPERTY_SOLDBY_OPTIONS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="text-sm font-semibold text-gray-700 block mb-1.5">
                  Property Headline / Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. 3 BHK Semi-Furnished Apartment in Bandra West"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (errors.title) setErrors((p) => ({ ...p, title: "" }));
                  }}
                  className={inputBase}
                />
                {errors.title && <p className="text-xs text-red-500 mt-1">{errors.title}</p>}
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700 block mb-1.5">
                  Area Size <span className="text-red-500">*</span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min="1"
                    placeholder="1250"
                    value={areaSize}
                    onChange={(e) => {
                      setAreaSize(e.target.value);
                      if (errors.areaSize) setErrors((p) => ({ ...p, areaSize: "" }));
                    }}
                    className={`flex-1 ${inputBase}`}
                  />
                  <select
                    value={areaUnit}
                    onChange={(e) =>
                      setAreaUnit(e.target.value as "Sq. Ft." | "Sq. Yards" | "Sq. Meters")
                    }
                    className="border border-gray-300 rounded-lg px-2.5 py-2.5 text-xs font-semibold bg-gray-50 outline-none"
                  >
                    <option value="Sq. Ft.">Sq. Ft.</option>
                    <option value="Sq. Yards">Sq. Yards</option>
                    <option value="Sq. Meters">Sq. Meters</option>
                  </select>
                </div>
                {errors.areaSize && (
                  <p className="text-xs text-red-500 mt-1">{errors.areaSize}</p>
                )}
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700 block mb-1.5">
                  Available / Possession Date
                </label>
                <input
                  type="date"
                  value={availableFrom}
                  onChange={(e) => setAvailableFrom(e.target.value)}
                  className={inputBase}
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700 block mb-1.5">
                  Floor / Tower Info <span className="text-xs font-normal text-gray-400">(Optional)</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. 8th Floor out of 14"
                  value={floorNumber}
                  onChange={(e) => setFloorNumber(e.target.value)}
                  className={inputBase}
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700 block mb-1.5">
                  RERA Registration ID <span className="text-xs font-normal text-gray-400">(Optional)</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. PRM/KA/RERA/1251/..."
                  value={reraId}
                  onChange={(e) => setReraId(e.target.value.toUpperCase())}
                  className={inputBase}
                />
              </div>

              {/* Price Section */}
              <div>
                <label className="text-sm font-semibold text-gray-700 block mb-1.5">
                  Price Type <span className="text-red-500">*</span>
                </label>
                <select
                  value={priceType}
                  onChange={(e) => setPriceType(e.target.value)}
                  className={inputBase}
                >
                  {PRICE_TYPE_OPTIONS.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>

              {requiresNumericPrice && (
                <div>
                  <label className="text-sm font-semibold text-gray-700 block mb-1.5">
                    Amount (₹ INR) <span className="text-red-500">*</span>
                  </label>
                  <div className="flex gap-2">
                    <div className="flex-1 flex items-center border border-gray-300 rounded-lg overflow-hidden bg-white focus-within:ring-2 focus-within:ring-orange-100 focus-within:border-[#FF6E04]">
                      <span className="px-3 py-2.5 bg-gray-50 border-r border-gray-200 text-xs font-bold text-gray-700">
                        ₹
                      </span>
                      <input
                        type="number"
                        min="1"
                        placeholder={purpose === "For Sale" ? "9500000" : "45000"}
                        value={price}
                        onChange={(e) => {
                          setPrice(e.target.value);
                          if (errors.price) setErrors((p) => ({ ...p, price: "" }));
                        }}
                        className="flex-1 px-3 py-2.5 text-sm outline-none"
                      />
                    </div>
                    {purpose !== "For Sale" && (
                      <select
                        value={rentalPeriod}
                        onChange={(e) =>
                          setRentalPeriod(e.target.value as "monthly" | "yearly")
                        }
                        className="border border-gray-300 rounded-lg px-2.5 py-2.5 text-xs font-semibold bg-gray-50 outline-none"
                      >
                        <option value="monthly">/ Month</option>
                        <option value="yearly">/ Year</option>
                      </select>
                    )}
                  </div>
                  {errors.price && <p className="text-xs text-red-500 mt-1">{errors.price}</p>}
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-semibold text-gray-700">
                  Property Description <span className="text-red-500">*</span>
                </label>
                <span className="text-[11px] text-gray-400">
                  {description.length}/2000 chars (min 30, max 2000 — no phones/emails/URLs)
                </span>
              </div>
              <textarea
                rows={4}
                maxLength={2000}
                placeholder="Describe proximity to metro/highways, sunlight, parking allotment, interiors & neighborhood..."
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  if (errors.description) setErrors((p) => ({ ...p, description: "" }));
                }}
                className={`${inputBase} resize-y`}
              />
              {errors.description && (
                <p className="text-xs text-red-500 mt-1">{errors.description}</p>
              )}
            </div>

            {(catFeatures.facilities.length > 0 ||
              catFeatures.services.length > 0 ||
              catFeatures.courses.length > 0 ||
              catFeatures.paymentModes.length > 0) && (
              <div className="pt-4 border-t border-gray-100">
                <CategoryFeaturesCheckboxes
                  options={catFeatures}
                  selected={selectedFeatureIds}
                  onChange={setSelectedFeatureIds}
                  errors={errors}
                  clearError={(key) => setErrors((p) => ({ ...p, [key]: "" }))}
                />
              </div>
            )}

            <AdditionalInfoSection
              additionalFields={dynamicFields}
              values={additionalValues}
              setValues={setAdditionalValues}
              errors={errors}
            />

            {canEditSeo && (
              <SearchEngineSection
                seo={seo}
                setSeo={setSeo}
                listingTitle={title}
                listingDescription={description}
                listingAddress={contact.address || contact.city}
              />
            )}
          </div>
        )}

        {/* STEP 2: PROPERTY PHOTOS */}
        {step === 2 && (
          <div className="space-y-2">
            <ImageUploadSections
              showLogo={false}
              images={images}
              onImagesChange={(next) => {
                setImages(next);
                if (next.length > 0 && errors.images) setErrors((p) => ({ ...p, images: "" }));
              }}
              maxImages={10}
              galleryLabel="Property & Interior Photos *"
              galleryHelperText="Upload clear exterior, living area, bedrooms, kitchen & floor plan photos."
            />
            {errors.images && (
              <p data-error="true" className="text-xs font-medium text-red-500">
                {errors.images}
              </p>
            )}
          </div>
        )}

        {/* STEP 3: OWNER & LOCATION */}
        {step === 3 && (
          <ContactAndSocialSection
            value={contact}
            onChange={(key, val) => {
              setContact((p) => ({ ...p, [key]: val }));
              if (errors[key]) setErrors((p) => ({ ...p, [key]: "" }));
            }}
            onCitySelect={(cityObj) => setSelectedCityId(String(cityObj.id))}
            cityId={selectedCityId}
            cities={availableCities}
            errors={errors}
            showAddress
            showAlternatePhone
            showSocialAndWebsite={false}
            heading="Owner / Broker Contact & Exact Property Address"
          />
        )}

        {/* STEP 4: PLANS */}
        {step === 4 && (
          <FormPricingTable
            plans={plans}
            selectedPlanId={selectedPlan?.id || ""}
            onSelectPlan={(plan) => {
              setSelectedPlan(plan);
              if (errors.plan) setErrors((p) => ({ ...p, plan: "" }));
            }}
            planType="property"
            error={errors.plan}
          />
        )}
      </WizardShell>

      <ChangeCategoryModal
        isOpen={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        currentCategoryId={activeLiveCategory ? String(activeLiveCategory.id) : ""}
        categories={livePropertyCategories.map((c) => ({
          id: String(c.id),
          name: c.name,
          slug: c.slug,
          icon: c.icon,
          image: c.image,
        }))}
        onSelectCategory={(cat) => {
          setSelectedCatId(cat.id);
          setSelectedSubCatId("");
          setPropertySubType("");
          setAdditionalValues({});
        }}
      />
    </>
  );
}

export default function PropertiesListingWizardPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm text-gray-500">Loading Property Wizard...</div>}>
      <PropertiesWizardInner />
    </Suspense>
  );
}
