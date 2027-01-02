"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/providers/AuthProvider";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { useToast } from "@/providers/ToastProvider";
import { catalogService } from "@/services/catalog.service";
import { jobService, JobMetaOption } from "@/services/job.service";
import { JobListing, Plan } from "@/types";
import {
  DEFAULT_COUNTRY_CODE,
  cleanAndFormatPhone,
  parseStoredPhone,
  validatePhoneDigits,
} from "@/utils/phone";
import { isValidEmail, isValidHttpUrl, resolveHasWebsite, validateDescriptionContent } from "@/utils/validation";
import { FormStep } from "@/components/forms/FormSteps";
import {
  DynamicStringListField,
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
import ContactAndSocialSection, {
  ADDRESS_MAX_LENGTH,
  ContactAndSocialState,
} from "@/components/forms/ContactAndSocialSection";
import ImageUploadSections from "@/components/forms/ImageUploadSections";
import FormPricingTable from "@/components/forms/FormPricingTable";
import {
  AdditionalFieldConfig,
  JOB_BENEFIT_OPTIONS,
  JOB_EDUCATION_OPTIONS,
  JOB_EXPERIENCE_OPTIONS,
  JOB_GENDER_OPTIONS,
  JOB_LANGUAGE_OPTIONS,
  JOB_SECTOR_OPTIONS,
  JOB_TYPE_OPTIONS,
  JOB_WORK_MODE_OPTIONS,
} from "@/components/forms/CategoryCatalogs";

const DRAFT_KEY = "ag_india_draft_job_v1";

function JobsWizardInner() {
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
  const { cities, categories, jobs, myJobs, createJob, updateJob } = useClassifieds();
  const { showToast } = useToast();

  const availableCities = cities;
  const liveJobCategories = useMemo(
    () =>
      categories.filter(
        (c) =>
          String(c.type || "").toLowerCase() === "job" &&
          (c as typeof c & { parentId?: number | string | null }).parentId == null &&
          !/\btest\b/i.test(c.name || "")
      ),
    [categories]
  );

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [draftRestored, setDraftRestored] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [successModal, setSuccessModal] = useState({
    open: false,
    title: "",
    message: "",
    redirectTo: "/dashboard/jobs",
  });

  // Step 1: Job Information (categories from DB — no dummy lists)
  const [title, setTitle] = useState("");
  const [jobCategory, setJobCategory] = useState("");
  const [jobSubCategory, setJobSubCategory] = useState("");
  const [selectedSubCatId, setSelectedSubCatId] = useState("");
  const [sector, setSector] = useState(JOB_SECTOR_OPTIONS[0].value);
  const [jobType, setJobType] = useState<string>("full-time");
  const [salaryPeriod, setSalaryPeriod] = useState("monthly");
  const [jobTypesMeta, setJobTypesMeta] = useState<JobMetaOption[]>([]);
  const [jobPeriodsMeta, setJobPeriodsMeta] = useState<JobMetaOption[]>([]);
  const [workMode, setWorkMode] = useState<NonNullable<JobListing["workMode"]>>("On-site");
  const [experience, setExperience] = useState(JOB_EXPERIENCE_OPTIONS[1].value);
  const [salaryMin, setSalaryMin] = useState("");
  const [salaryMax, setSalaryMax] = useState("");
  const [openings, setOpenings] = useState("");
  const [education, setEducation] = useState(JOB_EDUCATION_OPTIONS[1].value);
  const [ageLimit, setAgeLimit] = useState("");
  const [genderPreference, setGenderPreference] = useState(JOB_GENDER_OPTIONS[0].value);
  const [description, setDescription] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [responsibilities, setResponsibilities] = useState<string[]>([]);
  const [requirements, setRequirements] = useState<string[]>([]);
  const [benefits, setBenefits] = useState<string[]>([]);
  const [languages, setLanguages] = useState<string[]>([]);
  const [dynamicFields, setDynamicFields] = useState<AdditionalFieldConfig[]>([]);
  const [additionalValues, setAdditionalValues] = useState<Record<string, string | string[]>>({});
  const [catFeatures, setCatFeatures] = useState<CategoryFeaturesPayload>({
    facilities: [],
    services: [],
    courses: [],
    paymentModes: [],
  });
  const [selectedFeatureIds, setSelectedFeatureIds] =
    useState<SelectedFeatureIdsState>(EMPTY_SELECTED_FEATURE_IDS);

  // Step 2: Company Information
  const parsedPhone = parseStoredPhone(user?.phone);
  const [usePreviousCompany, setUsePreviousCompany] = useState(false);
  const [companyName, setCompanyName] = useState("");
  const [companyLogo, setCompanyLogo] = useState("");
  const [companyDescription, setCompanyDescription] = useState("");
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
  // Step 3: Pricing Plan (loaded from backend API — NO default selection)
  const [plans, setPlans] = useState<Plan[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
  const [pendingCatId, setPendingCatId] = useState<string>("");
  const [pendingSubCatId, setPendingSubCatId] = useState<string>("");
  const [pendingPlanId, setPendingPlanId] = useState<string>("");
  const rawSeoRef = useRef<Record<string, any>>({});
  const priorCompanySnapshotRef = useRef<{
    companyName: string;
    companyLogo: string;
    companyDescription: string;
    selectedCityId: string;
    contact: ContactAndSocialState;
  } | null>(null);

  useEffect(() => {
    jobService
      .getJobMeta()
      .then((meta) => {
        if (meta.jobTypes.length > 0) setJobTypesMeta(meta.jobTypes);
        if (meta.jobPeriods.length > 0) setJobPeriodsMeta(meta.jobPeriods);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    catalogService
      .getPlans("JOB")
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

  const activeLiveJobCat = useMemo(
    () =>
      liveJobCategories.find(
        (c) =>
          String(c.id) === String(jobCategory) ||
          c.slug.toLowerCase() === jobCategory.toLowerCase() ||
          c.name.toLowerCase() === jobCategory.toLowerCase()
      ) || liveJobCategories[0],
    [liveJobCategories, jobCategory]
  );

  useEffect(() => {
    if (!activeLiveJobCat?.slug) return;
    let active = true;
    fetchCategoryFieldsAndFeatures(activeLiveJobCat.slug)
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
  }, [activeLiveJobCat?.id, activeLiveJobCat?.slug]);

  const subCatOptions = useMemo(
    () => (activeLiveJobCat?.subCategories || []).map((s) => ({ value: s.name, label: s.name })),
    [activeLiveJobCat]
  );

  useEffect(() => {
    if (!pendingPlanId || plans.length === 0) return;
    const hit = plans.find((p) => String(p.id) === String(pendingPlanId));
    if (hit) setSelectedPlan(hit);
  }, [pendingPlanId, plans]);

  useEffect(() => {
    if (!pendingCatId || liveJobCategories.length === 0) return;
    const catMatch = liveJobCategories.find((c) => String(c.id) === String(pendingCatId));
    if (catMatch) {
      setJobCategory(catMatch.name);
      if (pendingSubCatId) {
        const subMatch = catMatch.subCategories?.find((s) => String(s.id) === String(pendingSubCatId));
        if (subMatch) setJobSubCategory(subMatch.name);
      }
    }
  }, [pendingCatId, pendingSubCatId, liveJobCategories]);

  useEffect(() => {
    if (!editId && !pendingCatId && !jobCategory && !initialCatParam && !initialCatSlug && liveJobCategories.length > 0) {
      setJobCategory(liveJobCategories[0].name);
    }
  }, [editId, pendingCatId, jobCategory, initialCatParam, initialCatSlug, liveJobCategories]);

  // Restore saved draft on mount (ONLY when creating a new job, never overwrite edit mode!)
  useEffect(() => {
    if (editId || typeof window === "undefined") return;
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (d.title) setTitle(d.title);
      if (!initialCatParam && !initialCatSlug && d.jobCategory) setJobCategory(d.jobCategory);
      if (!initialSubParam && !initialSubNameParam && d.jobSubCategory) {
        setJobSubCategory(d.jobSubCategory);
      }
      if (d.sector) setSector(d.sector);
      if (d.jobType) setJobType(d.jobType);
      if (d.workMode) setWorkMode(d.workMode);
      if (d.experience) setExperience(d.experience);
      if (d.salaryPeriod) setSalaryPeriod(String(d.salaryPeriod).trim().toLowerCase());
      if (d.salaryMin) setSalaryMin(d.salaryMin);
      if (d.salaryMax) setSalaryMax(d.salaryMax);
      if (d.openings) setOpenings(d.openings);
      if (d.education) setEducation(d.education);
      if (d.description) setDescription(d.description);
      if (Array.isArray(d.skills)) setSkills(d.skills);
      if (Array.isArray(d.responsibilities)) setResponsibilities(d.responsibilities);
      if (Array.isArray(d.requirements)) setRequirements(d.requirements);
      if (d.companyName) setCompanyName(d.companyName);
      if (d.companyDescription) setCompanyDescription(d.companyDescription);
      if (d.contact) setContact((p) => ({ ...p, ...d.contact }));
      setDraftRestored(true);
    } catch {
      // ignore corrupted draft
    }
  }, []);

  const handleTogglePreviousCompany = (checked: boolean) => {
    setUsePreviousCompany(checked);
    if (!checked) {
      const snap = priorCompanySnapshotRef.current;
      priorCompanySnapshotRef.current = null;
      if (snap) {
        setCompanyName(snap.companyName);
        setCompanyLogo(snap.companyLogo);
        setCompanyDescription(snap.companyDescription);
        setSelectedCityId(snap.selectedCityId);
        setContact(snap.contact);
      } else {
        setCompanyName("");
        setCompanyLogo("");
        setCompanyDescription("");
        setSelectedCityId("");
        setContact((prev) => ({
          name: "",
          email: "",
          countryCode: DEFAULT_COUNTRY_CODE,
          mobile: "",
          altCountryCode: DEFAULT_COUNTRY_CODE,
          altMobile: "",
          address: prev.address,
          pincode: prev.pincode,
          city: "",
          locality: "",
          hasWebsite: false,
          websiteLink: "",
          videoLink: "",
          facebook: "",
          instagram: "",
          linkedin: "",
          youtube: "",
        }));
      }
      return;
    }
    const prevJob = myJobs[0];
    if (!prevJob) {
      setUsePreviousCompany(false);
      showToast("No previous job posting found to copy company details from.", "info");
      return;
    }
    priorCompanySnapshotRef.current = {
      companyName,
      companyLogo,
      companyDescription,
      selectedCityId,
      contact: { ...contact },
    };
    const storedCC = prevJob.countryCode || "";
    const parsedPrev = storedCC
      ? { countryCode: storedCC, number: cleanAndFormatPhone(prevJob.phone || "", storedCC) }
      : parseStoredPhone(prevJob.phone || user?.phone);
    setCompanyName(prevJob.companyName || "");
    setCompanyLogo(prevJob.companyLogo || "");
    setCompanyDescription(prevJob.companyDescription || "");
    if ((prevJob as any)?.cityId) {
      setSelectedCityId(String((prevJob as any).cityId));
    }
    const prevSite = (prevJob as any)?.companyWebsite || (prevJob as any)?.website || "";
    setContact((prev) => ({
      ...prev,
      name: (prevJob as any)?.contactPersonName || user?.name || prev.name,
      email: prevJob.email || user?.email || prev.email,
      countryCode: parsedPrev.countryCode || DEFAULT_COUNTRY_CODE,
      mobile: parsedPrev.number || "",
      city: prevJob.city || prev.city,
      locality: prevJob.locality || prev.locality,
      address: prevJob.address || prev.address,
      pincode: prevJob.pincode || prev.pincode,
      hasWebsite: resolveHasWebsite((prevJob as any)?.hasWebsite, prevSite),
      websiteLink: prevSite,
    }));
    showToast("Auto-filled company details from your previous job post!");
  };

  useEffect(() => {
    if ((!initialCatParam && !initialCatSlug) || editId || liveJobCategories.length === 0) return;
    const catTarget = initialCatParam || initialCatSlug || "";
    const match = liveJobCategories.find(
      (c) =>
        String(c.id) === String(catTarget) ||
        c.slug.toLowerCase() === catTarget.toLowerCase() ||
        c.name.toLowerCase() === catTarget.toLowerCase() ||
        (initialCatSlug && c.slug.toLowerCase() === initialCatSlug.toLowerCase())
    );
    if (match) {
      setJobCategory(match.name);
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
          setJobSubCategory(subMatch.name);
        } else if (initialSubParam && /^\d+$/.test(initialSubParam)) {
          setSelectedSubCatId(initialSubParam);
        }
      }
    }
  }, [initialCatParam, initialCatSlug, initialSubParam, initialSubNameParam, editId, liveJobCategories]);

  useEffect(() => {
    if (!editId || !authReady) return;
    if (loadedEditKeyRef.current === editId) return;
    loadedEditKeyRef.current = editId;
    let active = true;
    const populateFromExisting = (existing: JobListing) => {
      const ext = existing as JobListing & {
        category?: string;
        subCategory?: string;
        address?: string;
        sector?: string;
        education?: string;
        gender?: string;
        ageRangeFrom?: number | null;
        ageRangeTo?: number | null;
        companyWebsite?: string | null;
        website?: string | null;
        hasWebsite?: boolean | null;
        contactPersonName?: string | null;
        area?: string | null;
        localities?: string[];
        salaryPeriod?: string | null;
        totalPositions?: number | null;
        categoryId?: number;
        subCategoryId?: number;
        planId?: number;
        plan?: Plan;
      };
      setEditingRecordId(String(existing.id));
      if (existing.slug) setEditingSlug(String(existing.slug));
      setTitle(existing.title || "");
      if (ext.categoryId) {
        setPendingCatId(String(ext.categoryId));
        const catMatch = liveJobCategories.find((c) => String(c.id) === String(ext.categoryId));
        if (catMatch) setJobCategory(catMatch.name);
      } else if (ext.category) {
        setJobCategory(String(ext.category));
      }
      if (ext.subCategoryId) {
        setSelectedSubCatId(String(ext.subCategoryId));
        setPendingSubCatId(String(ext.subCategoryId));
      }
      if (ext.subCategory) {
        setJobSubCategory(String(ext.subCategory));
      } else if (ext.subCategoryId) {
        const matchedCat = liveJobCategories.find(
          (c) => String(c.id) === String(ext.categoryId || activeLiveJobCat?.id)
        );
        const subMatch = matchedCat?.subCategories?.find(
          (s) => String(s.id) === String(ext.subCategoryId)
        );
        if (subMatch) setJobSubCategory(subMatch.name);
      }
      if (ext.sector) {
        const cleanSector = String(ext.sector).split(" (")[0].trim();
        if (cleanSector) setSector(cleanSector);
      }
      if (ext.education) setEducation(ext.education);
      if (ext.gender) setGenderPreference(ext.gender);
      if (ext.ageRangeFrom != null && ext.ageRangeTo != null) {
        setAgeLimit(`${ext.ageRangeFrom}-${ext.ageRangeTo}`);
      } else if (ext.ageRangeFrom != null) {
        setAgeLimit(`${ext.ageRangeFrom}+`);
      }
      setCompanyName(existing.companyName || "");
      setCompanyLogo(existing.companyLogo || "");
      setCompanyDescription(existing.companyDescription || "");
      setDescription(existing.description || "");
      setSkills(existing.skills || []);
      setResponsibilities(existing.responsibilities || []);
      setRequirements(existing.requirements || []);
      if (Array.isArray((existing as any).benefits)) setBenefits((existing as any).benefits);
      if (Array.isArray((existing as any).language)) setLanguages((existing as any).language);
      else if (Array.isArray((existing as any).languages)) setLanguages((existing as any).languages);
      const rawAdditional = (existing as any).additionalFields;
      if (rawAdditional && typeof rawAdditional === "object" && !Array.isArray(rawAdditional)) {
        const { selectedFeatureIds: parsedFeatures, cleanAdditionalFields } =
          extractSelectedFeatureIds(rawAdditional as Record<string, unknown>);
        setSelectedFeatureIds(parsedFeatures);
        setAdditionalValues(cleanAdditionalFields);
      }
      const normJobType = String(existing.jobType || "full-time").trim().toLowerCase().replace(/\s+/g, "-");
      setJobType(normJobType || "full-time");
      if (ext.salaryPeriod) setSalaryPeriod(String(ext.salaryPeriod).trim().toLowerCase());
      if (existing.workMode) {
        const wm = String(existing.workMode).toLowerCase().trim();
        setWorkMode(wm === "remote" ? "Remote" : wm === "hybrid" ? "Hybrid" : "On-site");
      }
      if (existing.experience) setExperience(existing.experience);
      if ((ext as any).cityId) setSelectedCityId(String((ext as any).cityId));
      if (existing.salaryMin != null) setSalaryMin(String(existing.salaryMin));
      if (existing.salaryMax != null) setSalaryMax(String(existing.salaryMax));
      const pos = existing.openings ?? ext.totalPositions;
      if (pos != null) setOpenings(String(pos));
      if (ext.plan) {
        setSelectedPlan(ext.plan);
        setPendingPlanId("");
      } else if (ext.planId) {
        setPendingPlanId(String(ext.planId));
        setSelectedPlan((prev) => plans.find((p) => String(p.id) === String(ext.planId)) || prev);
      }
      if ((existing as any).seo && typeof (existing as any).seo === "object" && !Array.isArray((existing as any).seo)) {
        rawSeoRef.current = { ...(existing as any).seo };
      } else {
        rawSeoRef.current = {};
      }
      const resolvedSite = ext.companyWebsite || ext.website || "";
      const storedCC = existing.countryCode || "";
      const parsedMob = storedCC
        ? { countryCode: storedCC, number: cleanAndFormatPhone(existing.phone || "", storedCC) }
        : parseStoredPhone(existing.phone || "");
      setContact((p) => ({
        ...p,
        name: ext.contactPersonName || (editId ? "" : user?.name || p.name),
        email: existing.email || "",
        countryCode: parsedMob.countryCode || DEFAULT_COUNTRY_CODE,
        mobile: parsedMob.number || "",
        city: existing.city || p.city,
        locality: existing.locality || ext.area || ext.localities?.[0] || "",
        address: ext.address || "",
        pincode: (ext as any).pincode || "",
        hasWebsite: resolveHasWebsite(ext.hasWebsite, resolvedSite),
        websiteLink: resolvedSite,
      }));
    };

    jobService
      .getJobBySlug(editId, true)
      .then((res) => {
        if (active && res) populateFromExisting(res);
        else if (active) showToast("Could not load job posting for editing.", "error");
      })
      .catch((err: any) => {
        if (!active) return;
        const fallback =
          myJobs.find((j) => String(j.id) === String(editId) || j.slug === editId) ||
          jobs.find((j) => String(j.id) === String(editId) || j.slug === editId);
        if (fallback) populateFromExisting(fallback);
        else showToast(err?.message || "Failed to load job posting for editing.", "error");
      });
    return () => {
      active = false;
    };
  }, [editId, authReady]);

  const handleSaveDraft = () => {
    try {
      localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({
          title,
          jobCategory,
          jobSubCategory,
          selectedSubCatId,
          sector,
          jobType: jobType as JobListing["jobType"],
          workMode,
          experience,
          salaryPeriod,
          salaryMin,
          salaryMax,
          openings,
          education,
          description,
          skills,
          responsibilities,
          requirements,
          benefits,
          languages,
          companyName,
          companyLogo,
          companyDescription,
          selectedCityId,
          contact,
        })
      );
      showToast("Job posting draft saved!");
    } catch {
      showToast("Unable to save draft", "error");
    }
  };

  const handleClearDraft = () => {
    if (typeof window !== "undefined") localStorage.removeItem(DRAFT_KEY);
    setTitle("");
    setDescription("");
    setSalaryMin("");
    setSalaryMax("");
    setSkills([]);
    setResponsibilities([]);
    setRequirements([]);
    setBenefits([]);
    setLanguages([]);
    setCompanyName("");
    setCompanyLogo("");
    setCompanyDescription("");
    setSelectedCityId("");
    setDraftRestored(false);
    showToast("Job draft discarded.");
  };

  const validateStep = (targetStep: number): boolean => {
    const nextErrs: Record<string, string> = {};

    if (targetStep === 1) {
      if (!title.trim() || title.trim().length < 3) {
        nextErrs.title = "Job title / role is required (min 3 chars)";
      }
      const descLen = description.trim().length;
      if (descLen < 30) {
        nextErrs.description = "Write a detailed job overview (min 30 characters)";
      } else if (descLen > 2000) {
        nextErrs.description = "Job description cannot exceed 2000 characters";
      } else {
        const ruleMsg = validateDescriptionContent(description);
        if (ruleMsg) nextErrs.description = ruleMsg;
      }
      if (skills.length === 0) {
        nextErrs.skills = "Add at least 1 required skill";
      }
      if (responsibilities.length === 0) {
        nextErrs.responsibilities = "Add at least 1 key responsibility";
      }
      if (requirements.length === 0) {
        nextErrs.requirements = "Add at least 1 requirement / eligibility criteria";
      }

      const periodNorm = String(salaryPeriod || "monthly").toLowerCase();
      const minFloor =
        periodNorm === "hourly"
          ? 10
          : periodNorm === "daily"
          ? 50
          : periodNorm === "weekly"
          ? 100
          : periodNorm === "yearly" || periodNorm === "annual"
          ? 12000
          : 1000;
      const periodLabel =
        periodNorm === "hourly"
          ? "hour"
          : periodNorm === "daily"
          ? "day"
          : periodNorm === "weekly"
          ? "week"
          : periodNorm === "yearly" || periodNorm === "annual"
          ? "year"
          : "month";
      const maxCap = 100_000_000;

      const hasMin = salaryMin.trim() !== "";
      const hasMax = salaryMax.trim() !== "";
      const parsedMin = hasMin ? Number(salaryMin) : NaN;
      const parsedMax = hasMax ? Number(salaryMax) : NaN;

      if (hasMin) {
        if (!Number.isFinite(parsedMin) || !Number.isInteger(parsedMin)) {
          nextErrs.salaryMin = "Enter a valid whole number for minimum salary";
        } else if (parsedMin < minFloor) {
          nextErrs.salaryMin = `Minimum salary must be at least ₹${minFloor.toLocaleString("en-IN")} per ${periodLabel}`;
        } else if (parsedMin > maxCap) {
          nextErrs.salaryMin = `Minimum salary cannot exceed ₹${maxCap.toLocaleString("en-IN")}`;
        }
      }

      if (hasMax) {
        if (!Number.isFinite(parsedMax) || !Number.isInteger(parsedMax)) {
          nextErrs.salaryMax = "Enter a valid whole number for maximum salary";
        } else if (parsedMax < minFloor) {
          nextErrs.salaryMax = `Maximum salary must be at least ₹${minFloor.toLocaleString("en-IN")} per ${periodLabel}`;
        } else if (parsedMax > maxCap) {
          nextErrs.salaryMax = `Maximum salary cannot exceed ₹${maxCap.toLocaleString("en-IN")}`;
        }
      }

      if (hasMin && hasMax && Number.isFinite(parsedMin) && Number.isFinite(parsedMax) && parsedMax < parsedMin) {
        nextErrs.salaryMax = "Maximum salary must be greater than or equal to minimum salary";
      }

      Object.assign(
        nextErrs,
        validateAdditionalFields(dynamicFields, additionalValues)
      );
    }

    if (targetStep === 2) {
      if (!companyName.trim()) nextErrs.companyName = "Company / Employer name is required";
      if (!companyLogo.trim()) nextErrs.companyLogo = "Please upload company brand logo";
      if (!companyDescription.trim() || companyDescription.trim().length < 20) {
        nextErrs.companyDescription = "About Company is required (min 20 characters)";
      }
      if (!contact.name.trim()) nextErrs.name = "Recruiter full name is required";
      if (!isValidEmail(contact.email)) nextErrs.email = "Enter a valid recruiter email";
      const phoneErr = validatePhoneDigits(contact.mobile, contact.countryCode, "Recruiter mobile");
      if (phoneErr) nextErrs.mobile = phoneErr;
      if (!contact.city.trim()) nextErrs.city = "Hiring city is required";
      const isRemoteJob = workMode.toLowerCase() === "remote";
      if (!isRemoteJob && !/^\d{6}$/.test(contact.pincode.trim())) {
        nextErrs.pincode = "Enter a valid 6-digit PIN code";
      } else if (contact.pincode.trim() && !/^\d{6}$/.test(contact.pincode.trim())) {
        nextErrs.pincode = "Enter a valid 6-digit PIN code";
      }
      if (!isRemoteJob && !contact.address.trim()) {
        nextErrs.address = "Work / interview street address is required";
      } else if (contact.address.trim().length > ADDRESS_MAX_LENGTH) {
        nextErrs.address = `Street address must be ${ADDRESS_MAX_LENGTH} characters or fewer`;
      }
      if (contact.hasWebsite && !isValidHttpUrl(contact.websiteLink)) {
        nextErrs.websiteLink = "Enter a valid website URL (e.g. https://example.com)";
      }
    }

    if (targetStep === 3) {
      if (plans.length > 0 && !selectedPlan) {
        nextErrs.plan = "Please select a job plan before submitting";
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
    const matchedCity = availableCities.find(
      (c) => c.name.toLowerCase() === contact.city.trim().toLowerCase()
    );
    const numericCatId = Number(activeLiveJobCat?.id);
    const matchedSub = activeLiveJobCat?.subCategories?.find(
      (s) =>
        (selectedSubCatId && String(s.id) === String(selectedSubCatId)) ||
        (jobSubCategory && s.name.toLowerCase() === jobSubCategory.toLowerCase())
    );
    const numericSubCatId = Number(selectedSubCatId || matchedSub?.id);
    const numericCityId = Number(selectedCityId || matchedCity?.id);
    const ageMatch = ageLimit.match(/(\d+)\s*[-–]\s*(\d+)/);
    const ageSingle = !ageMatch ? ageLimit.match(/(\d+)/) : null;
    const ageRangeFrom = ageMatch ? Number(ageMatch[1]) : ageSingle ? Number(ageSingle[1]) : null;
    const ageRangeTo = ageMatch ? Number(ageMatch[2]) : null;
    const numericPlanId = Number(selectedPlan?.id);

    if (targetStep === 1) {
      const isNew = !(editingSlug || editingRecordId || editId);
      return {
        ...(Number.isInteger(numericCatId) && numericCatId > 0 ? { categoryId: numericCatId } : {}),
        ...(Number.isInteger(numericSubCatId) && numericSubCatId > 0 ? { subCategoryId: numericSubCatId } : { subCategoryId: null }),
        title: title.trim(),
        jobType: jobType as JobListing["jobType"],
        workMode,
        sector,
        gender: genderPreference,
        ageRangeFrom,
        ageRangeTo,
        experienceLevel: experience,
        noOfExperience: experience,
        salaryFrom: salaryMin !== "" ? Number(salaryMin) : null,
        salaryTo: salaryMax !== "" ? Number(salaryMax) : null,
        salaryCurrency: "INR",
        salaryPeriod,
        education,
        totalPositions: Number(openings) || 1,
        description: description.trim(),
        skills,
        responsibilities,
        requirements,
        benefits,
        language: languages,
        additionalFields: mergeSelectedFeatureIds(additionalValues, selectedFeatureIds),
        isRemote: workMode.toLowerCase() === "remote",
        ...(isNew
          ? {
              stepCompleted: 1,
              seo: {
                title: title.trim(),
                description: description.trim().slice(0, 160),
              },
            }
          : {}),
      };
    }

    if (targetStep === 2) {
      return {
        ...(Number.isInteger(numericCityId) && numericCityId > 0 ? { cityId: numericCityId } : {}),
        companyName: companyName.trim(),
        companyLogo: companyLogo.trim() || null,
        companyDescription: companyDescription.trim() || null,
        hasWebsite: contact.hasWebsite,
        companyWebsite: contact.hasWebsite ? contact.websiteLink.trim() || null : null,
        locality: contact.locality.trim(),
        area: contact.locality.trim(),
        localities: contact.locality.trim() ? [contact.locality.trim()] : [],
        address: contact.address.trim() || contact.city,
        pincode: contact.pincode.trim() || null,
        contactPersonName: contact.name.trim(),
        countryCode: contact.countryCode,
        phone: cleanAndFormatPhone(contact.mobile, contact.countryCode),
        whatsapp: cleanAndFormatPhone(contact.mobile, contact.countryCode),
        email: contact.email.trim(),
        seo: {
          ...rawSeoRef.current,
          title: rawSeoRef.current.title || `${title.trim()} at ${companyName.trim()}`,
          description: rawSeoRef.current.description || description.trim().slice(0, 160),
        },
      };
    }

    return {
      ...(Number.isInteger(numericPlanId) && numericPlanId > 0 ? { planId: numericPlanId } : {}),
      stepCompleted: 3,
    };
  };

  const persistStep = async (targetStep: number): Promise<JobListing | null> => {
    const payload = buildStepPayload(targetStep);
    const targetIdentifier = editingSlug || editingRecordId || editId;
    if (targetIdentifier) {
      const updated = await jobService.saveJobStep(targetIdentifier, targetStep, payload);
      if (updated?.id) setEditingRecordId(String(updated.id));
      if (updated?.slug) setEditingSlug(String(updated.slug));
      return updated;
    }
    const created = await createJob(payload as Partial<JobListing>);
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
      setStep((s) => Math.min(3, s + 1));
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
      if (!validateStep(3) || (plans.length > 0 && !selectedPlan)) {
        setStep(3);
        return;
      }
    }

    setSubmitting(true);
    try {
      let saved: JobListing | null = null;
      if (!targetIdentifier) {
        await persistStep(1);
        await persistStep(2);
        saved = await persistStep(3);
      } else if (isAdminEditing) {
        saved = await persistStep(step);
      } else {
        saved = await persistStep(3);
      }

      setSuccessModal({
        open: true,
        title: targetIdentifier ? "Job Vacancy Updated!" : "Job Vacancy Posted!",
        message: `"${saved?.title || title.trim()}" at ${saved?.companyName || companyName.trim()} is saved under /jobs/${saved?.slug || ""}.`,
        redirectTo: isAdmin ? "/admin/jobs-listings" : "/dashboard/jobs",
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save job posting", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const steps: FormStep[] = [
    { step: 1, title: "Job Info", description: "Role, Salary & Skills", active: step === 1, completed: step > 1 },
    { step: 2, title: "Company Info", description: "Employer, Logo & HR", active: step === 2, completed: step > 2 },
    { step: 3, title: "Select Plan", description: "Choose Job Package", active: step === 3, completed: false },
  ];

  const inputBase =
    "w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm outline-none bg-white focus:border-[#FF6E04] focus:ring-2 focus:ring-orange-100";

  return (
    <WizardShell
      categoryName="Job Vacancy"
      subCategoryName={jobSubCategory || jobCategory}
      fallbackBackHref="/dashboard/jobs"
      steps={steps}
      currentStep={step}
      totalSteps={3}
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
      onSuccessClose={() => setSuccessModal((p) => ({ ...p, open: false }))}
      submitting={submitting}
      submitLabel={editId ? "Save Changes" : "Publish Job Opening"}
      successModal={successModal}
    >
      {/* STEP 1: JOB INFORMATION */}
      {step === 1 && (
        <div className="space-y-6">
          <div className="border-b border-gray-100 pb-3">
            <h2 className="text-lg font-bold text-gray-800">Role Details & Compensation</h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Specify exact Indian compensation, work mode & required candidate profile.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="md:col-span-2">
              <label className="text-sm font-semibold text-gray-700 block mb-1.5">
                Job Title / Role <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Senior React & Next.js Developer / B2B Sales Manager"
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
                Job Category <span className="text-red-500">*</span>
              </label>
              <select
                value={jobCategory}
                onChange={(e) => {
                  const val = e.target.value;
                  setJobCategory(val);
                  const found = liveJobCategories.find((c) => c.name === val);
                  const firstSub = found?.subCategories?.[0];
                  setJobSubCategory(firstSub?.name || "");
                  setSelectedSubCatId(firstSub ? String(firstSub.id) : "");
                }}
                className={inputBase}
              >
                {liveJobCategories.length === 0 ? (
                  <option value="">No job categories available</option>
                ) : (
                  liveJobCategories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))
                )}
              </select>
            </div>

            {subCatOptions.length > 0 && (
              <div>
                <label className="text-sm font-semibold text-gray-700 block mb-1.5">
                  Specialization / Sub-Category
                </label>
                <select
                  value={jobSubCategory}
                  onChange={(e) => {
                    const val = e.target.value;
                    setJobSubCategory(val);
                    const subMatch = activeLiveJobCat?.subCategories?.find((s) => s.name === val);
                    setSelectedSubCatId(subMatch ? String(subMatch.id) : "");
                  }}
                  className={inputBase}
                >
                  <option value="">All / General</option>
                  {subCatOptions.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="text-sm font-semibold text-gray-700 block mb-1.5">
                Industry Sector
              </label>
              <select
                value={sector}
                onChange={(e) => setSector(e.target.value)}
                className={inputBase}
              >
                {JOB_SECTOR_OPTIONS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-sm font-semibold text-gray-700 block mb-1.5">
                Employment Type
              </label>
              <select
                value={jobType}
                onChange={(e) => setJobType(e.target.value as JobListing["jobType"])}
                className={inputBase}
              >
                {jobTypesMeta.length > 0
                  ? jobTypesMeta.map((t) => (
                      <option key={t.id} value={t.slug}>
                        {t.name}
                      </option>
                    ))
                  : JOB_TYPE_OPTIONS.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
              </select>
            </div>

            <div>
              <label className="text-sm font-semibold text-gray-700 block mb-1.5">
                Work Mode
              </label>
              <select
                value={workMode}
                onChange={(e) =>
                  setWorkMode(e.target.value as NonNullable<JobListing["workMode"]>)
                }
                className={inputBase}
              >
                {JOB_WORK_MODE_OPTIONS.map((w) => (
                  <option key={w.value} value={w.value}>
                    {w.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-sm font-semibold text-gray-700 block mb-1.5">
                Experience Level
              </label>
              <select
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
                className={inputBase}
              >
                {JOB_EXPERIENCE_OPTIONS.map((x) => (
                  <option key={x.value} value={x.value}>
                    {x.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Salary & Period */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-xl bg-gray-50 border border-gray-200">
            <div>
              <label className="text-xs font-bold text-gray-700 block mb-1.5">
                Min Salary (₹/
                {salaryPeriod === "yearly" || salaryPeriod === "annual"
                  ? "yr"
                  : salaryPeriod === "weekly"
                  ? "wk"
                  : salaryPeriod === "hourly"
                  ? "hr"
                  : salaryPeriod === "daily"
                  ? "day"
                  : "mo"}
                )
              </label>
              <input
                type="number"
                min="1"
                step="1"
                inputMode="numeric"
                placeholder={
                  salaryPeriod === "yearly" || salaryPeriod === "annual"
                    ? "e.g. 300000"
                    : salaryPeriod === "weekly"
                    ? "e.g. 5000"
                    : salaryPeriod === "hourly"
                    ? "e.g. 200"
                    : salaryPeriod === "daily"
                    ? "e.g. 500"
                    : "e.g. 25000"
                }
                value={salaryMin}
                onChange={(e) => {
                  setSalaryMin(e.target.value);
                  if (errors.salaryMin) setErrors((p) => ({ ...p, salaryMin: "" }));
                  if (errors.salaryMax) setErrors((p) => ({ ...p, salaryMax: "" }));
                }}
                className={inputBase}
              />
              {errors.salaryMin && (
                <p className="text-xs text-red-500 mt-1">{errors.salaryMin}</p>
              )}
            </div>

            <div>
              <label className="text-xs font-bold text-gray-700 block mb-1.5">
                Max Salary (₹/
                {salaryPeriod === "yearly" || salaryPeriod === "annual"
                  ? "yr"
                  : salaryPeriod === "weekly"
                  ? "wk"
                  : salaryPeriod === "hourly"
                  ? "hr"
                  : salaryPeriod === "daily"
                  ? "day"
                  : "mo"}
                )
              </label>
              <input
                type="number"
                min="1"
                step="1"
                inputMode="numeric"
                placeholder={
                  salaryPeriod === "yearly" || salaryPeriod === "annual"
                    ? "e.g. 600000"
                    : salaryPeriod === "weekly"
                    ? "e.g. 12000"
                    : salaryPeriod === "hourly"
                    ? "e.g. 500"
                    : salaryPeriod === "daily"
                    ? "e.g. 1200"
                    : "e.g. 50000"
                }
                value={salaryMax}
                onChange={(e) => {
                  setSalaryMax(e.target.value);
                  if (errors.salaryMax) setErrors((p) => ({ ...p, salaryMax: "" }));
                }}
                className={inputBase}
              />
              {errors.salaryMax && (
                <p className="text-xs text-red-500 mt-1">{errors.salaryMax}</p>
              )}
            </div>

            <div>
              <label className="text-xs font-bold text-gray-700 block mb-1.5">
                Salary Period
              </label>
              <select
                value={salaryPeriod}
                onChange={(e) => {
                  setSalaryPeriod(e.target.value);
                  if (errors.salaryMin || errors.salaryMax) {
                    setErrors((p) => ({ ...p, salaryMin: "", salaryMax: "" }));
                  }
                }}
                className={inputBase}
              >
                {jobPeriodsMeta.length > 0
                  ? jobPeriodsMeta.map((p) => (
                      <option key={p.id} value={p.slug}>
                        {p.name}
                      </option>
                    ))
                  : [
                      { slug: "hourly", name: "Hourly" },
                      { slug: "daily", name: "Daily" },
                      { slug: "weekly", name: "Weekly" },
                      { slug: "monthly", name: "Monthly" },
                      { slug: "yearly", name: "Yearly" },
                    ].map((p) => (
                      <option key={p.slug} value={p.slug}>
                        {p.name}
                      </option>
                    ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="text-xs font-semibold text-gray-700 block mb-1.5">
                No. of Openings
              </label>
              <input
                type="number"
                min="1"
                value={openings}
                onChange={(e) => setOpenings(e.target.value)}
                className={inputBase}
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-700 block mb-1.5">
                Education Qualification
              </label>
              <select
                value={education}
                onChange={(e) => setEducation(e.target.value)}
                className={inputBase}
              >
                {JOB_EDUCATION_OPTIONS.map((ed) => (
                  <option key={ed.value} value={ed.value}>
                    {ed.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-700 block mb-1.5">
                Gender Preference
              </label>
              <select
                value={genderPreference}
                onChange={(e) => setGenderPreference(e.target.value)}
                className={inputBase}
              >
                {JOB_GENDER_OPTIONS.map((g) => (
                  <option key={g.value} value={g.value}>
                    {g.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-700 block mb-1.5">
                Age Limit (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. 21 - 35 Years"
                value={ageLimit}
                onChange={(e) => setAgeLimit(e.target.value)}
                className={inputBase}
              />
            </div>
          </div>

          {/* Job Description */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-sm font-semibold text-gray-700">
                Job Description & Overview <span className="text-red-500">*</span>
              </label>
              <span className="text-[11px] text-gray-400">
                {description.length}/2000 chars (min 30, max 2000 — no phones/URLs)
              </span>
            </div>
            <textarea
              rows={4}
              maxLength={2000}
              placeholder="Outline team context, daily workflow, shift timings, and growth opportunities..."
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

          {/* Dynamic Skills, Responsibilities & Requirements */}
          <div className="pt-4 border-t border-gray-100 space-y-5">
            <DynamicStringListField
              label="Key Skills Required"
              required
              items={skills}
              onChange={(next) => {
                setSkills(next);
                if (errors.skills) setErrors((p) => ({ ...p, skills: "" }));
              }}
              suggestions={["Communication", "React / Next.js", "Tally / GST", "Excel", "B2B Sales", "Team Handling"]}
              placeholder="Add skill (e.g. TypeScript)..."
              error={errors.skills}
            />

            <DynamicStringListField
              label="Key Responsibilities"
              required
              items={responsibilities}
              onChange={(next) => {
                setResponsibilities(next);
                if (errors.responsibilities) setErrors((p) => ({ ...p, responsibilities: "" }));
              }}
              placeholder="e.g. Lead client onboarding calls & weekly reporting..."
              error={errors.responsibilities}
              asBulletRows
            />

            <DynamicStringListField
              label="Candidate Requirements / Eligibility"
              required
              items={requirements}
              onChange={(next) => {
                setRequirements(next);
                if (errors.requirements) setErrors((p) => ({ ...p, requirements: "" }));
              }}
              placeholder="e.g. Minimum 2 years hands-on SaaS sales experience..."
              error={errors.requirements}
              asBulletRows
            />

            {/* Benefits & Languages */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
              <div>
                <label className="text-sm font-semibold text-gray-700 block mb-2">
                  Perks &amp; Employee Benefits
                </label>
                <div className="flex flex-wrap gap-2">
                  {Array.from(new Set([...JOB_BENEFIT_OPTIONS, ...benefits])).map((b) => {
                    const active = benefits.includes(b);
                    return (
                      <button
                        key={b}
                        type="button"
                        onClick={() =>
                          setBenefits((p) =>
                            p.includes(b) ? p.filter((x) => x !== b) : [...p, b]
                          )
                        }
                        className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                          active
                            ? "bg-orange-50 border-[#FF6E04] text-[#FF6E04]"
                            : "bg-white border-gray-300 text-gray-700"
                        }`}
                      >
                        {active ? "✓ " : "+ "}
                        {b}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700 block mb-2">
                  Languages Spoken
                </label>
                <div className="flex flex-wrap gap-2">
                  {Array.from(new Set([...JOB_LANGUAGE_OPTIONS, ...languages])).map((lang) => {
                    const active = languages.includes(lang);
                    return (
                      <button
                        key={lang}
                        type="button"
                        onClick={() =>
                          setLanguages((p) =>
                            p.includes(lang) ? p.filter((x) => x !== lang) : [...p, lang]
                          )
                        }
                        className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                          active
                            ? "bg-orange-50 border-[#FF6E04] text-[#FF6E04]"
                            : "bg-white border-gray-300 text-gray-700"
                        }`}
                      >
                        {active ? "✓ " : "+ "}
                        {lang}
                      </button>
                    );
                  })}
                </div>
              </div>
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
          </div>
        </div>
      )}

      {/* STEP 2: COMPANY & HR INFORMATION */}
      {step === 2 && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-orange-50 border border-orange-200 rounded-xl px-4 py-3">
            <div>
              <p className="text-sm font-bold text-gray-900">Employer Details Auto-Fill</p>
              <p className="text-xs text-gray-600">
                Save time by pre-populating your company name, logo &amp; HR contact.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-bold text-[#FF6E04] cursor-pointer bg-white px-3.5 py-2 rounded-lg border border-orange-300 shadow-2xs">
              <input
                type="checkbox"
                checked={usePreviousCompany}
                onChange={(e) => handleTogglePreviousCompany(e.target.checked)}
                className="w-4 h-4 accent-[#FF6E04]"
              />
              <span>Use my previous company details</span>
            </label>
          </div>

          <div>
            <label className="text-sm font-semibold text-gray-700 block mb-1.5">
              Hiring Company / Organization Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. AdxVenture India Digital Solutions"
              value={companyName}
              onChange={(e) => {
                setCompanyName(e.target.value);
                if (errors.companyName) setErrors((p) => ({ ...p, companyName: "" }));
              }}
              className={inputBase}
            />
            {errors.companyName && (
              <p className="text-xs text-red-500 mt-1">{errors.companyName}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <ImageUploadSections
              showLogo
              showGallery={false}
              logo={companyLogo}
              onLogoChange={(url) => {
                setCompanyLogo(url);
                if (url && errors.companyLogo) setErrors((p) => ({ ...p, companyLogo: "" }));
              }}
              images={[]}
              onImagesChange={() => undefined}
              logoLabel="Company Brand Logo *"
            />
            {errors.companyLogo && (
              <p data-error="true" className="text-xs text-red-500">
                {errors.companyLogo}
              </p>
            )}
          </div>

          <div>
            <label className="text-sm font-semibold text-gray-700 block mb-1.5">
              About Company <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={3}
              maxLength={1500}
              placeholder="Brief company overview, culture, and core domain..."
              value={companyDescription}
              onChange={(e) => {
                setCompanyDescription(e.target.value);
                if (errors.companyDescription) setErrors((p) => ({ ...p, companyDescription: "" }));
              }}
              className={`${inputBase} resize-y`}
            />
            {errors.companyDescription && (
              <p data-error="true" className="text-xs text-red-500 mt-1">
                {errors.companyDescription}
              </p>
            )}
          </div>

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
            addressRequired={workMode.toLowerCase() !== "remote"}
            pincodeRequired={workMode.toLowerCase() !== "remote"}
            showAlternatePhone={false}
            showSocialAndWebsite
            showVideoAndSocial={false}
            heading="HR Recruiter Contact & Interview Location"
          />
        </div>
      )}

      {/* STEP 3: JOB PLAN SELECTION */}
      {step === 3 && (
        <FormPricingTable
          plans={plans}
          selectedPlanId={selectedPlan?.id || ""}
          onSelectPlan={(plan) => {
            setSelectedPlan(plan);
            if (errors.plan) setErrors((p) => ({ ...p, plan: "" }));
          }}
          planType="job"
          error={errors.plan}
        />
      )}
    </WizardShell>
  );
}

export default function JobsListingWizardPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm text-gray-500">Loading Job Wizard...</div>}>
      <JobsWizardInner />
    </Suspense>
  );
}
