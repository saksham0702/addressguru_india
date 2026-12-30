"use client";

import React, { createContext, useContext, useState, useEffect, useRef, ReactNode } from "react";
import { usePathname } from "next/navigation";
import {
  Category,
  ClaimRequest,
  Enquiry,
  JobListing,
  ListingStatus,
  LocationCity,
  MarketplaceListing,
  PropertyListing,
} from "@/types";
import { propertyService } from "@/services/property.service";
import { marketplaceService } from "@/services/marketplace.service";
import { jobService } from "@/services/job.service";
import { catalogService } from "@/services/catalog.service";
import { useAuth } from "./AuthProvider";
import { apiClient } from "@/lib/http/apiClient";
import { useToast } from "./ToastProvider";

interface ClassifiedsContextType {
  properties: PropertyListing[];
  myProperties: PropertyListing[];
  marketplaceItems: MarketplaceListing[];
  myMarketplaceItems: MarketplaceListing[];
  jobs: JobListing[];
  myJobs: JobListing[];
  categories: Category[];
  cities: LocationCity[];
  enquiries: Enquiry[];
  claims: ClaimRequest[];
  loading: boolean;
  createProperty: (data: Partial<PropertyListing>) => Promise<PropertyListing>;
  updateProperty: (id: string, updates: Partial<PropertyListing>) => Promise<PropertyListing | null>;
  updatePropertyStatus: (id: string, status: ListingStatus, rejectionReason?: string) => Promise<void>;
  deleteProperty: (id: string) => Promise<void>;
  createMarketplaceItem: (data: Partial<MarketplaceListing>) => Promise<MarketplaceListing>;
  updateMarketplaceItem: (id: string, updates: Partial<MarketplaceListing>) => Promise<MarketplaceListing | null>;
  updateMarketplaceStatus: (id: string, status: ListingStatus, rejectionReason?: string) => Promise<void>;
  deleteMarketplaceItem: (id: string) => Promise<void>;
  createJob: (data: Partial<JobListing>) => Promise<JobListing>;
  updateJob: (id: string, updates: Partial<JobListing>) => Promise<JobListing | null>;
  updateJobStatus: (id: string, status: ListingStatus, rejectionReason?: string) => Promise<void>;
  deleteJob: (id: string) => Promise<void>;
  submitEnquiry: (payload: Omit<Enquiry, "id" | "status" | "createdAt">) => Promise<void>;
  addCategory: (
    name: string,
    slug?: string,
    description?: string,
    type?: string,
    parentId?: number | string | null,
    extra?: Record<string, unknown>
  ) => Promise<Category | null>;
  deleteCategory: (id: string) => Promise<void>;
  addCity: (name: string, state: string) => Promise<void>;
  updateCity: (id: string, name: string, state: string) => Promise<void>;
  deleteCity: (id: string) => Promise<void>;
  updateClaimStatus: (id: string, status: ListingStatus) => Promise<void>;
}

const ClassifiedsContext = createContext<ClassifiedsContextType | undefined>(undefined);

export function ClassifiedsProvider({
  children,
  initialCities = [],
  initialCategories = [],
}: {
  children: ReactNode;
  initialCities?: LocationCity[];
  initialCategories?: Category[];
}) {
  const [properties, setProperties] = useState<PropertyListing[]>([]);
  const [myProperties, setMyProperties] = useState<PropertyListing[]>([]);
  const [marketplaceItems, setMarketplaceItems] = useState<MarketplaceListing[]>([]);
  const [myMarketplaceItems, setMyMarketplaceItems] = useState<MarketplaceListing[]>([]);
  const [jobs, setJobs] = useState<JobListing[]>([]);
  const [myJobs, setMyJobs] = useState<JobListing[]>([]);
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [cities, setCities] = useState<LocationCity[]>(initialCities);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [claims, setClaims] = useState<ClaimRequest[]>([]);
  const [loading, setLoading] = useState<boolean>(initialCities.length === 0 && initialCategories.length === 0);
  const { user } = useAuth();
  const { showToast } = useToast();

  const pathname = usePathname() || "";
  const isAuthPage =
    pathname.startsWith("/login") ||
    pathname.startsWith("/register") ||
    pathname.startsWith("/admin/login");
  const isDashboardRoute = pathname.startsWith("/dashboard");

  // Keep SSR's popular + top 40 cities immediately — NEVER eagerly download all 11,424 cities (1.94 MB) on public pages.
  // Only load full cities on /admin/cities, and full categories (with iconSvg/iconPng/image) on /admin/categories* & /admin/customization.
  const isAdminCitiesPage = pathname.startsWith("/admin/cities");
  const isAdminCategoriesVisualRoute =
    pathname.startsWith("/admin/categories") || pathname.startsWith("/admin/customization");
  const catalogLoadedRef = useRef(initialCategories.length > 0);
  const fullCategoriesLoadedRef = useRef(
    initialCategories.some((c) => Boolean(c.iconSvg || c.iconPng || c.image))
  );
  const citiesLoadedRef = useRef(initialCities.length > 0);
  const fullCitiesLoadedRef = useRef(initialCities.length > 200);
  const mineLoadedUserRef = useRef<string | null>(null);

  useEffect(() => {
    if (isAuthPage) {
      setLoading(false);
      return;
    }

    async function hydrateCatalogOnly() {
      const needCats =
        !catalogLoadedRef.current ||
        (isAdminCategoriesVisualRoute && !fullCategoriesLoadedRef.current);
      const needInitialCities = !citiesLoadedRef.current;
      const needFullCities = isAdminCitiesPage && !fullCitiesLoadedRef.current;
      if (!needCats && !needInitialCities && !needFullCities) {
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const [catRes, cityRes] = await Promise.all([
          needCats ? catalogService.getCategories().catch(() => null) : Promise.resolve(null),
          needInitialCities || needFullCities
            ? catalogService.getCities().catch(() => null)
            : Promise.resolve(null),
        ]);
        if (catRes) {
          setCategories(Array.isArray(catRes) ? catRes : []);
          catalogLoadedRef.current = true;
          fullCategoriesLoadedRef.current = true;
        }
        if (cityRes && Array.isArray(cityRes) && cityRes.length > 0) {
          setCities(cityRes);
          citiesLoadedRef.current = true;
          fullCitiesLoadedRef.current = cityRes.length > 200;
        }
      } catch {
        // Prevent uncaught promise rejections when API is temporarily unavailable
      } finally {
        setLoading(false);
      }
    }
    hydrateCatalogOnly();
  }, [isAuthPage, isAdminCitiesPage, isAdminCategoriesVisualRoute]);

  useEffect(() => {
    async function hydrateMine() {
      if (!user?.id || !apiClient.hasAuthToken()) {
        mineLoadedUserRef.current = null;
        setMyProperties([]);
        setMyMarketplaceItems([]);
        setMyJobs([]);
        return;
      }
      // Only eagerly load user's own items inside /dashboard (NOT /admin or public website)
      if (!isDashboardRoute || mineLoadedUserRef.current === user.id) {
        return;
      }
      try {
        const [propRes, mktRes, jobRes, enqRes, clmRes] = await Promise.all([
          propertyService.getMyProperties(1, 50, user.id).catch(() => null),
          marketplaceService.getMyItems(1, 50, user.id).catch(() => null),
          jobService.getMyJobs(1, 50, user.id).catch(() => null),
          catalogService.getEnquiries().catch(() => []),
          catalogService.getClaims().catch(() => []),
        ]);
        if (propRes) setMyProperties(Array.isArray(propRes.properties) ? propRes.properties : []);
        if (mktRes) setMyMarketplaceItems(Array.isArray(mktRes.items) ? mktRes.items : []);
        if (jobRes) setMyJobs(Array.isArray(jobRes.jobs) ? jobRes.jobs : []);
        if (propRes && mktRes && jobRes) {
          mineLoadedUserRef.current = user.id;
        }
        setEnquiries(Array.isArray(enqRes) ? enqRes : []);
        setClaims(Array.isArray(clmRes) ? clmRes : []);
      } catch {
        // leave mineLoadedUserRef unset so retry can succeed
      }
    }
    hydrateMine();
  }, [user?.id, isDashboardRoute]);

  const matchesRef = (item: { id: string; slug?: string }, ref: string) =>
    String(item.id) === String(ref) || item.slug === ref;

  const createProperty = async (data: Partial<PropertyListing>) => {
    const created = await propertyService.createProperty({ createdById: user?.id, ...data });
    setProperties((prev) => [created, ...prev]);
    setMyProperties((prev) => [created, ...prev]);
    showToast("Property published successfully!");
    return created;
  };

  const updateProperty = async (id: string, updates: Partial<PropertyListing>) => {
    const updated = await propertyService.updateProperty(id, updates);
    if (updated) {
      setProperties((prev) => prev.map((p) => (matchesRef(p, id) ? updated : p)));
      setMyProperties((prev) => prev.map((p) => (matchesRef(p, id) ? updated : p)));
      showToast("Property updated successfully!");
    }
    return updated;
  };

  const updatePropertyStatus = async (
    id: string,
    status: ListingStatus,
    rejectionReason?: string
  ) => {
    await propertyService.updatePropertyStatus(id, status, rejectionReason);
    setProperties((prev) =>
      prev.map((p) => (matchesRef(p, id) ? { ...p, status, rejectionReason } : p))
    );
    setMyProperties((prev) =>
      prev.map((p) => (matchesRef(p, id) ? { ...p, status, rejectionReason } : p))
    );
    showToast(`Property ${status}`);
  };

  const deleteProperty = async (id: string) => {
    await propertyService.deleteProperty(id);
    setProperties((prev) => prev.filter((p) => !matchesRef(p, id)));
    setMyProperties((prev) => prev.filter((p) => !matchesRef(p, id)));
    showToast("Property removed");
  };

  const createMarketplaceItem = async (data: Partial<MarketplaceListing>) => {
    const created = await marketplaceService.createItem({ createdById: user?.id, ...data });
    setMarketplaceItems((prev) => [created, ...prev]);
    setMyMarketplaceItems((prev) => [created, ...prev]);
    showToast("Product published in Marketplace!");
    return created;
  };

  const updateMarketplaceItem = async (id: string, updates: Partial<MarketplaceListing>) => {
    const updated = await marketplaceService.updateItem(id, updates);
    if (updated) {
      setMarketplaceItems((prev) => prev.map((m) => (matchesRef(m, id) ? updated : m)));
      setMyMarketplaceItems((prev) => prev.map((m) => (matchesRef(m, id) ? updated : m)));
      showToast("Marketplace item updated!");
    }
    return updated;
  };

  const updateMarketplaceStatus = async (
    id: string,
    status: ListingStatus,
    rejectionReason?: string
  ) => {
    await marketplaceService.updateItemStatus(id, status, rejectionReason);
    setMarketplaceItems((prev) =>
      prev.map((m) => (matchesRef(m, id) ? { ...m, status, rejectionReason } : m))
    );
    setMyMarketplaceItems((prev) =>
      prev.map((m) => (matchesRef(m, id) ? { ...m, status, rejectionReason } : m))
    );
    showToast(`Product ${status}`);
  };

  const deleteMarketplaceItem = async (id: string) => {
    await marketplaceService.deleteItem(id);
    setMarketplaceItems((prev) => prev.filter((m) => !matchesRef(m, id)));
    setMyMarketplaceItems((prev) => prev.filter((m) => !matchesRef(m, id)));
    showToast("Marketplace item removed");
  };

  const createJob = async (data: Partial<JobListing>) => {
    const created = await jobService.createJob({ createdById: user?.id, ...data });
    setJobs((prev) => [created, ...prev]);
    setMyJobs((prev) => [created, ...prev]);
    showToast("Job vacancy posted successfully!");
    return created;
  };

  const updateJob = async (id: string, updates: Partial<JobListing>) => {
    const updated = await jobService.updateJob(id, updates);
    if (updated) {
      setJobs((prev) => prev.map((j) => (matchesRef(j, id) ? updated : j)));
      setMyJobs((prev) => prev.map((j) => (matchesRef(j, id) ? updated : j)));
      showToast("Job updated successfully!");
    }
    return updated;
  };

  const updateJobStatus = async (
    id: string,
    status: ListingStatus,
    rejectionReason?: string
  ) => {
    await jobService.updateJobStatus(id, status, rejectionReason);
    setJobs((prev) =>
      prev.map((j) => (matchesRef(j, id) ? { ...j, status, rejectionReason } : j))
    );
    setMyJobs((prev) =>
      prev.map((j) => (matchesRef(j, id) ? { ...j, status, rejectionReason } : j))
    );
    showToast(`Job ${status}`);
  };

  const deleteJob = async (id: string) => {
    await jobService.deleteJob(id);
    setJobs((prev) => prev.filter((j) => !matchesRef(j, id)));
    setMyJobs((prev) => prev.filter((j) => !matchesRef(j, id)));
    showToast("Job listing removed");
  };

  const submitEnquiry = async (payload: Omit<Enquiry, "id" | "status" | "createdAt">) => {
    const created = await catalogService.submitEnquiry(payload);
    setEnquiries((prev) => [created, ...prev]);
    showToast(`Enquiry sent to ${payload.listingTitle}!`);
  };

  const addCategory = async (
    name: string,
    slug?: string,
    description?: string,
    type?: string,
    parentId?: number | string | null,
    extra?: Record<string, unknown>
  ): Promise<Category | null> => {
    try {
      const created = await catalogService.createCategory({
        name,
        slug,
        description,
        type,
        parentId,
        ...(extra || {}),
      });
      setCategories((prev) => [created, ...prev]);
      showToast(`Category "${name}" added!`);
      return created;
    } catch (err: any) {
      showToast(err?.message || "Failed to create category", "error");
      throw err;
    }
  };

  const deleteCategory = async (id: string) => {
    try {
      await catalogService.deleteCategory(id);
      setCategories((prev) => prev.filter((c) => String(c.id) !== String(id)));
      showToast("Category deleted!", "info");
    } catch (err: any) {
      showToast(err?.message || "Failed to delete category", "error");
    }
  };

  const addCity = async (name: string, state: string) => {
    try {
      const created = await catalogService.createCity({ name, state });
      setCities((prev) => [created, ...prev]);
      showToast(`City "${name}" added!`);
    } catch (err: any) {
      showToast(err?.message || "Failed to create city", "error");
      throw err;
    }
  };

  const updateCity = async (id: string, name: string, state: string) => {
    try {
      const updated = await catalogService.updateCity(id, { name, state });
      setCities((prev) => prev.map((c) => (String(c.id) === String(id) ? { ...c, ...updated } : c)));
      showToast(`Updated city "${name}"`);
    } catch (err: any) {
      showToast(err?.message || "Failed to update city", "error");
    }
  };

  const deleteCity = async (id: string) => {
    try {
      await catalogService.deleteCity(id);
      setCities((prev) => prev.filter((c) => String(c.id) !== String(id)));
      showToast("City deleted!", "info");
    } catch (err: any) {
      showToast(err?.message || "Failed to delete city", "error");
    }
  };

  const updateClaimStatus = async (id: string, status: ListingStatus) => {
    await catalogService.updateClaimStatus(id, status);
    setClaims((prev) => prev.map((c) => (c.id === id ? { ...c, status } : c)));
    showToast(`Claim request marked as ${status}`);
  };

  return (
    <ClassifiedsContext.Provider
      value={{
        properties,
        myProperties,
        marketplaceItems,
        myMarketplaceItems,
        jobs,
        myJobs,
        categories,
        cities,
        enquiries,
        claims,
        loading,
        createProperty,
        updateProperty,
        updatePropertyStatus,
        deleteProperty,
        createMarketplaceItem,
        updateMarketplaceItem,
        updateMarketplaceStatus,
        deleteMarketplaceItem,
        createJob,
        updateJob,
        updateJobStatus,
        deleteJob,
        submitEnquiry,
        addCategory,
        deleteCategory,
        addCity,
        updateCity,
        deleteCity,
        updateClaimStatus,
      }}
    >
      {children}
    </ClassifiedsContext.Provider>
  );
}

export function useClassifieds() {
  const ctx = useContext(ClassifiedsContext);
  if (!ctx) throw new Error("useClassifieds must be used within ClassifiedsProvider");
  return ctx;
}
