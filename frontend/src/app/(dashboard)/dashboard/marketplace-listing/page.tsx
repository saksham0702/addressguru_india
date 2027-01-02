"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/providers/AuthProvider";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { useToast } from "@/providers/ToastProvider";
import { catalogService } from "@/services/catalog.service";
import { marketplaceService } from "@/services/marketplace.service";
import { apiClient } from "@/lib/http/apiClient";
import { MarketplaceListing, Plan } from "@/types";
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
  MARKETPLACE_CONDITIONS,
  PRICE_TYPE_OPTIONS,
} from "@/components/forms/CategoryCatalogs";

const DRAFT_KEY = "ag_india_draft_marketplace_v1";

const MARKETPLACE_TIPS = [
  {
    heading: "Accurate Product Title",
    text: "Include Brand, Model & key specs (e.g. 'Apple MacBook Pro M2 16GB/512GB Space Grey').",
  },
  {
    heading: "Fair INR Pricing",
    text: "Listings with realistic fixed or negotiable prices in ₹ receive 4× faster buyer calls.",
  },
  {
    heading: "Genuine Product Photos",
    text: "Upload 3-5 clear daylight pictures showing all sides and original bill/box if available.",
  },
  {
    heading: "No Contact Info in Text",
    text: "Never write phone numbers, emails or external URLs inside the title or description box.",
  },
];

function MarketplaceWizardInner() {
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
  const {
    cities,
    categories,
    myMarketplaceItems,
    marketplaceItems,
    createMarketplaceItem,
    updateMarketplaceItem,
  } = useClassifieds();
  const { showToast } = useToast();

  const availableCities = cities;
  const liveMarketplaceCategories = useMemo(
    () =>
      categories.filter(
        (c) =>
          String(c.type || "").toLowerCase() === "marketplace" &&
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
    redirectTo: "/dashboard/marketplace",
  });

  // Step 1: Product Info (loaded from backend DB — no dummy categories)
  const [selectedCatId, setSelectedCatId] = useState("");
  const [selectedSubCatId, setSelectedSubCatId] = useState("");
  const [subCategory, setSubCategory] = useState("");
  const [dynamicFields, setDynamicFields] = useState<AdditionalFieldConfig[]>([]);
  const [catFeatures, setCatFeatures] = useState<CategoryFeaturesPayload>({
    facilities: [],
    services: [],
    courses: [],
    paymentModes: [],
  });
  const [selectedFeatureIds, setSelectedFeatureIds] =
    useState<SelectedFeatureIdsState>(EMPTY_SELECTED_FEATURE_IDS);
  const [condition, setCondition] =
    useState<MarketplaceListing["condition"]>("Like New");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priceType, setPriceType] = useState("amount");
  const [price, setPrice] = useState("");
  const [additionalValues, setAdditionalValues] = useState<Record<string, string | string[]>>({});
  const [seo, setSeo] = useState<SeoMetadataState>({ title: "", description: "" });

  // Step 2: Photos
  const [images, setImages] = useState<string[]>([]);

  // Step 3: Seller Contact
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
  const [pendingCatId, setPendingCatId] = useState<string>("");
  const [pendingSubCatId, setPendingSubCatId] = useState<string>("");
  const rawSeoRef = useRef<Record<string, any>>({});
  const didRestoreDraftRef = useRef(false);

  useEffect(() => {
    catalogService
      .getPlans("MARKETPLACE")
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
    if (!pendingCatId || liveMarketplaceCategories.length === 0) return;
    const matchedCat = liveMarketplaceCategories.find((c) => String(c.id) === String(pendingCatId));
    if (matchedCat) {
      setSelectedCatId(String(matchedCat.id));
      if (pendingSubCatId) {
        const subMatch = matchedCat.subCategories?.find((s) => String(s.id) === String(pendingSubCatId));
        if (subMatch) setSubCategory(subMatch.name);
      }
    }
  }, [pendingCatId, pendingSubCatId, liveMarketplaceCategories]);

  const urlMatchedCategory = useMemo(() => {
    if (editId || (!initialCatParam && !initialCatSlug) || liveMarketplaceCategories.length === 0) {
      return undefined;
    }
    const catTarget = (initialCatParam || initialCatSlug || "").trim();
    return liveMarketplaceCategories.find(
      (c) =>
        String(c.id) === String(catTarget) ||
        c.slug.toLowerCase() === catTarget.toLowerCase() ||
        c.name.toLowerCase() === catTarget.toLowerCase() ||
        (initialCatSlug && c.slug.toLowerCase() === initialCatSlug.toLowerCase())
    );
  }, [editId, initialCatParam, initialCatSlug, liveMarketplaceCategories]);

  const activeLiveCategory = useMemo(
    () =>
      liveMarketplaceCategories.find(
        (c) =>
          String(c.id) === String(selectedCatId) ||
          c.slug.toLowerCase() === String(selectedCatId).toLowerCase()
      ) ||
      urlMatchedCategory ||
      liveMarketplaceCategories[0],
    [liveMarketplaceCategories, selectedCatId, urlMatchedCategory]
  );

  useEffect(() => {
    if (!activeLiveCategory) return;
    if (!selectedCatId && (!initialCatParam && !initialCatSlug || urlMatchedCategory)) {
      setSelectedCatId(String(activeLiveCategory.id));
    }
    let active = true;
    fetchCategoryFieldsAndFeatures(activeLiveCategory.slug)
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
    if ((!initialCatParam && !initialCatSlug) || editId || liveMarketplaceCategories.length === 0) return;
    const catTarget = initialCatParam || initialCatSlug || "";
    const match = liveMarketplaceCategories.find(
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
          setSubCategory(subMatch.name);
        } else if (initialSubParam && /^\d+$/.test(initialSubParam)) {
          setSelectedSubCatId(initialSubParam);
        }
      }
    }
  }, [initialCatParam, initialCatSlug, initialSubParam, initialSubNameParam, editId, liveMarketplaceCategories]);

  useEffect(() => {
    const populateFromExisting = (existing: MarketplaceListing) => {
      const ext = existing as MarketplaceListing & {
        categoryId?: number;
        subCategory?: string;
        subCategoryId?: number;
        priceType?: string;
        isFree?: boolean;
        isNegotiable?: boolean;
        additionalFields?: Record<string, string | string[]>;
        seo?: { title?: string; description?: string };
        planId?: number;
        plan?: Plan;
        altCountryCode?: string;
        alternateMobileNumber?: string;
        address?: string;
      };
      setEditingRecordId(String(existing.id));
      if (existing.slug) setEditingSlug(String(existing.slug));
      if (ext.categoryId) {
        setSelectedCatId(String(ext.categoryId));
        setPendingCatId(String(ext.categoryId));
      } else if (existing.category) {
        const catMatch = liveMarketplaceCategories.find(
          (c) => c.name.toLowerCase() === String(existing.category).toLowerCase()
        );
        if (catMatch) setSelectedCatId(String(catMatch.id));
      }
      if (ext.subCategoryId) {
        setSelectedSubCatId(String(ext.subCategoryId));
        setPendingSubCatId(String(ext.subCategoryId));
      }
      if (ext.subCategory) {
        setSubCategory(String(ext.subCategory));
      } else if (ext.subCategoryId) {
        const matchedCat = liveMarketplaceCategories.find(
          (c) => String(c.id) === String(ext.categoryId || selectedCatId)
        );
        const subMatch = matchedCat?.subCategories?.find(
          (s) => String(s.id) === String(ext.subCategoryId)
        );
        if (subMatch) setSubCategory(subMatch.name);
      }
      setTitle(existing.title || "");
      setDescription(existing.description || "");
      setCondition(existing.condition || "Like New");
      if (ext.priceType === "free" || ext.isFree) {
        setPriceType("free");
      } else if (ext.priceType === "contact" || ext.priceType === "contact_for_price") {
        setPriceType("contact");
      } else if (ext.priceType === "negotiable" || ext.isNegotiable) {
        setPriceType("negotiable");
      } else if (!existing.price && !ext.priceType) {
        setPriceType("contact");
      } else {
        setPriceType("amount");
      }
      setPrice(existing.price ? String(existing.price) : "");
      if (ext.additionalFields && typeof ext.additionalFields === "object" && !Array.isArray(ext.additionalFields)) {
        const { selectedFeatureIds: parsedFeatures, cleanAdditionalFields } =
          extractSelectedFeatureIds(ext.additionalFields as Record<string, unknown>);
        setSelectedFeatureIds(parsedFeatures);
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
      const storedAltCC = ext.altCountryCode || "";
      const parsedMob = storedCC
        ? { countryCode: storedCC, number: cleanAndFormatPhone(existing.phone || "", storedCC) }
        : parseStoredPhone(existing.phone || "");
      const parsedAlt = storedAltCC
        ? { countryCode: storedAltCC, number: cleanAndFormatPhone(ext.alternateMobileNumber || "", storedAltCC) }
        : parseStoredPhone(ext.alternateMobileNumber || "");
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
        address: ext.address || "",
        pincode: (ext as any).pincode || "",
      }));
    };

    if (editId) {
      if (!authReady) return;
      if (loadedEditKeyRef.current === editId) return;
      loadedEditKeyRef.current = editId;
      let active = true;
      marketplaceService
        .getItemBySlug(editId, true)
        .then((res) => {
          if (active && res) populateFromExisting(res);
          else if (active) showToast("Could not load marketplace item for editing.", "error");
        })
        .catch((err: any) => {
          if (!active) return;
          const fallback =
            myMarketplaceItems.find((m) => String(m.id) === String(editId) || m.slug === editId) ||
            marketplaceItems.find((m) => String(m.id) === String(editId) || m.slug === editId);
          if (fallback) populateFromExisting(fallback);
          else showToast(err?.message || "Failed to load marketplace item for editing.", "error");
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
      if (!initialSubParam && !initialSubNameParam && d.subCategory) {
        setSubCategory(d.subCategory);
      }
      if (!initialSubParam && !initialSubNameParam && d.selectedSubCatId) {
        setSelectedSubCatId(String(d.selectedSubCatId));
      }
      if (d.condition) setCondition(d.condition);
      if (d.title) setTitle(d.title);
      if (d.description) setDescription(d.description);
      if (d.priceType) setPriceType(d.priceType);
      if (d.price) setPrice(d.price);
      if (d.additionalValues) setAdditionalValues(d.additionalValues);
      if (d.selectedCityId) setSelectedCityId(String(d.selectedCityId));
      if (d.seo && typeof d.seo === "object") setSeo(d.seo);
      if (Array.isArray(d.images)) setImages(d.images);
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
          subCategory,
          condition,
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
      showToast("Marketplace draft saved locally!");
    } catch {
      showToast("Unable to save draft", "error");
    }
  };

  const handleClearDraft = () => {
    if (typeof window !== "undefined") localStorage.removeItem(DRAFT_KEY);
    setTitle("");
    setDescription("");
    setPrice("");
    setImages([]);
    setSeo({ title: "", description: "" });
    rawSeoRef.current = {};
    setSelectedCityId("");
    setAdditionalValues({});
    setDraftRestored(false);
    showToast("Marketplace draft discarded.");
  };

  const requiresNumericPrice = priceType === "amount" || priceType === "negotiable";

  const validateStep = (targetStep: number): boolean => {
    const nextErrs: Record<string, string> = {};

    if (targetStep === 1) {
      if (!title.trim() || title.trim().length < 4) {
        nextErrs.title = "Product title is required (min 4 characters)";
      }
      const descLen = description.trim().length;
      if (descLen < 30) {
        nextErrs.description = "Description should be at least 30 characters";
      } else if (descLen > 2000) {
        nextErrs.description = "Description cannot exceed 2000 characters";
      } else {
        const ruleMsg = validateDescriptionContent(description);
        if (ruleMsg) nextErrs.description = ruleMsg;
      }
      if (requiresNumericPrice && (!price || Number(price) <= 0)) {
        nextErrs.price = "Enter a valid asking price in ₹ INR";
      }
      Object.assign(
        nextErrs,
        validateAdditionalFields(dynamicFields, additionalValues)
      );
    }

    if (targetStep === 2) {
      if (images.length === 0) {
        nextErrs.images = "Please upload at least 1 product photo";
      }
    }

    if (targetStep === 3) {
      if (!contact.name.trim()) nextErrs.name = "Seller name is required";
      if (!isValidEmail(contact.email)) nextErrs.email = "Valid email is required";
      const phoneErr = validatePhoneDigits(contact.mobile, contact.countryCode, "Seller mobile");
      if (phoneErr) nextErrs.mobile = phoneErr;
      if (!contact.city.trim()) nextErrs.city = "City is required";
      if (!/^\d{6}$/.test(contact.pincode.trim())) {
        nextErrs.pincode = "Enter a valid 6-digit PIN code";
      }
      if (!contact.address.trim()) nextErrs.address = "Pickup area / address is required";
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
        (subCategory && s.name.toLowerCase() === subCategory.toLowerCase())
    );
    const numericSubCatId = Number(selectedSubCatId || matchedSub?.id);
    const numericCityId = Number(selectedCityId || matchedCity?.id);
    const numericPlanId = Number(selectedPlan?.id);

    if (targetStep === 1) {
      const specs: Record<string, string> = {
        "Price Type":
          PRICE_TYPE_OPTIONS.find((p) => p.value === priceType)?.label || priceType,
      };
      dynamicFields.forEach((field) => {
        const rawVal = additionalValues[field.id];
        if (Array.isArray(rawVal) && rawVal.length > 0) {
          specs[field.label] = rawVal.join(", ");
        } else if (typeof rawVal === "string" && rawVal.trim()) {
          specs[field.label] = rawVal.trim();
        }
      });
      const existingTarget = editingSlug || editingRecordId || editId;
      return {
        ...(Number.isInteger(numericCatId) && numericCatId > 0 ? { categoryId: numericCatId } : {}),
        ...(Number.isInteger(numericSubCatId) && numericSubCatId > 0 ? { subCategoryId: numericSubCatId } : { subCategoryId: null }),
        title: title.trim(),
        condition,
        priceAmount: requiresNumericPrice ? Number(price) : 0,
        priceCurrency: "INR",
        priceType,
        isFree: priceType === "free",
        isFixed: priceType === "amount",
        isNegotiable: priceType === "negotiable",
        description: description.trim(),
        specs,
        additionalFields: mergeSelectedFeatureIds(additionalValues, selectedFeatureIds),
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

  const persistStep = async (targetStep: number): Promise<MarketplaceListing | null> => {
    const payload = buildStepPayload(targetStep);
    const targetIdentifier = editingSlug || editingRecordId || editId;
    if (targetIdentifier) {
      const updated = await marketplaceService.saveItemStep(targetIdentifier, targetStep, payload);
      if (updated?.id) setEditingRecordId(String(updated.id));
      if (updated?.slug) setEditingSlug(String(updated.slug));
      return updated;
    }
    const created = await createMarketplaceItem(payload as Partial<MarketplaceListing>);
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
      let saved: MarketplaceListing | null = null;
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
        title: targetIdentifier ? "Product Ad Updated!" : "Product Ad Published!",
        message: `"${saved?.title || title.trim()}" is saved and resolves under /marketplace/${saved?.slug || ""}.`,
        redirectTo: isAdmin ? "/admin/marketplace-listings" : "/dashboard/marketplace",
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save marketplace listing", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const steps: FormStep[] = [
    { step: 1, title: "Product Info", description: "Specs, Condition & Price", active: step === 1, completed: step > 1 },
    { step: 2, title: "Product Photos", description: "Upload Up to 10 Photos", active: step === 2, completed: step > 2 },
    { step: 3, title: "Seller Details", description: "Phone & Pickup Area", active: step === 3, completed: step > 3 },
    { step: 4, title: "Select Plan", description: "Boost Ad Visibility", active: step === 4, completed: false },
  ];

  const inputBase =
    "w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm outline-none bg-white focus:border-[#FF6E04] focus:ring-2 focus:ring-orange-100";

  const canEditSeo = isAdmin || user?.role === "admin" || user?.role === "editor";

  return (
    <>
      <WizardShell
        categoryName="Marketplace Product"
        subCategoryName={activeLiveCategory?.name || "Marketplace"}
        fallbackBackHref="/dashboard/marketplace"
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
        submitLabel={editId ? "Save Changes" : "Publish Marketplace Ad"}
        onSuccessClose={() => setSuccessModal((p) => ({ ...p, open: false }))}
        rightSidebar={
          step === 1 ? (
            <PostingTipsCard title="Marketplace Posting Tips" tips={MARKETPLACE_TIPS} />
          ) : undefined
        }
        successModal={successModal}
      >
        {/* STEP 1: PRODUCT DETAILS */}
        {step === 1 && (
          <div className="space-y-6">
            <CategoryBannerHeader
              icon={activeLiveCategory?.icon}
              categoryName={activeLiveCategory?.name || "Select Category"}
              onChangeClick={() => setCatModalOpen(true)}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {(activeLiveCategory?.subCategories?.length ?? 0) > 0 && (
                <div>
                  <label className="text-sm font-semibold text-gray-700 block mb-1.5">
                    Sub-Category
                  </label>
                  <select
                    value={subCategory}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSubCategory(val);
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
                  Item Condition <span className="text-red-500">*</span>
                </label>
                <select
                  value={condition}
                  onChange={(e) =>
                    setCondition(e.target.value as MarketplaceListing["condition"])
                  }
                  className={inputBase}
                >
                  {MARKETPLACE_CONDITIONS.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="text-sm font-semibold text-gray-700 block mb-1.5">
                  Product / Ad Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Sheesham Solid Wood 3-Door Wardrobe with Mirror"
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
                    Expected Price (₹ INR) <span className="text-red-500">*</span>
                  </label>
                  <div className="flex items-center border border-gray-300 rounded-lg overflow-hidden bg-white focus-within:ring-2 focus-within:ring-orange-100 focus-within:border-[#FF6E04]">
                    <span className="px-3.5 py-2.5 bg-gray-50 border-r border-gray-200 text-xs font-bold text-gray-700">
                      ₹ INR
                    </span>
                    <input
                      type="number"
                      min="1"
                      placeholder="e.g. 18500"
                      value={price}
                      onChange={(e) => {
                        setPrice(e.target.value);
                        if (errors.price) setErrors((p) => ({ ...p, price: "" }));
                      }}
                      className="flex-1 px-3 py-2.5 text-sm outline-none"
                    />
                  </div>
                  {errors.price && <p className="text-xs text-red-500 mt-1">{errors.price}</p>}
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-semibold text-gray-700">
                  Product Description <span className="text-red-500">*</span>
                </label>
                <span className="text-[11px] text-gray-400">
                  {description.length}/2000 chars (min 30, max 2000 — no phones/emails/links)
                </span>
              </div>
              <textarea
                rows={4}
                maxLength={2000}
                placeholder="Describe purchase age, condition, included accessories, warranty & reason for selling..."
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
                listingAddress={contact.city}
              />
            )}
          </div>
        )}

        {/* STEP 2: PRODUCT PHOTOS */}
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
              galleryLabel="Product Photos *"
              galleryHelperText="Add clear photos from front, side & close-up angles (max 10 images)."
            />
            {errors.images && (
              <p data-error="true" className="text-xs font-medium text-red-500">
                {errors.images}
              </p>
            )}
          </div>
        )}

        {/* STEP 3: SELLER CONTACT */}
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
            heading="Seller Contact & Pickup Address"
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
            planType="marketplace"
            error={errors.plan}
          />
        )}
      </WizardShell>

      <ChangeCategoryModal
        isOpen={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        currentCategoryId={activeLiveCategory ? String(activeLiveCategory.id) : ""}
        categories={liveMarketplaceCategories.map((c) => ({
          id: String(c.id),
          name: c.name,
          slug: c.slug,
          icon: c.icon,
          image: c.image,
        }))}
        onSelectCategory={(cat) => {
          setSelectedCatId(cat.id);
          setSelectedSubCatId("");
          setSubCategory("");
          setAdditionalValues({});
        }}
      />
    </>
  );
}

export default function MarketplaceListingWizardPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm text-gray-500">Loading Marketplace Wizard...</div>}>
      <MarketplaceWizardInner />
    </Suspense>
  );
}
